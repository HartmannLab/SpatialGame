# /// script
# requires-python = ">=3.11"
# dependencies = ["pyyaml>=6.0,<7"]
# ///
"""Build the (parked) expert round content/parked/expert/mito-proteins-many.yaml.

Ground truth: Human Protein Atlas (HPA) subcellular location data (CC BY 4.0). A gene is accepted
when its HPA *main* location includes Mitochondria AND the Mitochondria annotation itself has
Enhanced or Supported reliability (it appears in HPA's "Enhanced" or "Supported" column).
Canonical answer = current HGNC approved symbol; aliases = HGNC previous/alias symbols (CC0) plus a
few curated protein names, filtered so that no spelling can point at two genes.

Usage:  uv run tools/hpa_mito_round.py            # reuse files already in data/raw/
        uv run tools/hpa_mito_round.py --refresh  # download them again

Raw downloads go to data/raw/ (gitignored, never committed), each with a .meta.json sidecar
(URL, fetch date, size, sha256). The output is deterministic for a given set of raw files.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import io
import json
import re
import sys
import textwrap
import unicodedata
import urllib.parse
import urllib.request
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
# Parked (2026-12-05): HPA-only coverage misses famous proteins; not in the game pool until the source is settled.
OUT = ROOT / "content" / "parked" / "expert" / "mito-proteins-many.yaml"

# --- sources -------------------------------------------------------------------------------------

HPA_VERSION = "26.0"
# The versioned host keeps serving this exact release after HPA moves on.
HPA_URL = "https://v26.proteinatlas.org/download/tsv/subcellular_location.tsv.zip"
HPA_FILE = RAW / "hpa_v26_subcellular_location.tsv.zip"
HPA_PAGE = "https://v26.proteinatlas.org/humanproteome/subcellular/data"

# HGNC custom download: only the columns we need (~3 MB instead of the 17 MB complete set).
HGNC_URL = "https://www.genenames.org/cgi-bin/download/custom?" + urllib.parse.urlencode(
    [
        ("col", "gd_hgnc_id"),
        ("col", "gd_app_sym"),
        ("col", "gd_status"),
        ("col", "gd_locus_type"),
        ("col", "gd_prev_sym"),
        ("col", "gd_aliases"),
        ("col", "gd_pub_ensembl_id"),
        ("status", "Approved"),
        ("hgnc_dbtag", "on"),
        ("order_by", "gd_app_sym_sort"),
        ("format", "text"),
        ("submit", "submit"),
    ]
)
HGNC_FILE = RAW / "hgnc_symbols_aliases.tsv"

# --- round settings ------------------------------------------------------------------------------

TIME_LIMIT_S = 45

# Genes a reviewer decides to drop despite matching the rule: {symbol: reason}. Empty by default.
EXCLUDE: dict[str, str] = {}

# Tier 1, systematic families that are easy to enumerate (matched on the HGNC symbol or the HPA name).
TIER1_FAMILIES = [
    r"MT-",            # mtDNA-encoded
    r"NDUF",           # complex I subunits and assembly factors
    r"SDH",            # complex II
    r"UQC",            # complex III subunits (UQCR*) and assembly factors (UQCC*)
    r"COX", r"COA\d",  # complex IV subunits and assembly factors
    r"ATP5",           # ATP synthase
    r"COQ\d",          # coenzyme Q biosynthesis
    r"MRPL", r"MRPS", r"MRM\d",  # mitoribosome and rRNA methyltransferases
    r"[A-Z]ARS2$",     # mitochondrial aminoacyl-tRNA synthetases (AARS2, DARS2, ...)
    r"MTERF",          # mitochondrial transcription termination factors
    r"TIMM", r"TOMM",  # import machinery
    r"SLC25A", r"UCP\d",  # mitochondrial carrier family (UCPs are SLC25 members)
    r"VDAC\d",         # porins
    r"MICOS",          # cristae organising system
]
# Tier 1, famous single proteins that most people name first.
TIER1_FAMOUS = {"CS", "CYCS", "HSPD1", "SOD2", "TFAM", "OPA1", "MFN1", "MFN2"}
# Tier 2, textbook or well-known mitochondrial proteins (judgement call; only applied if accepted).
TIER2_KNOWN = set(
    """
    IDH2 IDH3A IDH3B IDH3G OGDH SUCLA2 FH MDH2 PDHA1 PDHA2 PDHB PDHX DLAT PDK2 PDK3 PC ME2 PCK2
    GLS GLUD1 GLUD2 MPC1 CPT1A CPT2 ACADM ACADS ACADVL HADH HADHA HADHB ECHS1 ACAA2 ETFA ETFB
    ETFDH ACAT1 OXCT1 OTC ARG2 ALAS1 CPOX FXN ISCU FDX1 FDXR GLRX5 HSPA9 TRAP1 SAMM50 PAM16
    GRPEL1 LONP1 CLPP CLPX HTRA2 PARL OMA1 YME1L1 AFG3L2 PGAM5 PMPCA PMPCB OXA1L FIS1 MFF MIEF1
    IMMT PHB1 PHB2 ATAD3A MUL1 RHOT2 LETM1 TSPO STAR BNIP3L MCU MICU1 SMDT1 MCUB PPIF POLG
    POLRMT SSBP1 TOP1MT TFB2M TEFM TUFM TSFM LRPPRC PNPT1 SUPV3L1 MGME1 MTPAP PRORP TRMT10C
    BCL2 MCL1 BAD BCL2L11 DIABLO AIFM1 MAVS PRDX3 PRDX5 TXN2 TXNRD2 SIRT5 MAOA GPD2 HK1 HK2
    DHODH SHMT2 MTHFD2
    """.split()
)
# Stems (symbol text before the first digit) shared by at least this many accepted genes are
# enumerable (CHCHD1, CHCHD2, ...; GRPEL1 -> GRPEL2): those genes are capped at tier 2.
STEM_CAP_MIN = 2

# Curated protein names HGNC does not list as symbols. Applied only to accepted genes, and filtered
# like every other alias.
EXTRA_ALIASES = {
    "CS": ["citrate synthase"],
    "CYCS": ["cytochrome c", "cyt c"],
    "HSPD1": ["Hsp60"],
    "HSPA9": ["mortalin", "mtHsp70"],
    "TFAM": ["mtTFA"],
    "MFN1": ["mitofusin 1"],
    "MFN2": ["mitofusin 2"],
    "PHB1": ["prohibitin", "prohibitin 1"],
    "PHB2": ["prohibitin 2"],
    "FXN": ["frataxin"],
    "FH": ["fumarase"],
    "PC": ["pyruvate carboxylase"],
    "OTC": ["ornithine transcarbamylase"],
    "GLS": ["glutaminase"],
    "POLG": ["Pol gamma", "polymerase gamma"],
    "TSPO": ["translocator protein"],
    "MT-CYB": ["cytochrome b"],  # else "cytochrome b" would fuzzy-match "cytochrome c"
    "IMMT": ["mitofilin"],
    "TUFM": ["EF-Tu"],
}

# HGNC synonyms that another gene outside the list also carries are dropped, except these, whose
# mitochondrial meaning is the obvious one in this round (e.g. COX1 is also a PTGS1 synonym).
ALLOW_SHARED_SYNONYM = {
    "MT-CO1": ["COX1"],
    "SLC25A4": ["ANT1"],
    "PPIF": ["CypD", "Cyp-D"],
    "SLC11A2": ["DMT1"],
    "GLUD1": ["GDH"],
    "MAVS": ["IPS-1"],
    "MICOS10": ["Mic10"],
}
# Aliases too generic to credit one gene: "ATP5" (HGNC: previous symbol of ATP5PF) names the whole family.
DROP_ALIASES = {"ATP5"}

# Clone IDs, ORF placeholders and other identifiers nobody would type as a protein name.
NOISE_ALIAS = re.compile(
    r"^(FLJ|KIAA|MGC|DKFZ|HSPC|CGI-?\d|PRO\d|UNQ\d|PSEC\d|LOC\d|hCG|bA\d|dJ\d|RP\d+-|CT[ABCD]-|"
    r"A[CL]\d{6}|My\d{3}|CDA\d|MDS\d|PP\d{3,}|HSZ)"
    r"|^C(\d+|X|Y)orf\d+$"            # chromosome ORF placeholders (C1orf43, ...)
    r"|^Y[A-P][LR]\d{3}[WC]"          # yeast ORF names
    r"|^D(\d+|X|Y)S\d+$"              # anonymous DNA segments (D3S3191)
    r"|lnc|^LINC\d",                  # lncRNA labels merged into protein-coding entries
    re.IGNORECASE,
)

# Famous non-mitochondrial proteins people may guess, with their main location.
WRONG = [
    ("GAPDH", [], "Glycolytic enzyme; HPA places it in the cytosol and at the plasma membrane."),
    ("LDHA", [], "Lactate dehydrogenase A works in the cytosol, turning pyruvate into lactate."),
    ("ACTB", ["beta-actin"], "Beta-actin builds the actin cytoskeleton in the cytoplasm."),
    ("TUBB", ["beta-tubulin"], "Beta-tubulin: main location microtubules."),
    ("VIM", ["vimentin"], "Vimentin forms intermediate filaments in the cytoplasm."),
    ("LMNB1", ["lamin B1"], "Lamin B1 lines the nuclear membrane."),
    ("CALR", ["calreticulin"], "Calreticulin is an endoplasmic reticulum chaperone."),
    ("GOLGA2", ["GM130"], "GM130 is a Golgi apparatus marker."),
    ("CAT", ["catalase"], "Catalase works in peroxisomes (HPA files these under vesicles)."),
    ("ATP1A1", ["Na/K-ATPase"], "The sodium-potassium pump sits in the plasma membrane."),
]

# Well-known mitochondrial proteins checked for the reviewer report (accepted or not, and why).
FAMOUS_CHECK = """
    CS CYCS HSPD1 HSPE1 SOD2 VDAC1 VDAC2 TFAM PINK1 PRKN OPA1 MFN1 MFN2 DNM1L TOMM20 HSPA9 ACO2
    CYC1 SDHC SDHD UCP1 MCU POLG TWNK BAX BAK1 BCL2L1 SIRT3 CPS1 ALDH2 CYP11A1 MAOB TAFAZZIN
    PDK4 DLD DLST MTCH2 NNT CKMT2 GOT2 SPG7 MT-CO2 MT-ATP6 MT-ND1
""".split()

# --- matching (mirror of src/game/match.ts normalizeAnswer) -------------------------------------

GREEK = {"α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta", "ε": "epsilon", "κ": "kappa",
         "λ": "lambda", "μ": "mu", "τ": "tau", "ω": "omega"}


def normalize(s: str) -> str:
    t = unicodedata.normalize("NFKC", s).lower().strip()
    t = re.sub("[αβγδεκλμτω]", lambda m: GREEK[m.group()], t)
    t = re.sub("[̀-ͯ]", "", unicodedata.normalize("NFKD", t))
    return re.sub(r"[\s\-_.,'’\"()/+]", "", t)


# The game forgives one typo for inputs this long (FUZZY_MIN_LENGTH in match.ts), so a long alias
# must not sit one edit away from another gene's symbol or synonym.
FUZZY_MIN_LENGTH = 8


class NearMiss:
    """Fast "within Levenshtein distance 1" lookup against a fixed set of strings."""

    def __init__(self, words: set[str]):
        self.words = words
        self.dels: set[str] = set()                 # one deletion from a word
        self.subs: set[tuple[int, str]] = set()     # same, keyed by position (substitutions)
        for w in words:
            for i in range(len(w)):
                d = w[:i] + w[i + 1:]
                self.dels.add(d)
                self.subs.add((i, d))

    def close(self, a: str) -> bool:
        if a in self.words or a in self.dels:
            return True
        for i in range(len(a)):
            d = a[:i] + a[i + 1:]
            if d in self.words or (i, d) in self.subs:
                return True
        return False


# --- downloads -----------------------------------------------------------------------------------


def fetch(url: str, dest: Path, refresh: bool) -> dict:
    meta_path = dest.with_name(dest.name + ".meta.json")
    if dest.exists() and meta_path.exists() and not refresh:
        return json.loads(meta_path.read_text())
    dest.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "labgame-data-tool/1.0"})
    with urllib.request.urlopen(req, timeout=300) as resp:
        data = resp.read()
    tmp = dest.with_name(dest.name + ".part")
    tmp.write_bytes(data)
    tmp.replace(dest)
    meta = {"url": url, "fetched": date.today().isoformat(), "bytes": len(data),
            "sha256": hashlib.sha256(data).hexdigest()}
    meta_path.write_text(json.dumps(meta, indent=2) + "\n")
    return meta


# --- loading -------------------------------------------------------------------------------------


def split_list(s: str, sep: str) -> list[str]:
    return [x.strip() for x in s.split(sep) if x.strip()]


def load_hpa(path: Path) -> list[dict]:
    with zipfile.ZipFile(path) as z:
        name = next(n for n in z.namelist() if n.endswith(".tsv"))
        with z.open(name) as f:
            return list(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8"), delimiter="\t"))


def load_hgnc(path: Path) -> list[dict]:
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    need = {"Approved symbol", "Locus type", "Previous symbols", "Alias symbols", "Ensembl gene ID"}
    assert rows and need <= set(rows[0]), f"{path} does not look like the HGNC download; rerun with --refresh"
    for r in rows:
        r["prev"] = split_list(r["Previous symbols"], ",")
        r["alias"] = split_list(r["Alias symbols"], ",")
    return rows


def mito_status(r: dict) -> str:
    """Why an HPA row is or isn't accepted (for the reviewer report)."""
    main = split_list(r["Main location"], ";")
    good = split_list(r["Enhanced"], ";") + split_list(r["Supported"], ";")
    if "Mitochondria" in main and "Mitochondria" in good:
        return "accepted"
    if "Mitochondria" in main:
        rel = "Approved" if "Mitochondria" in split_list(r["Approved"], ";") else "Uncertain"
        return f"mitochondria is a main location but only {rel}"
    if "Mitochondria" in split_list(r["Additional location"], ";"):
        return f"mitochondria only an additional location (main: {r['Main location']})"
    return f"main location {r['Main location'] or 'none'}"


# --- build ---------------------------------------------------------------------------------------


def family_tier1(*symbols: str) -> bool:
    return any(re.match(p, s) for p in TIER1_FAMILIES for s in symbols if s)


def stem(symbol: str) -> str | None:
    m = re.match(r"^([A-Z]+?)\d", symbol)
    return m.group(1) if m else None


def build(refresh: bool) -> None:
    hpa_meta = fetch(HPA_URL, HPA_FILE, refresh)
    hgnc_meta = fetch(HGNC_URL, HGNC_FILE, refresh)
    hpa = load_hpa(HPA_FILE)
    hgnc = load_hgnc(HGNC_FILE)

    by_ens = {r["Ensembl gene ID"]: r for r in hgnc if r["Ensembl gene ID"]}
    by_sym = {r["Approved symbol"]: r for r in hgnc}
    by_prev: dict[str, list[dict]] = defaultdict(list)
    for r in hgnc:
        for p in r["prev"]:
            by_prev[p].append(r)
    hpa_by_name = {r["Gene name"]: r for r in hpa}

    main_mito = [r for r in hpa if "Mitochondria" in split_list(r["Main location"], ";")]
    selected = [r for r in hpa if mito_status(r) == "accepted"]

    # Map HPA genes to current HGNC symbols: Ensembl ID, then symbol, then a unique previous symbol.
    genes: dict[str, dict] = {}  # canonical -> {"hgnc": row, "hpa_name": str}
    dropped: list[tuple[str, str]] = []
    for r in sorted(selected, key=lambda r: r["Gene"]):
        h = by_ens.get(r["Gene"]) or by_sym.get(r["Gene name"])
        if h is None and len(by_prev.get(r["Gene name"], [])) == 1:
            h = by_prev[r["Gene name"]][0]
        if h is None:
            dropped.append((r["Gene name"], "no HGNC symbol"))
            continue
        if h["Locus type"] == "readthrough":
            dropped.append((h["Approved symbol"], "readthrough transcript"))
            continue
        sym = h["Approved symbol"]
        if sym in EXCLUDE:
            dropped.append((sym, f"excluded: {EXCLUDE[sym]}"))
            continue
        if sym in genes:
            dropped.append((r["Gene name"], f"duplicate of {sym}"))
            continue
        genes[sym] = {"hgnc": h, "hpa_name": r["Gene name"]}
    accepted = set(genes)

    # Spellings that must never become an alias of an accepted gene.
    accepted_hpa_names = {g["hpa_name"] for g in genes.values()}
    official_other = {normalize(r["Approved symbol"]) for r in hgnc if r["Approved symbol"] not in accepted}
    official_other |= {normalize(r["Gene name"]) for r in hpa if r["Gene name"] not in accepted_hpa_names}
    # Previous/alias symbols of protein-coding genes outside the accepted set (pseudogene and lncRNA
    # synonyms are ignored: nobody types them as proteins).
    coding_other = [r for r in hgnc if r["Approved symbol"] not in accepted and r["Locus type"] == "gene with protein product"]
    synonym_other = {normalize(x) for r in coding_other for x in r["prev"] + r["alias"]}
    wrong_forms = {normalize(f) for text, al, _ in WRONG for f in [text, *al]}
    near_other = NearMiss({normalize(r["Approved symbol"]) for r in coding_other} | synonym_other)
    canon_norm = {normalize(s): s for s in accepted}
    assert len(canon_norm) == len(accepted), "two canonical symbols normalise to the same string"

    # Candidate aliases per gene.
    reasons = Counter()
    cands: dict[str, list[str]] = {}
    for sym, g in genes.items():
        h = g["hgnc"]
        raw = h["prev"] + h["alias"] + EXTRA_ALIASES.get(sym, [])
        if g["hpa_name"] != sym:
            raw.append(g["hpa_name"])
        keep = []
        for a in raw:
            n = normalize(a)
            if n == normalize(sym):
                continue  # just another spelling of the canonical symbol
            if NOISE_ALIAS.search(a):
                reasons["clone ID / ORF placeholder"] += 1
            elif a in DROP_ALIASES:
                reasons["too generic"] += 1
            elif len(n) < 3:
                reasons["shorter than 3 characters"] += 1
            else:
                keep.append(a)
        cands[sym] = keep
    owners: dict[str, set[str]] = defaultdict(set)
    for sym, al in cands.items():
        for a in al:
            owners[normalize(a)].add(sym)

    answers = []
    for sym in sorted(accepted, key=lambda s: (s.upper(), s)):
        final: dict[str, str] = {}
        for a in sorted(set(cands[sym]), key=lambda x: (x.lower(), x)):
            n = normalize(a)
            if n in canon_norm and canon_norm[n] != sym:
                reasons["is another accepted gene's symbol"] += 1
            elif len(owners[n]) > 1:
                reasons["shared by two accepted genes"] += 1
            elif n in official_other:
                reasons["official symbol of a gene outside the list"] += 1
            elif n in synonym_other and a not in ALLOW_SHARED_SYNONYM.get(sym, []):
                reasons["also a synonym of a gene outside the list"] += 1
            elif len(n) >= FUZZY_MIN_LENGTH and near_other.close(n):
                reasons["one typo away from another gene's symbol or synonym"] += 1
            elif n in wrong_forms:
                reasons["collides with a listed wrong answer"] += 1
            elif n not in final:
                final[n] = a
        answers.append({"canonical": sym, "aliases": list(final.values()), "hpa_name": genes[sym]["hpa_name"]})

    # Tiers.
    stems = Counter(stem(s) for s in accepted if stem(s))
    tier_why = Counter()
    for a in answers:
        sym, hpa_name = a["canonical"], a["hpa_name"]
        if family_tier1(sym, hpa_name):
            a["tier"], why = 1, "tier 1: systematic family"
        elif sym in TIER1_FAMOUS:
            a["tier"], why = 1, "tier 1: famous"
        elif sym in TIER2_KNOWN:
            a["tier"], why = 2, "tier 2: well known"
        elif stem(sym) and stems[stem(sym)] >= STEM_CAP_MIN:
            a["tier"], why = 2, "tier 2: enumerable stem"
        else:
            a["tier"], why = 3, "tier 3: everything else"
        tier_why[why] += 1
    unused = sorted((TIER1_FAMOUS | TIER2_KNOWN | set(EXTRA_ALIASES) | set(ALLOW_SHARED_SYNONYM)) - accepted)
    if unused:
        print(f"warning: curated symbols not in the accepted set: {' '.join(unused)}", file=sys.stderr)

    # Wrong answers must be real, non-accepted genes whose HPA main location is not mitochondria.
    wrong_report = []
    for text, _, _ in WRONG:
        assert text in by_sym and text not in accepted, f"bad wrong answer {text}"
        r = hpa_by_name.get(text)
        assert r is None or "Mitochondria" not in split_list(r["Main location"], ";"), text
        wrong_report.append(f"{text}: {r['Main location'] if r else 'no HPA IF data'}")

    famous = []
    for s in FAMOUS_CHECK:
        if s in accepted:
            continue
        r = hpa_by_name.get(s) or next((x for x in hpa if by_ens.get(x["Gene"], {}).get("Approved symbol") == s), None)
        famous.append((s, mito_status(r) if r else "no HPA immunofluorescence data"))

    renamed = sorted((a["hpa_name"], a["canonical"]) for a in answers if a["hpa_name"] != a["canonical"])
    tiers = Counter(a["tier"] for a in answers)
    n_alias = sum(len(a["aliases"]) for a in answers)

    text = render(answers, hpa_meta, hgnc_meta, tiers, n_alias, renamed, famous, dropped, reasons)
    OUT.write_text(text, encoding="utf-8")
    check(OUT)

    # Report.
    print(f"HPA v{HPA_VERSION}: {len(hpa)} genes with IF data, {len(main_mito)} with Mitochondria as a main "
          f"location, {len(selected)} of those with Enhanced/Supported mitochondrial reliability")
    for s, why in dropped:
        print(f"  dropped {s}: {why}")
    print(f"answers: {len(answers)}  aliases: {n_alias}  tiers: " + ", ".join(f"{t}={tiers[t]}" for t in (1, 2, 3)))
    for why, n in sorted(tier_why.items()):
        print(f"  {why}: {n}")
    print("aliases dropped: " + ", ".join(f"{k} {v}" for k, v in sorted(reasons.items())))
    print("renamed since HPA (HPA name kept as alias): " + ", ".join(f"{a}->{b}" for a, b in renamed))
    print("wrong answers (HPA main location): " + "; ".join(wrong_report))
    print("famous mitochondrial proteins not in the list:")
    for s, why in famous:
        print(f"  {s}: {why}")
    for label, path, meta in (("HPA", HPA_FILE, hpa_meta), ("HGNC", HGNC_FILE, hgnc_meta)):
        print(f"download {label}: {path.relative_to(ROOT)} {meta['bytes']:,} bytes, fetched {meta['fetched']}, {meta['url']}")
    print(f"wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size:,} bytes")


# --- output --------------------------------------------------------------------------------------


def q(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def block(text: str, indent: int = 4) -> str:
    return "\n".join(textwrap.wrap(text, width=100, initial_indent=" " * indent, subsequent_indent=" " * indent))


def render(answers, hpa_meta, hgnc_meta, tiers, n_alias, renamed, famous, dropped, reasons) -> str:
    n = len(answers)
    absent = [s for s, why in famous if why.startswith("no HPA")]
    weak = [s for s, why in famous if not why.startswith("no HPA")]
    reveal = (
        f"This round counts the {n} proteins whose main location in the Human Protein Atlas (v{HPA_VERSION}) "
        f"is the mitochondria, at Enhanced or Supported reliability. The atlas maps proteins by antibody "
        f"staining in cultured cells, so famous ones without such data, such as {', '.join(absent[:2])} and "
        f"{absent[2]}, are missing."
    )
    atp5a = next(a for a in answers if a["canonical"] == "ATP5F1A")
    atp5a_note = (
        "Note ATP5A, the usual antibody name for ATP5F1A, is dropped because HGNC also lists it as a "
        "previous symbol of ATP5PF (both accepted); ATP5A1 still works. "
        if "ATP5A" not in atp5a["aliases"] else ""
    )
    notes = (
        f"Generated by tools/hpa_mito_round.py; edit that script, not this file. "
        f"RULE: HPA v{HPA_VERSION} subcellular_location.tsv (fetched {hpa_meta['fetched']}); keep a gene when "
        f"'Main location' includes Mitochondria AND Mitochondria is listed in the 'Enhanced' or 'Supported' "
        f"column, i.e. the mitochondrial annotation itself is Enhanced/Supported. HPA's gene-level "
        f"'Reliability' column was not used: it scores the gene's best location, so it would add genes whose "
        f"mitochondrial call is only Approved (e.g. ACO1, GLUL, TPPP) and drop genes whose mitochondrial call is "
        f"Supported (e.g. OPA1, CPT2). Dropped after the rule: "
        + "; ".join(f"{s} ({why})" for s, why in dropped)
        + f". Result: {n} genes. CANONICAL = current HGNC symbol (HGNC fetched {hgnc_meta['fetched']}); "
        f"HPA names that HGNC has since renamed are kept as aliases: "
        + ", ".join(f"{a} -> {b}" for a, b in renamed)
        + f". ALIASES ({n_alias}): HGNC previous and alias symbols plus a few curated protein names "
        f"(e.g. cytochrome c, mortalin, frataxin). Removed: clone IDs and ORF placeholders (FLJ, KIAA, MGC, "
        f"CxorfN...), anything under 3 characters, anything that is another accepted gene's symbol or shared "
        f"by two accepted genes, anything that is the official symbol of a gene outside the list, the generic "
        f"{'/'.join(sorted(DROP_ALIASES))}, and (stricter than the brief) anything that HGNC also lists as a "
        f"synonym of a gene outside the list, so that e.g. MCT1 (SLC16A1), GP130 (IL6ST) or EB1 (MAPRE1) cannot "
        f"score; exceptions where the mitochondrial meaning is the obvious one here: "
        + ", ".join(f"{a} -> {g}" for g, al in sorted(ALLOW_SHARED_SYNONYM.items()) for a in al)
        + ". Counts: "
        + ", ".join(f"{k} {v}" for k, v in sorted(reasons.items()))
        + ". " + atp5a_note + f"TIERS ({tiers[1]} / {tiers[2]} / {tiers[3]}): tier 1 = systematic families that are easy to "
        f"enumerate (MT-, NDUF, SDH, UQC, COX, COA, ATP5, COQ, MRPL, MRPS, MRM, mt aaRS (xARS2), MTERF, TIMM, "
        f"TOMM, SLC25A, UCP, VDAC, MICOS; matched on the HGNC symbol or the HPA name) plus famous proteins "
        f"({', '.join(sorted(TIER1_FAMOUS))}); tier 2 = a curated list of textbook mitochondrial proteins "
        f"(TCA cycle, PDH, beta-oxidation, Fe-S and heme, import, proteases, dynamics, MCU complex, mtDNA "
        f"replication and expression, apoptosis, redox), plus any gene whose symbol stem (text before the first "
        f"digit) is shared by {STEM_CAP_MIN}+ accepted genes (CHCHD*, ALDH*, FASTKD*, TMEM*, other SLC*...), so "
        f"mechanical enumeration never earns the top value; tier 3 = everything else. SCORING: the full score "
        f"means scoring non-stop at about one answer every 5 s for {TIME_LIMIT_S} s (game-wide rule, round 8). FLAGS: famous mitochondrial proteins with no HPA "
        f"immunofluorescence data, so not accepted: {', '.join(absent)}. Famous ones that fail the rule: "
        + "; ".join(f"{s} ({why})" for s, why in famous if s in weak)
        + ". Some accepted genes are surprising for a mitochondrial list (HPA antibody calls in cell lines, "
        f"e.g. CCR7, S1PR4, ORAI2, SLC6A13, EFEMP1, CCN6, AIM2, ILF3, GSTP1): keep them as the source says, "
        f"or list them in EXCLUDE in the script."
    )
    hpa_label = (
        f"Human Protein Atlas v{HPA_VERSION}, subcellular location data (CC BY 4.0): genes whose main location "
        f"includes Mitochondria with Enhanced or Supported reliability, fetched {hpa_meta['fetched']}"
    )
    hgnc_label = f"HGNC: approved symbols, previous and alias symbols (CC0), fetched {hgnc_meta['fetched']}"
    lines = [
        "# Generated by tools/hpa_mito_round.py (do not edit by hand; rerun the script instead).",
        f"# HPA v{HPA_VERSION} subcellular_location.tsv: {hpa_meta['url']} (fetched {hpa_meta['fetched']}, "
        f"sha256 {hpa_meta['sha256'][:16]}...)",
        f"# HGNC symbols and synonyms: genenames.org custom download (fetched {hgnc_meta['fetched']}, "
        f"sha256 {hgnc_meta['sha256'][:16]}...)",
        "# Needs review by a group member before it ships.",
        "id: mito-proteins-many",
        "mode: expert",
        "type: name",
        "status: draft",
        "topics: [mitochondria, proteins, subcellular-location]",
        "prompt:",
        f"  en: {q('Name as many proteins located in the mitochondria as you can.')}",
        "prompt_note:",
        f"  en: {q('(source: Human Protein Atlas)')}",
        f"time_limit_s: {TIME_LIMIT_S}",
        "multi: true",
        "answers:",
    ]
    for a in answers:
        lines.append(f"  - {{ canonical: {q(a['canonical'])}, aliases: [{', '.join(q(x) for x in a['aliases'])}], tier: {a['tier']} }}")
    lines.append("wrong:")
    for text, al, note in WRONG:
        lines.append(f"  - text: {q(text)}")
        lines.append(f"    aliases: [{', '.join(q(x) for x in al)}]")
        lines.append(f"    note: {{ en: {q(note)} }}")
    lines += [
        "reveal:",
        f"  en: {q(reveal)}",
        "sources:",
        "  - kind: database",
        f"    label: {q(hpa_label)}",
        f"    url: {q(HPA_PAGE)}",
        "  - kind: literature",
        f"    label: {q('Thul et al. (2017) A subcellular map of the human proteome. Science 356:eaal3321')}",
        f"    url: {q('https://doi.org/10.1126/science.aal3321')}",
        "  - kind: database",
        f"    label: {q(hgnc_label)}",
        f"    url: {q('https://www.genenames.org/')}",
        "review:",
        f"  drafted_by: {q('Claude (draft)')}",
        "  reviewed_by: []",
        "  notes: >-",
        block(notes),
        "",
    ]
    return "\n".join(lines)


def check(path: Path) -> None:
    """Parse the output back and re-run the content test's ambiguity check."""
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert data["type"] == "name" and data["multi"] is True and data["mode"] == "expert"
    seen: dict[str, str] = {}
    entries = [(a["canonical"], [a["canonical"], *a["aliases"]]) for a in data["answers"]]
    entries += [(f"wrong:{w['text']}", [w["text"], *w["aliases"]]) for w in data["wrong"]]
    for who, forms in entries:
        for f in forms:
            n = normalize(f)
            assert seen.get(n, who) == who, f"'{f}' is ambiguous between {seen[n]} and {who}"
            seen[n] = who
    assert all(set(a) == {"canonical", "aliases", "tier"} for a in data["answers"])


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--refresh", action="store_true", help="download the raw files again")
    build(ap.parse_args().refresh)
