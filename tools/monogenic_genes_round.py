# /// script
# requires-python = ">=3.11"
# dependencies = ["pyyaml>=6.0,<7"]
# ///
"""Build the expert round content/rounds/expert/monogenic-disease-genes.yaml.

"Name as many genes as you can whose mutations cause an inherited single-gene (monogenic) disease."

Ground truth, a gene is accepted when at least one of these holds:
  1. Orphanet (Orphadata "Rare diseases with their associated genes", en_product6.xml, CC BY 4.0) lists it
     with an *Assessed* association of type "Disease-causing germline mutation(s) in", "Disease-causing
     germline mutation(s) (loss of function) in" or "Disease-causing germline mutation(s) (gain of function)
     in". Not kept: "Major susceptibility factor in", "Modifying germline mutation in", "Role in the phenotype
     of" (contiguous-gene syndromes), "Candidate gene tested in", "Biomarker tested in", "Part of a fusion
     gene in" and "Disease-causing somatic mutation(s) in".
  2. ClinGen gene-disease validity (CC0) has a Definitive or Strong classification for it. ClinGen curates
     monogenic disease only; it fills gaps where Orphanet, which covers rare diseases only, has no entry.
  3. A short, sourced manual list (MANUAL_ADD) for textbook genes both sources miss.
Only HGNC genes are kept (protein-coding or RNA genes); Orphanet "disorder-associated loci" (SPG14, DYT13...)
without a gene are dropped. Canonical answer = current HGNC approved symbol (mapped by HGNC ID); aliases =
HGNC previous/alias symbols (CC0) plus curated protein names, filtered so that no spelling can point at two
genes, and never another gene's official symbol.

Usage:  uv run tools/monogenic_genes_round.py            # reuse files already in data/raw/
        uv run tools/monogenic_genes_round.py --refresh  # download them again

Tiers: curated tier-1 and tier-2 lists, everything else tier 3, then two caps against list-enumeration:
  - family cap: members of a symbol family with 4+ accepted genes (BBS1-BBS21, PEX*, SLC*, COL*, MT-ND*...) drop
    to tier 1, except curated flagships (the tier-1/tier-2 lists, e.g. FANCA, COL1A2, SCN1A, MT-TL1);
  - fame cap: genes famous for other reasons (cell-type and panel markers, somatic cancer genes, common-disease
    risk genes) are at most tier 2.

Raw downloads go to data/raw/ (gitignored, never committed), each with a .meta.json sidecar (URL, fetch date,
size, sha256). The output is deterministic for a given set of raw files. The French and German texts live in
this script too (WRONG, LOCAL_NAMES, render), so the generated file is complete.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import re
import sys
import textwrap
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "data" / "raw"
OUT = ROOT / "content" / "rounds" / "expert" / "monogenic-disease-genes.yaml"

# --- sources -------------------------------------------------------------------------------------

ORPHA_URL = "https://www.orphadata.com/data/xml/en_product6.xml"
ORPHA_FILE = RAW / "orphadata_en_product6.xml"
ORPHA_PAGE = "https://sciences.orphadata.com/genes/"
ORPHA_KEEP_TYPES = {
    "Disease-causing germline mutation(s) in",
    "Disease-causing germline mutation(s) (loss of function) in",
    "Disease-causing germline mutation(s) (gain of function) in",
}
ORPHA_KEEP_STATUS = {"Assessed"}

CLINGEN_URL = "https://search.clinicalgenome.org/kb/gene-validity/download"
CLINGEN_FILE = RAW / "clingen_gene_validity.csv"
CLINGEN_PAGE = "https://search.clinicalgenome.org/kb/gene-validity"
CLINGEN_KEEP = {"Definitive", "Strong"}

# Same HGNC custom download as tools/hpa_mito_round.py (shared cache file).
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
SECONDS_PER_ANSWER = 4

# Textbook genes that neither Orphanet nor ClinGen (Definitive/Strong) lists: {symbol: (disease, source label, url)}.
MANUAL_ADD: dict[str, tuple[str, str, str]] = {
    "MAPT": (
        "frontotemporal dementia with parkinsonism (FTDP-17), autosomal dominant",
        "MedlinePlus Genetics (NLM, public domain): MAPT gene; mutations cause frontotemporal dementia with "
        "parkinsonism-17 (Orphanet lists MAPT only as a major susceptibility factor)",
        "https://medlineplus.gov/genetics/gene/mapt/",
    ),
    "FLG": (
        "ichthyosis vulgaris, semidominant",
        "MedlinePlus Genetics (NLM, public domain): FLG gene; more than 40 FLG mutations cause ichthyosis "
        "vulgaris, a relatively common skin disorder, so it is outside Orphanet's rare-disease list",
        "https://medlineplus.gov/genetics/gene/flg/",
    ),
    "DUX4": (
        "facioscapulohumeral muscular dystrophy (FSHD), autosomal dominant",
        "MedlinePlus Genetics (NLM, public domain): DUX4 gene; FSHD results from inappropriate DUX4 expression "
        "in muscle (Orphanet lists DUX4 only as a candidate gene, not yet assessed)",
        "https://medlineplus.gov/genetics/gene/dux4/",
    ),
}

# Genes a reviewer decides to drop despite matching the rule: {symbol: reason}. Empty by default.
EXCLUDE: dict[str, str] = {}

# HGNC locus types that count as genes here (pseudogenes, regions, fragile sites and unknown loci do not).
GENE_LOCUS = re.compile(r"^(gene with protein product|RNA, |complex locus constituent|readthrough|immunoglobulin gene|T cell receptor gene|protocadherin)")

# Tier 1: textbook monogenic disease genes most researchers would name (in display order).
TIER1_ORDER = """
    CFTR HBB DMD HTT BRCA1 BRCA2 TP53 FMR1 F8 PAH SMN1 FBN1 HEXA RB1 APC NF1 MECP2 LDLR PKD1 G6PD MLH1 MSH2
    SOD1 APP PSEN1
""".split()
TIER1 = set(TIER1_ORDER)
# Tier 2: well known to many biomedical researchers (judgement call, see review notes). Specialist genes (FAH, HGD,
# PYGM, HMBS, GALT, ACADM, CBS, NPHS1, CTNS, ELANE, TNFRSF1A, SERPING1, CD40LG, CLCN1, CACNA1S, CNBP, PKP2, MT-TK,
# TOR1A, SDHD, KMT2D, CEP290, FOXG1) were moved to tier 3 after the 2026-12-07 fact-check.
TIER2 = set(
    """
    DMPK RET VHL HFE ATP7B SERPINA1 GBA1 F9 LMNA COL1A1 FGFR3 HBA1 HBA2
    PTEN CDH1 STK11 MSH6 PMS2 EPCAM MEN1 CDKN2A PALB2 CHEK2 ATM SDHB NF2 TSC1 TSC2 WT1 SMAD4 MUTYH
    PTCH1 KIT FH XPA XPC BLM WRN FANCA BAP1 DICER1
    ATXN1 ATXN2 ATXN3 CACNA1A FXN C9orf72 PRNP LRRK2 SNCA PRKN PINK1 PARK7 GRN MAPT TARDBP FUS PSEN2
    SCN1A UBE3A NOTCH3 PMP22 MPZ GJB1 MFN2 SPAST AR ABCD1 PLP1 GFAP ARSA GALC NPC1 CLN3 TREM2
    CDKL5
    DYSF CAPN3 EMD TTN NEB RYR1 SCN4A DUX4 GAA
    MYH7 MYBPC3 KCNQ1 KCNH2 SCN5A TNNT2 RYR2 TTR GLA ELN NKX2-5 TBX5 JAG1
    OTC IDUA IDS HPRT1 SMPD1 HEXB LPL APOB PCSK9 ABCA1 CYP21A2 TYR OCA2
    ATP7A APOE MTHFR
    F5 VWF JAK2 BTK IL2RG ADA WAS CYBB RAG1 RAG2 FOXP3 AIRE CTLA4 FAS MEFV NLRP3
    STAT3
    COL1A2 COL2A1 COL3A1 FGFR2 FGFR1 SOX9 TGFBR1 TGFBR2 COL7A1 KRT14 COL4A5 FLG
    PKD2
    RHO RPE65 ABCA4 USH2A MYO7A PAX6 OPA1 GJB2
    PTPN11 KRAS HRAS BRAF EGFR PIK3CA CREBBP EP300 CHD7 SHH
    POLG MT-TL1 MT-ND4 MT-ATP6
    INS KCNJ11 ABCC8 GCK HNF1A MC4R LEP LEPR POMC CASR GNAS SRY
    TERT TERC RUNX1
    """.split()
)
# Flagships keep their curated tier inside a capped family.
FLAGSHIPS = TIER1 | TIER2
# Family cap: a symbol family with at least this many accepted genes is capped at tier 1 (except flagships).
FAMILY_MIN = 4
# Fame cap (at most tier 2): genes a researcher may know for reasons other than a monogenic disease, so typing them
# should not pay the rare-answer bonus. Cell-type and panel markers, then somatic cancer genes and common-disease
# risk genes. Curated by hand; only accepted genes matter (the others are ignored).
FAMOUS_OTHER = set(
    """
    PTPRC CD3E CD3D CD3G CD19 CD79A CD79B CD8A CD247 CD27 CD40 CD70 CD55 CD59 CD46 MS4A1 LCK ZAP70 ITK IL7R
    CCR7 SELL CTLA4 PDCD1 CD274 CXCR4 CXCL12 TNF IFNG IL2RA IL10 IL6 IL6R B2M CIITA GZMB PRF1 FOXP3 CD14 CD68
    CD163 CSF1R ITGB2 ITGAM FCGR3A NCAM1 MPO LYZ VIM DES ACTA1 ACTA2 MYH11 TAGLN DCN PDPN PECAM1 CDH5 CD34 VWF
    PDGFRA PDGFRB KIT KRT1 KRT5 KRT8 KRT10 KRT14 KRT18 KRT19 KRT20 EPCAM CDH1 CDH2 TP63 SOX2 SOX9 SOX10 GATA1
    GATA2 GATA3 FOXJ1 MUC5B CDX2 NKX2-1 PAX5 PAX8 SFTPB SFTPC ALB TTR APOE TREM2 GFAP AQP4 OLIG2 MBP PLP1
    SNAP25 SYP TH NES TUBB3 MAP2 INS GCG SST PTF1A PDX1 NEUROD1 CHGA HNF1B HNF4A PROM1 LGR5 S100B MITF PMEL
    TYR TWIST1 SNAI2 ZEB2 FN1 SPP1 MMP9 RHO
    NPM1 TET2 DNMT3A ASXL1 EZH2 IDH2 CTNNB1 NRAS KRAS HRAS BRAF EGFR PIK3CA PTEN MET ALK ERBB2 ERBB3 ABL1 AKT1
    MTOR NOTCH1 ESR1 MYCN FLT3 MPL CALR JAK2 JAK3 SF3B1 SRSF2 U2AF1 MYD88 CARD11 FBXW7 ARID1A KMT2A CREBBP
    EP300 SETD2 PBRM1 KEAP1 NFE2L2 MAP2K1 ROS1 NTRK1 NTRK2 CBL SPOP FOXA1 GNAQ GNA11 GNAS TERT H3-3A ATRX DAXX
    POLE POLD1 MED12 CCND1 CDK4 MDM2 IKZF1 RUNX1 STAT5B
    TCF7L2 NOD2 FTO PNPLA3 TM6SF2 PTPN22 IL23R ATG16L1 APOL1 CFH ARMS2 HTRA1 SORL1 PPARG HMGCR LPA PCSK9 MC4R
    KCNJ11 SLC30A8
    """.split()
)

# Curated protein (or common) names HGNC does not list as symbols. Filtered like every other alias.
EXTRA_ALIASES = {
    "DMD": ["dystrophin"],
    "HTT": ["huntingtin"],
    "FBN1": ["fibrillin 1", "fibrillin-1"],
    "F8": ["factor VIII", "factor 8", "FVIII"],
    "F9": ["factor IX", "factor 9", "FIX"],
    "F5": ["factor V", "factor 5", "FV", "factor V Leiden"],
    "F2": ["prothrombin", "factor II", "factor 2"],
    "F7": ["factor VII", "factor 7"],
    "F10": ["factor X", "factor 10"],
    "F11": ["factor XI", "factor 11"],
    "F12": ["factor XII", "factor 12", "Hageman factor"],
    "F13A1": ["factor XIII A", "factor XIIIA"],
    "F13B": ["factor XIII B", "factor XIIIB"],
    "VWF": ["von Willebrand factor"],
    "HBB": ["beta-globin", "β-globin", "beta globin", "HbS", "sickle haemoglobin", "sickle hemoglobin",
            "sickle cell haemoglobin", "sickle cell hemoglobin"],
    "HEXA": ["hexosaminidase A", "beta-hexosaminidase A"],
    "HEXB": ["hexosaminidase B", "beta-hexosaminidase B"],
    "RB1": ["pRb", "retinoblastoma protein"],
    "PAH": ["phenylalanine hydroxylase"],
    "FXN": ["frataxin"],
    "LMNA": ["lamin A", "lamin A/C"],
    "NF1": ["neurofibromin"],
    "NF2": ["merlin"],
    "TSC1": ["hamartin"],
    "TSC2": ["tuberin"],
    "PKD1": ["polycystin 1", "polycystin-1"],
    "PKD2": ["polycystin 2", "polycystin-2"],
    "MEN1": ["menin"],
    "SERPINA1": ["alpha-1 antitrypsin", "alpha-1-antitrypsin", "α1-antitrypsin", "A1AT", "AAT"],
    "GBA1": ["glucocerebrosidase"],
    "GLA": ["alpha-galactosidase A", "α-galactosidase A"],
    "GAA": ["acid alpha-glucosidase", "acid maltase"],
    "EMD": ["emerin"],
    "DYSF": ["dysferlin"],
    "CAPN3": ["calpain 3", "calpain-3"],
    "TTN": ["titin"],
    "NEB": ["nebulin"],
    "RHO": ["rhodopsin"],
    "GJB2": ["connexin 26", "Cx26"],
    "GJB1": ["connexin 32", "Cx32"],
    "TP53": ["p53"],
    "CDH1": ["E-cadherin"],
    "CDH2": ["N-cadherin"],
    "CDH3": ["P-cadherin"],
    "CDH11": ["OB-cadherin"],
    "CDH15": ["M-cadherin"],
    "APP": ["amyloid precursor protein"],
    "PSEN1": ["presenilin 1", "presenilin-1"],
    "PSEN2": ["presenilin 2", "presenilin-2"],
    "SNCA": ["alpha-synuclein", "α-synuclein"],
    "PRKN": ["parkin"],
    "MAPT": ["tau"],
    "PRNP": ["prion protein"],
    "TTR": ["transthyretin"],
    "GRN": ["progranulin"],
    "SOD1": ["superoxide dismutase 1"],
    "LDLR": ["LDL receptor"],
    "VLDLR": ["VLDL receptor"],  # else "VLDL receptor" is one typo from "LDL receptor"
    "APOB": ["apolipoprotein B"],
    "APOE": ["apolipoprotein E"],
    "OTC": ["ornithine transcarbamylase"],
    "HPRT1": ["HPRT"],
    "G6PD": ["glucose-6-phosphate dehydrogenase"],
    "ADA": ["adenosine deaminase"],
    "BTK": ["Bruton tyrosine kinase", "Bruton's tyrosine kinase"],
    "MEFV": ["pyrin"],
    "NLRP3": ["cryopyrin"],
    "ELN": ["elastin"],
    "GCK": ["glucokinase"],
    "INS": ["insulin"],
    "LEP": ["leptin"],
    "LEPR": ["leptin receptor"],
    "AR": ["androgen receptor"],
    "TYR": ["tyrosinase"],
    "SPAST": ["spastin"],
    "MFN2": ["mitofusin 2", "mitofusin-2"],
    "MTM1": ["myotubularin"],
    "FLG": ["filaggrin"],
    "SMN1": ["survival motor neuron 1"],
    "CP": ["ceruloplasmin"],
    "ATP7B": ["Wilson ATPase"],
}

# HGNC synonyms that another gene outside the list also carries are dropped, except these, whose disease-gene
# meaning is the obvious one in this round. Filled after reviewing the script's report.
ALLOW_SHARED_SYNONYM: dict[str, list[str]] = {}
# Aliases too generic to credit one gene.
# PI3K names the whole kinase family, not PIK3CA alone; the others are family names that the family-stem rule below
# misses because the other members' names are not HGNC synonyms (CDKN2B, TGFB2, TNFRSF1B...).
DROP_ALIASES: set[str] = {"PI3K", "CDKN2", "INK4", "TGFbeta", "TGF-beta", "TNF-R", "TNFAR"}
# HGNC synonyms kept although another accepted gene's name is the same spelling plus a suffix: they are the usual name
# of one gene, not a family stem (GBA was GBA1's symbol until 2023; ND4 vs ND4L, ATP6/ATP8 and COI vs COII are the
# mitochondrial short names; ACTH is the POMC hormone, ACTHR the receptor gene MC2R).
ALLOW_STEM: set[str] = {"GBA", "ND4", "ATP6", "ATP8", "COI", "ACTH"}
# Curated aliases kept although they are one typo from an unlisted gene's name: the unlisted neighbours get a wrong
# entry instead (NEAR_WRONG below, plus the automatic near-miss entries), so the typo tolerance cannot mix them up.
ALLOW_NEAR: set[str] = {"E-cadherin", "P-cadherin", "N-cadherin", "M-cadherin", "OB-cadherin"}

# Disease names and disease-locus codes, not gene names. The explicit names are dropped wherever they come from; the
# numbered locus codes only from HGNC *alias* symbols (previous symbols were official gene symbols once, e.g. PARK2,
# SCA1, so they are kept).
DISEASE_ALIASES = set(
    """
    ALD ACH CADASIL CASIL CJD LHON MERRF MELAS FMF CGD XLA IPEX SMA SMA@ RTT AIS SBMA MJD FRDA HNPP STGD APECED
    AKU WBS SVAS WMS MASS SGS JWS BCNS NBCCS HGPS PJS BZS SMEI FHH NSHPT TGD FCAS FCU MWS AGS AHD AWS PPND DDPAC
    FTDP-17 MSTD ICCD IVF HYPP HYKPP hypoPP CCO FHM APCA JNCL BTS SMMCI TPTPS ADPSP GSE AIID PIDX XPID CNF ASLN
    ATS AOM SEDC THC GUD FFM NTG NPG HEMA AR-JP PDJ CMTX LQT PHHI HRINS MNK PBT CTS TMD OBS ATA ATC ATD MHS
    adrenoleukodystrophy CELIAC3 MSSE ESS1 HBBD CDCD2 PGL FCC2 UPS HUS CMT1 LGMD2 MLM CMM2
    """.split()
)
DISEASE_LOCUS = re.compile(
    r"^(CMT|LGMD|SCA|SPG|DFN[AB]?|RP|LQT|CMD|CMH|CMPD|MODY|HNPCC|EBS|EBD|EBR|USH|BBS|JBTS|MKS|NPHP|LCA|SLSN|PARK|"
    r"ALS|HHF|TNDM|IDDM|MRX|MRXS|EIEE|DEE|FEB|GEFSP|GEFS|CORD|ARMD|STGD|OCA|DYT|HSCR|MEN|MTC|PGL|HAE|IMD|HIGM|"
    r"EDS|OI|COCA|LFS|ARVC|ARVD|CSNB|CSNBAD|PFHB|MHS|MHP|GSD|CAH|HHC|NSRD|CMTX|HPE|CLN|DM|AN|NEM|HMSN|SMA|SMAX|"
    r"MCPH|PCH|CDG|NBIA|HLD|CPEO|PEO|MFS|LDS|BWS|EPM|BFNS|BFNC|HPT|MCOP|MCOPCB|XLRS|RCD|CRD|ECTD|SRTD|SRPS|SEMD|"
    r"EDMD|FSHD|HSAN|HSN|DSMA|ADPKD|ARPKD|NS|CFC|POF|AD|FAD|SCIDX|AGMX|SCID|EA|HH|JLNS|CIAS|FHL|XLP|ALPS|APS|"
    r"CVID|NPHS|HCHOLA|HDLDT|EIG|LCHAD|MPS|SLOS)\d+[A-Z]?\d*$"
)

# Clone IDs, ORF placeholders and other identifiers nobody would type as a gene (as in hpa_mito_round.py).
NOISE_ALIAS = re.compile(
    r"^(FLJ|KIAA|MGC|DKFZ|HSPC|CGI-?\d|PRO\d|UNQ\d|PSEC\d|LOC\d|hCG|bA\d|dJ\d|RP\d+-|CT[ABCD]-|"
    r"A[CL]\d{6}|My\d{3}|CDA\d|MDS\d|PP\d{3,}|HSZ)"
    r"|^C(\d+|X|Y)orf\d+$"
    r"|^Y[A-P][LR]\d{3}[WC]"
    r"|^D(\d+|X|Y)S\d+$"
    r"|lnc|^LINC\d",
    re.IGNORECASE,
)

NBSP = " "  # French typography: no-break space before ! ? : ;

# French and German names players may type for curated protein names (the HGNC symbol is shown first, so it stays
# the displayed name). Only where the local spelling differs from the English aliases; checked for collisions.
LOCAL_NAMES: dict[str, dict[str, list[str]]] = {
    "DMD": {"fr": ["dystrophine"]},
    "HTT": {"fr": ["huntingtine"]},
    "FBN1": {"fr": ["fibrilline 1"]},
    "F8": {"fr": ["facteur VIII", "facteur 8"], "de": ["Faktor VIII", "Faktor 8"]},
    "F9": {"fr": ["facteur IX", "facteur 9"], "de": ["Faktor IX", "Faktor 9"]},
    "F5": {"fr": ["facteur V", "facteur 5", "facteur V Leiden"], "de": ["Faktor V", "Faktor 5", "Faktor-V-Leiden"]},
    "F2": {"fr": ["prothrombine", "facteur II", "facteur 2"], "de": ["Faktor II", "Faktor 2"]},
    "F7": {"fr": ["facteur VII", "facteur 7"], "de": ["Faktor VII", "Faktor 7"]},
    "F10": {"fr": ["facteur X", "facteur 10"], "de": ["Faktor X", "Faktor 10"]},
    "F11": {"fr": ["facteur XI", "facteur 11"], "de": ["Faktor XI", "Faktor 11"]},
    "F12": {"fr": ["facteur XII", "facteur 12", "facteur Hageman"], "de": ["Faktor XII", "Faktor 12", "Hageman-Faktor"]},
    "VWF": {"fr": ["facteur von Willebrand", "facteur Willebrand"], "de": ["Von-Willebrand-Faktor", "Willebrand-Faktor"]},
    "HBB": {"fr": ["bêta-globine", "globine bêta", "hémoglobine S", "hémoglobine drépanocytaire"],
            "de": ["Sichelzellhämoglobin", "Hämoglobin S"]},
    "PAH": {"de": ["Phenylalaninhydroxylase"]},
    "FXN": {"fr": ["frataxine"]},
    "LMNA": {"fr": ["lamine A", "lamine A/C"]},
    "NF1": {"fr": ["neurofibromine"]},
    "NF2": {"fr": ["merline"]},
    "TSC1": {"fr": ["hamartine"]},
    "TSC2": {"fr": ["tubérine"]},
    "PKD1": {"fr": ["polycystine 1"]},
    "PKD2": {"fr": ["polycystine 2"]},
    "MEN1": {"fr": ["ménine"]},
    "SERPINA1": {"fr": ["alpha-1 antitrypsine", "alpha-1-antitrypsine"]},
    "GLA": {"de": ["Alpha-Galaktosidase A"]},
    "GAA": {"fr": ["alpha-glucosidase acide", "maltase acide"], "de": ["saure Alpha-Glukosidase", "saure Maltase"]},
    "EMD": {"fr": ["émerine"]},
    "DYSF": {"fr": ["dysferline"]},
    "CAPN3": {"fr": ["calpaïne 3"]},
    "TTN": {"fr": ["titine"]},
    "NEB": {"fr": ["nébuline"]},
    "RHO": {"fr": ["rhodopsine"]},
    "GJB2": {"fr": ["connexine 26"]},
    "GJB1": {"fr": ["connexine 32"]},
    "CDH1": {"fr": ["E-cadhérine"]},
    "APP": {"fr": ["protéine précurseur de l'amyloïde"], "de": ["Amyloid-Vorläuferprotein"]},
    "PSEN1": {"fr": ["préséniline 1"]},
    "PSEN2": {"fr": ["préséniline 2"]},
    "SNCA": {"fr": ["alpha-synucléine"]},
    "PRKN": {"fr": ["parkine"]},
    "MAPT": {"fr": ["protéine tau"], "de": ["Tau-Protein"]},
    "PRNP": {"fr": ["protéine prion"]},
    "TTR": {"fr": ["transthyrétine"]},
    "GRN": {"fr": ["progranuline"]},
    "SOD1": {"fr": ["superoxyde dismutase 1"], "de": ["Superoxiddismutase 1"]},
    "LDLR": {"fr": ["récepteur des LDL", "récepteur LDL"], "de": ["LDL-Rezeptor"]},
    "VLDLR": {"fr": ["récepteur des VLDL"], "de": ["VLDL-Rezeptor"]},
    "APOB": {"fr": ["apolipoprotéine B"]},
    "APOE": {"fr": ["apolipoprotéine E"]},
    "OTC": {"de": ["Ornithin-Transcarbamylase"]},
    "G6PD": {"fr": ["glucose-6-phosphate déshydrogénase"], "de": ["Glukose-6-phosphat-Dehydrogenase", "Glucose-6-phosphat-Dehydrogenase"]},
    "ADA": {"fr": ["adénosine désaminase"], "de": ["Adenosin-Desaminase"]},
    "BTK": {"fr": ["tyrosine kinase de Bruton"], "de": ["Bruton-Tyrosinkinase"]},
    "MEFV": {"fr": ["pyrine"]},
    "NLRP3": {"fr": ["cryopyrine"]},
    "ELN": {"fr": ["élastine"]},
    "GCK": {"de": ["Glukokinase"]},
    "INS": {"fr": ["insuline"]},
    "LEP": {"fr": ["leptine"]},
    "LEPR": {"fr": ["récepteur de la leptine"], "de": ["Leptinrezeptor"]},
    "AR": {"fr": ["récepteur des androgènes"], "de": ["Androgenrezeptor"]},
    "SPAST": {"fr": ["spastine"]},
    "MFN2": {"fr": ["mitofusine 2"]},
    "MTM1": {"fr": ["myotubularine"]},
    "FLG": {"fr": ["filaggrine"]},
    "CP": {"fr": ["céruloplasmine"], "de": ["Coeruloplasmin", "Caeruloplasmin"]},
    "RB1": {"fr": ["protéine du rétinoblastome"], "de": ["Retinoblastom-Protein"]},
}

# Friendly hints for common guesses that are not accepted. Each: text, aliases, note (en/fr/de), optional local
# names, and genes that must NOT be accepted (asserted).
def _which(a: str, b: str) -> dict[str, str]:
    return {"en": f"Which one? {a} and {b} each count.", "fr": f"Lequel{NBSP}? {a} et {b} comptent chacun.",
            "de": f"Welches? {a} und {b} zählen beide."}


def _two(a: str, b: str) -> dict[str, str]:
    return {"en": f"Two genes! {a} and {b} each count.", "fr": f"Deux gènes{NBSP}! {a} et {b} comptent chacun.",
            "de": f"Zwei Gene! {a} und {b} zählen beide."}


WRONG: list[dict] = [
    {"text": "BRCA", "aliases": ["BRCA genes"], "note": _two("BRCA1", "BRCA2")},
    {"text": "TSC", "aliases": [], "note": _two("TSC1", "TSC2")},
    {"text": "PKD", "aliases": ["polycystin", "polycystins"], "note": _which("PKD1", "PKD2"),
     "names": {"fr": ["polycystine", "polycystines"]}},
    {"text": "NF", "aliases": [], "note": {
        "en": "Which one? NF1 and NF2 are different genes, and each counts.",
        "fr": f"Lequel{NBSP}? NF1 et NF2 sont deux gènes différents, et chacun compte.",
        "de": "Welches? NF1 und NF2 sind verschiedene Gene, und beide zählen."}},
    {"text": "alpha-globin", "aliases": ["α-globin", "HBA"], "note": {
        "en": "Two alpha-globin genes, HBA1 and HBA2: each counts.",
        "fr": f"Deux gènes d'alpha-globine, HBA1 et HBA2{NBSP}: chacun compte.",
        "de": "Zwei Alpha-Globin-Gene, HBA1 und HBA2: beide zählen."},
     "names": {"fr": ["alpha-globine", "globine alpha"]}},
    {"text": "presenilin", "aliases": ["presenilins", "PSEN"], "note": _which("PSEN1", "PSEN2"),
     "names": {"fr": ["préséniline", "présénilines"]}},
    {"text": "fibrillin", "aliases": ["fibrillins", "FBN"], "note": _which("FBN1", "FBN2"),
     "names": {"fr": ["fibrilline", "fibrillines"]}},
    {"text": "type I collagen", "aliases": ["collagen I", "collagen type I", "type 1 collagen", "collagen 1",
                                            "collagen type 1", "COL1"],
     "note": _which("COL1A1", "COL1A2"),
     "names": {"fr": ["collagène de type I", "collagène I", "collagène de type 1", "collagène 1"],
               "de": ["Kollagen Typ I", "Typ-I-Kollagen", "Kollagen I", "Kollagen Typ 1", "Kollagen 1"]}},
    {"text": "factor XIII", "aliases": ["factor 13", "FXIII"], "note": {
        "en": "Two genes: F13A1 and F13B each count.",
        "fr": f"Deux gènes{NBSP}: F13A1 et F13B comptent chacun.",
        "de": "Zwei Gene: F13A1 und F13B zählen beide."},
     "names": {"fr": ["facteur XIII", "facteur 13"], "de": ["Faktor XIII", "Faktor 13"]}},
    {"text": "SMN2", "aliases": ["SMN"], "must_not": ["SMN2"], "note": {
        "en": "SMN2 copy number changes how severe spinal muscular atrophy is, but loss of SMN1 causes it. Try SMN1!",
        "fr": f"Le nombre de copies de SMN2 module la sévérité de l'amyotrophie spinale, mais c'est la perte de SMN1 "
              f"qui la cause. Essaie SMN1{NBSP}!",
        "de": "Die Kopienzahl von SMN2 beeinflusst, wie schwer die spinale Muskelatrophie verläuft, verursacht wird sie "
              "aber durch den Verlust von SMN1. Versuch es mit SMN1!"}},
    {"text": "HLA-B27", "aliases": ["HLA-B", "HLA B27", "B27"], "must_not": ["HLA-B"], "note": {
        "en": "A strong risk factor for ankylosing spondylitis, not a single-gene cause.",
        "fr": "Un facteur de risque majeur de spondylarthrite ankylosante, pas une cause monogénique.",
        "de": "Ein starker Risikofaktor für Morbus Bechterew (ankylosierende Spondylitis), keine monogene Ursache."}},
    {"text": "HLA-DQ2", "aliases": ["DQ2", "DQ2.5", "HLA-DQ2.5", "HLA-DQ8", "DQ8"], "must_not": ["HLA-DQA1", "HLA-DQB1"],
     "note": {
        "en": "A risk factor for coeliac disease, not a single-gene cause.",
        "fr": "Un facteur de risque de la maladie cœliaque, pas une cause monogénique.",
        "de": "Ein Risikofaktor für Zöliakie, keine monogene Ursache."}},
    {"text": "CCR5", "aliases": ["CCR5-delta32", "CCR5 delta 32", "CCR5Δ32"], "must_not": ["CCR5"], "note": {
        "en": "Its delta32 variant protects against HIV infection rather than causing a disease.",
        "fr": "Son variant delta32 protège contre l'infection par le VIH au lieu de causer une maladie.",
        "de": "Seine Delta32-Variante schützt vor einer HIV-Infektion, statt eine Krankheit zu verursachen."}},
    {"text": "BCR-ABL1", "aliases": ["BCR-ABL", "BCR::ABL1", "BCR"], "must_not": ["BCR"], "note": {
        "en": "A fusion gene made by an acquired translocation in leukaemia cells (the Philadelphia chromosome), not "
              "an inherited mutation.",
        "fr": "Un gène de fusion issu d'une translocation acquise dans les cellules leucémiques (le chromosome "
              "Philadelphie), pas une mutation héréditaire.",
        "de": "Ein Fusionsgen aus einer erworbenen Translokation in Leukämiezellen (dem Philadelphia-Chromosom), "
              "keine erbliche Mutation."}},
    {"text": "MYC", "aliases": ["c-Myc"], "must_not": ["MYC"], "note": {
        "en": "Its famous changes, such as the Burkitt lymphoma translocation, are acquired in tumour cells, not "
              "inherited.",
        "fr": "Ses altérations les plus connues, comme la translocation du lymphome de Burkitt, sont acquises dans les "
              "cellules tumorales, pas héritées.",
        "de": "Seine bekannten Veränderungen, etwa die Translokation beim Burkitt-Lymphom, entstehen erst in "
              "Tumorzellen und werden nicht vererbt."}},
    {"text": "IDH1", "aliases": [], "must_not": ["IDH1"], "note": {
        "en": "IDH1 mutations in gliomas and enchondromas are acquired (somatic), not inherited.",
        "fr": "Les mutations d'IDH1 dans les gliomes et les enchondromes sont acquises (somatiques), pas héritées.",
        "de": "IDH1-Mutationen in Gliomen und Enchondromen sind erworben (somatisch), nicht vererbt."}},
    {"text": "SNRPN", "aliases": ["SNORD116"], "must_not": ["SNRPN", "SNORD116"], "note": {
        "en": "Prader-Willi syndrome usually comes from losing the paternal copies of a whole set of genes in "
              "15q11-q13 (by a deletion or maternal uniparental disomy), not from a mutation in one gene.",
        "fr": "Le syndrome de Prader-Willi vient en général de la perte des copies paternelles de tout un groupe de "
              "gènes en 15q11-q13 (par délétion ou disomie uniparentale maternelle), pas de la mutation d'un seul gène.",
        "de": "Das Prader-Willi-Syndrom entsteht meist durch den Verlust der väterlichen Kopien einer ganzen Gruppe "
              "von Genen in 15q11-q13 (durch eine Deletion oder maternale uniparentale Disomie), nicht durch die "
              "Mutation eines einzelnen Gens."}},
    {"text": "trisomy 21", "aliases": ["Down syndrome", "chromosome 21", "T21"], "note": {
        "en": "Down syndrome comes from an extra chromosome 21, not from a mutation in one gene.",
        "fr": "La trisomie 21 vient d'un chromosome 21 en trop, pas de la mutation d'un seul gène.",
        "de": "Das Down-Syndrom entsteht durch ein zusätzliches Chromosom 21, nicht durch die Mutation eines "
              "einzelnen Gens."},
     "names": {"fr": ["trisomie 21", "syndrome de Down"], "de": ["Trisomie 21", "Down-Syndrom"]}},
    {"text": "APOE4", "aliases": ["APOE e4", "APOE ε4", "APOE epsilon 4", "APOE4 allele"], "note": {
        "en": "A risk allele for Alzheimer's disease; APOE itself counts through a rare kidney disease, lipoprotein "
              "glomerulopathy.",
        "fr": f"Un allèle de risque de la maladie d'Alzheimer{NBSP}; APOE lui-même compte grâce à une maladie rénale "
              f"rare, la glomérulopathie à lipoprotéines.",
        "de": "Ein Risikoallel für Alzheimer; APOE selbst zählt wegen einer seltenen Nierenkrankheit, "
              "der Lipoprotein-Glomerulopathie."}},
]

# Unlisted genes whose common protein name is one typo from an accepted alias (the typo tolerance would credit the
# wrong gene): (name, aliases, HGNC symbol). Generated notes; skipped if the gene turns out to be accepted.
NEAR_WRONG = [
    ("VE-cadherin", [], "CDH5"),
    ("R-cadherin", [], "CDH4"),
    ("T-cadherin", ["H-cadherin"], "CDH13"),
    ("K-cadherin", [], "CDH6"),
]


def not_listed_note(form: str, near: str | None = None) -> dict[str, str]:
    """True for every unlisted gene, also those that ClinGen lists with weaker evidence (PIGB is "Moderate")."""
    form_fr, form_de = form.replace("cadherin", "cadhérine"), form.replace("cadherin", "Cadherin")
    lead = {"en": f"Spelled almost like a synonym of {near}, but ", "fr": f"S'écrit presque comme un synonyme de {near}, mais ",
            "de": f"Schreibt sich fast wie ein Synonym von {near}, aber "} if near else {"en": "", "fr": "", "de": ""}
    if near and near[0] in "AEIOUY":
        lead["fr"] = f"S'écrit presque comme un synonyme d'{near}, mais "
    return {"en": lead["en"] + f"{form} does not count: neither Orphanet nor ClinGen (Strong or Definitive evidence) "
                               f"links it to a single-gene disease.",
            "fr": lead["fr"] + f"{form_fr} ne compte pas{NBSP}: ni Orphanet ni ClinGen (niveau de preuve «{NBSP}Strong{NBSP}» ou "
                               f"«{NBSP}Definitive{NBSP}») n'indique de lien avec une maladie monogénique.",
            "de": lead["de"] + f"{form_de} zählt nicht: Weder Orphanet noch ClinGen (Evidenz „Strong“ oder „Definitive“) "
                               f"verknüpft es mit einer monogenen Krankheit."}


# Textbook monogenic disease genes checked for the reviewer report (sanity check of the source).
FAMOUS_CHECK = """
    CFTR HBB HBA1 HBA2 DMD HTT BRCA1 BRCA2 FBN1 F8 F9 PAH SMN1 FMR1 HEXA GBA1 GLA NF1 NF2 TSC1 TSC2 RB1 TP53
    APC MLH1 MSH2 MSH6 PMS2 VHL RET MEN1 PKD1 PKD2 COL1A1 COL1A2 FGFR3 DMPK LDLR APOB PCSK9 MECP2 SOD1
    C9orf72 ATXN1 ATXN3 FXN HFE ATP7B ATP7A G6PD OTC IDUA IDS GAA LMNA MYH7 MYBPC3 KCNQ1 KCNH2 SCN5A RYR1
    SCN1A PTEN CDH1 STK11 ABCA4 RHO RPE65 GJB2 COL4A5 SERPINA1 HPRT1 BTK ADA IL2RG WAS CYBB F5 VWF PRNP APP
    PSEN1 PSEN2 LRRK2 PRKN PINK1 SNCA MAPT GRN TTR NPC1 SMPD1 ABCD1 CYP21A2 AR SRY FGFR2 COL7A1 KRT14 ELN
    NOTCH3 JAG1 TBX5 PTPN11 PALB2 ATM BLM UBE3A MT-TL1 POLG FLG CNBP DUX4 TARDBP FUS MEFV INS GCK HNF1A
""".split()

# --- matching (mirror of src/game/match.ts normalizeAnswer) -------------------------------------

GREEK = {"α": "alpha", "β": "beta", "γ": "gamma", "δ": "delta", "ε": "epsilon", "κ": "kappa",
         "λ": "lambda", "μ": "mu", "τ": "tau", "ω": "omega"}


# A leading article ("the", "le", "die"...), as in match.ts.
ARTICLE = re.compile(r"^(?:(?:the|an?|les?|la|une?|des|der|die|das|dem|den|eine?)\s+|l['’]\s*)")


def normalize(s: str) -> str:
    t = unicodedata.normalize("NFKC", s).lower().strip()
    t = ARTICLE.sub("", t).replace("ß", "ss").replace("œ", "oe").replace("æ", "ae")
    t = re.sub("[αβγδεκλμτω]", lambda m: GREEK[m.group()], t)
    t = re.sub("[\u0300-\u036f]", "", unicodedata.normalize("NFKD", t))
    return re.sub(r"[\s\-–—_.,'’\"()/+]", "", t)


# The game forgives one typo for inputs this long (FUZZY_MIN_LENGTH in match.ts), but never in inputs with a digit.
FUZZY_MIN_LENGTH = 8


def fuzzy_ok(n: str) -> bool:
    """True if the game would forgive one typo in this normalised input."""
    return len(n) >= FUZZY_MIN_LENGTH and not re.search(r"\d", n)


class NearMiss:
    """Fast "within Levenshtein distance 1" lookup against a fixed set of strings."""

    def __init__(self, words: set[str]):
        self.words = words
        self.dels: set[str] = set()
        self.subs: set[tuple[int, str]] = set()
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


def within_one(a: str, b: str) -> bool:
    """Levenshtein distance <= 1."""
    if a == b:
        return True
    if abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        return sum(x != y for x, y in zip(a, b)) == 1
    if len(a) > len(b):
        a, b = b, a
    return any(b[:i] + b[i + 1:] == a for i in range(len(b)))


def symbol_stem(s: str) -> str:
    """Family stem of a gene symbol: BBS10 -> BBS, COL4A1 -> COL, FANCD2 -> FANC, MT-TL1 -> MT-, KRT6A -> KRT."""
    if re.fullmatch(r"FANC[A-Z]+\d*", s):
        return "FANC"
    if s.startswith("MT-"):
        return "MT-"  # the 37 mitochondrially encoded genes are one closed, listable set
    return re.sub(r"\d+[A-Z]?\d*$", "", s)


def answer_all_forms(a: dict) -> list[str]:
    return [a["canonical"], *a["aliases"], *(f for v in a.get("names", {}).values() for f in v)]


def wrong_all_forms(w: dict) -> list[str]:
    return [w["text"], *w.get("aliases", []), *(f for v in w.get("names", {}).values() for f in v)]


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


def load_hgnc(path: Path) -> list[dict]:
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    need = {"HGNC ID", "Approved symbol", "Locus type", "Previous symbols", "Alias symbols"}
    assert rows and need <= set(rows[0]), f"{path} does not look like the HGNC download; rerun with --refresh"
    for r in rows:
        r["prev"] = split_list(r["Previous symbols"], ",")
        r["alias"] = split_list(r["Alias symbols"], ",")
    return rows


def load_orphanet(path: Path) -> tuple[list[dict], dict]:
    """One record per disorder-gene association."""
    root = ET.parse(path).getroot()
    info = {
        "date": root.get("date", ""),
        "version": root.get("version", ""),
        "licence": root.findtext("Availability/Licence/ShortIdentifier") or "",
        "disorders": len(root.findall("DisorderList/Disorder")),
    }
    out = []
    for d in root.iter("Disorder"):
        for a in d.iter("DisorderGeneAssociation"):
            hgnc = [x.findtext("Reference") for x in a.iter("ExternalReference") if x.findtext("Source") == "HGNC"]
            out.append({
                "disorder": d.findtext("Name"),
                "symbol": a.findtext("Gene/Symbol"),
                "hgnc_id": f"HGNC:{hgnc[0]}" if hgnc else "",
                "type": a.findtext("DisorderGeneAssociationType/Name"),
                "status": a.findtext("DisorderGeneAssociationStatus/Name"),
            })
    return out, info


def load_clingen(path: Path) -> tuple[list[dict], str]:
    with path.open(encoding="utf-8", newline="") as f:
        rows = list(csv.reader(f))
    created = next((r[0].split(":", 1)[1].strip() for r in rows if r and r[0].startswith("FILE CREATED")), "")
    hdr_i = next(i for i, r in enumerate(rows) if r and r[0] == "GENE SYMBOL")
    hdr = rows[hdr_i]
    assert {"GENE SYMBOL", "GENE ID (HGNC)", "CLASSIFICATION", "MOI"} <= set(hdr), "unexpected ClinGen header"
    data = [dict(zip(hdr, r)) for r in rows[hdr_i + 1:] if len(r) == len(hdr) and not r[0].startswith("+")]
    return data, created


# --- build ---------------------------------------------------------------------------------------


def build(refresh: bool) -> None:
    orpha_meta = fetch(ORPHA_URL, ORPHA_FILE, refresh)
    clingen_meta = fetch(CLINGEN_URL, CLINGEN_FILE, refresh)
    hgnc_meta = fetch(HGNC_URL, HGNC_FILE, refresh)
    orpha, orpha_info = load_orphanet(ORPHA_FILE)
    clingen, clingen_created = load_clingen(CLINGEN_FILE)
    hgnc = load_hgnc(HGNC_FILE)
    assert orpha_info["licence"] == "CC-BY-4.0", f"Orphadata licence changed: {orpha_info['licence']}"

    by_id = {r["HGNC ID"]: r for r in hgnc}
    by_sym = {r["Approved symbol"]: r for r in hgnc}
    by_sym_upper = {r["Approved symbol"].upper(): r for r in hgnc}
    by_prev: dict[str, list[dict]] = defaultdict(list)
    for r in hgnc:
        for p in r["prev"]:
            by_prev[p.upper()].append(r)

    def resolve(hgnc_id: str, symbol: str) -> dict | None:
        h = by_id.get(hgnc_id) or by_sym.get(symbol) or by_sym_upper.get(symbol.upper())
        if h is None and len(by_prev.get(symbol.upper(), [])) == 1:
            h = by_prev[symbol.upper()][0]
        return h

    # Evidence per gene: canonical -> list of "source: disease" strings.
    evidence: dict[str, list[str]] = defaultdict(list)
    dropped: dict[str, str] = {}
    orpha_kept = [a for a in orpha if a["type"] in ORPHA_KEEP_TYPES and a["status"] in ORPHA_KEEP_STATUS]
    for a in orpha_kept:
        h = resolve(a["hgnc_id"], a["symbol"])
        if h is None:
            dropped[a["symbol"]] = "Orphanet loci with no HGNC gene"
            continue
        evidence[h["Approved symbol"]].append(f"Orphanet: {a['disorder']}")
    clingen_kept = [r for r in clingen if r["CLASSIFICATION"] in CLINGEN_KEEP]
    for r in clingen_kept:
        h = resolve(r["GENE ID (HGNC)"], r["GENE SYMBOL"])
        if h is None:
            dropped[r["GENE SYMBOL"]] = "ClinGen symbol with no HGNC gene"
            continue
        evidence[h["Approved symbol"]].append(f"ClinGen: {r['DISEASE LABEL']}")
    orpha_genes = {s for s, ev in evidence.items() if any(e.startswith("Orphanet") for e in ev)}
    clingen_only = sorted(s for s, ev in evidence.items() if all(e.startswith("ClinGen") for e in ev))
    manual_used = []
    for sym, (disease, _, _) in MANUAL_ADD.items():
        assert sym in by_sym, f"manual gene {sym} is not an HGNC symbol"
        if sym in evidence:
            print(f"warning: manual gene {sym} is already accepted by the sources; drop it from MANUAL_ADD", file=sys.stderr)
            continue
        evidence[sym].append(f"manual: {disease}")
        manual_used.append(sym)

    accepted: set[str] = set()
    for sym in evidence:
        h = by_sym[sym]
        if not GENE_LOCUS.match(h["Locus type"]):
            dropped[sym] = f"HGNC locus type '{h['Locus type']}'"
        elif sym in EXCLUDE:
            dropped[sym] = f"excluded: {EXCLUDE[sym]}"
        else:
            accepted.add(sym)
    # The game ignores hyphens, so e.g. MT-TP (tRNA-Pro) and MTTP (abetalipoproteinemia) are the same input:
    # keep the protein-coding gene and drop the other.
    groups: dict[str, list[str]] = defaultdict(list)
    for sym in accepted:
        groups[normalize(sym)].append(sym)
    for syms in groups.values():
        if len(syms) > 1:
            syms.sort(key=lambda x: (by_sym[x]["Locus type"] != "gene with protein product", x))
            for other in syms[1:]:
                accepted.discard(other)
                dropped[other] = f"gene typed exactly like {syms[0]} once hyphens are ignored"

    # Spellings that must never become an alias of an accepted gene.
    official_other = {normalize(r["Approved symbol"]) for r in hgnc if r["Approved symbol"] not in accepted}
    coding_other = [r for r in hgnc if r["Approved symbol"] not in accepted and r["Locus type"] == "gene with protein product"]
    synonym_other = {normalize(x) for r in coding_other for x in r["prev"] + r["alias"]}
    near_wrong = [(t, al, g) for t, al, g in NEAR_WRONG if g not in accepted]
    wrong_forms = {normalize(f) for w in WRONG for f in wrong_all_forms(w)}
    wrong_forms |= {normalize(f) for t, al, _ in near_wrong for f in [t, *al]}
    near_other = NearMiss({normalize(r["Approved symbol"]) for r in coding_other} | synonym_other)
    canon_norm = {normalize(s): s for s in accepted}
    assert len(canon_norm) == len(accepted), "two canonical symbols normalise to the same string"

    reasons = Counter()
    disease_dropped: list[str] = []
    dropped_famous_alias: list[str] = []
    stem_dropped: list[str] = []
    cands: dict[str, list[str]] = {}
    for sym in accepted:
        h = by_sym[sym]
        raw = h["prev"] + h["alias"] + EXTRA_ALIASES.get(sym, [])
        keep = []
        for a in raw:
            n = normalize(a)
            if n == normalize(sym):
                continue
            if a in DISEASE_ALIASES or (a in h["alias"] and a not in h["prev"] and DISEASE_LOCUS.match(a)):
                reasons["disease name or disease-locus code"] += 1
                disease_dropped.append(f"{sym}:{a}")
            elif NOISE_ALIAS.search(a):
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
    # Family stems: an HGNC synonym is dropped when another accepted gene's symbol or synonym is that same spelling
    # plus a member suffix of 1-2 characters (a number, or a letter with an optional digit: GLUT vs GLUT2, AKT vs
    # AKT2, MYH vs MYH7, FLN vs FLNA, IL2R vs IL2RA): it names the family, not one member. A number never extends a
    # number (GLUT1 vs GLUT10 is not a family stem). Curated protein names and ALLOW_STEM are exempt.
    other_forms_by_prefix: dict[str, set[str]] = defaultdict(set)
    for sym in accepted:
        for f in {normalize(sym), *(normalize(a) for a in cands[sym])}:
            for k in (1, 2):
                stem, suffix = f[:-k], f[-k:]
                # (R and L name a receptor or ligand, a different gene rather than a family member: CD95 vs CD95L.)
                if (stem and re.fullmatch(r"\d{1,2}|[a-qs-z]\d?|[a-km-z]\d", suffix) and suffix not in ("r", "l")
                        and not (stem[-1].isdigit() and suffix[0].isdigit())):
                    other_forms_by_prefix[stem].add(sym)

    answers = []
    for sym in sorted(accepted, key=lambda s: (s.upper(), s)):
        final: dict[str, str] = {}
        curated = set(EXTRA_ALIASES.get(sym, []))
        for a in sorted(set(cands[sym]), key=lambda x: (x.lower(), x)):
            n = normalize(a)
            why = None
            if n in canon_norm and canon_norm[n] != sym:
                why = "is another accepted gene's symbol"
            elif len(owners[n]) > 1:
                why = "shared by two accepted genes"
            elif n in official_other:
                why = "official symbol of a gene outside the list"
            elif n in synonym_other and a not in ALLOW_SHARED_SYNONYM.get(sym, []):
                why = "also a synonym of a protein-coding gene outside the list"
            elif a not in curated and a not in ALLOW_STEM and other_forms_by_prefix.get(n, set()) - {sym}:
                why = "family stem (another accepted gene is this name plus 1-2 characters)"
                stem_dropped.append(f"{sym}:{a}")
            elif fuzzy_ok(n) and a not in ALLOW_NEAR and near_other.close(n):
                why = "one typo away from another gene's symbol or synonym"
            elif n in wrong_forms:
                why = "collides with a listed wrong answer"
            if why:
                reasons[why] += 1
                if a in curated or sym in TIER1:
                    dropped_famous_alias.append(f"{sym}:{a} ({why})")
            elif n not in final:
                final[n] = a
        answers.append({"canonical": sym, "aliases": list(final.values())})

    # Local (French/German) names: drop spellings the English forms already cover; never let one collide.
    taken: dict[str, str] = {}
    for a in answers:
        for f in [a["canonical"], *a["aliases"]]:
            taken[normalize(f)] = a["canonical"]
    for w in WRONG:
        for f in wrong_all_forms(w):
            n = normalize(f)
            assert taken.get(n, f"wrong:{w['text']}") == f"wrong:{w['text']}", f"wrong answer {w['text']}: '{f}' is an answer"
            taken[n] = f"wrong:{w['text']}"
    local_dropped: list[str] = []
    for a in answers:
        sym = a["canonical"]
        names: dict[str, list[str]] = {}
        english = {normalize(x) for x in [sym, *a["aliases"]]}
        for lang in ("fr", "de"):
            keep: list[str] = []
            for f in LOCAL_NAMES.get(sym, {}).get(lang, []):
                n = normalize(f)
                if n in english:
                    local_dropped.append(f"{sym}:{f} (same as an English form)")
                elif taken.get(n, sym) != sym:
                    local_dropped.append(f"{sym}:{f} (collides with {taken[n]})")
                elif n not in {normalize(x) for x in keep}:
                    taken[n] = sym
                    keep.append(f)
            if keep:
                names[lang] = [sym, *keep]
        if names:
            a["names"] = names

    # Tiers: curated lists, then the family cap and the fame cap (see the module docstring).
    family: dict[str, list[str]] = defaultdict(list)
    for a in answers:
        family[symbol_stem(a["canonical"])].append(a["canonical"])
    # Letter-suffixed families (SDHA-SDHD, PIGA-PIGY, SGCA-SGCE...): symbols of 4+ capital letters with no digit
    # stem, grouped by dropping the last letter.
    letter: dict[str, list[str]] = defaultdict(list)
    for a in answers:
        s = a["canonical"]
        if symbol_stem(s) == s and re.fullmatch(r"[A-Z]{4,}", s):
            letter[s[:-1]].append(s)
    capped_family: dict[str, str] = {}
    for stem, members in [*family.items(), *letter.items()]:
        if len(members) >= FAMILY_MIN:
            for g in members:
                capped_family.setdefault(g, stem)
    fame_capped: list[str] = []
    family_capped: list[str] = []
    for a in answers:
        s = a["canonical"]
        t = 1 if s in TIER1 else 2 if s in TIER2 else 3
        if s in capped_family and s not in FLAGSHIPS and t > 1:
            t = 1
            family_capped.append(s)
        if s in FAMOUS_OTHER and t > 2:
            t = 2
            fame_capped.append(s)
        a["tier"] = t
    families = {stem: sorted(m) for stem, m in [*family.items(), *letter.items()] if len(m) >= FAMILY_MIN}
    unused = sorted((TIER1 | TIER2 | set(EXTRA_ALIASES) | set(LOCAL_NAMES)) - accepted)
    if unused:
        print(f"warning: curated symbols not in the accepted set: {' '.join(unused)}", file=sys.stderr)
    # The reveal shows the first 10 names of each tier: tier 1 in the curated order (most famous first, then family
    # members by evidence), tiers 2 and 3 by the number of supporting disease associations (a rough notability
    # proxy), then alphabetically.
    t1_order = {g: i for i, g in enumerate(TIER1_ORDER)}
    answers.sort(key=lambda a: (a["tier"], t1_order.get(a["canonical"], len(TIER1_ORDER)),
                                -len(set(evidence[a["canonical"]])), a["canonical"].upper()))

    for w in WRONG:
        for g in w.get("must_not", []):
            assert g not in accepted, f"wrong answer {w['text']}: {g} is accepted"

    # Famous genes missing from the sources (before manual additions), with their Orphanet association types.
    def orpha_types(sym: str) -> str:
        types = set()
        for x in orpha:
            h = resolve(x["hgnc_id"], x["symbol"])
            if h and h["Approved symbol"] == sym:
                types.add(f"Orphanet: {x['type']} ({x['status']})")
        return "; ".join(sorted(types)) or "not in Orphanet"
    famous_missing = [(s, ("added by hand; " if s in manual_used else "") + orpha_types(s))
                      for s in FAMOUS_CHECK if s not in accepted or s in manual_used]

    # The game forgives one typo in digit-free inputs of 8+ characters when exactly one answer is that close, so an
    # unlisted gene name could be credited as an accepted one. Listing those names as wrong answers blocks that.
    # (Inputs with a digit are never corrected, so PAFAH1B2 vs PAFAH1B1 needs no entry.)
    forms: dict[str, set[int]] = defaultdict(set)
    for i, a in enumerate(answers):
        for f in answer_all_forms(a):
            forms[normalize(f)].add(i)
    by_len: dict[int, list[str]] = defaultdict(list)
    for f in forms:
        by_len[len(f)].append(f)
    near_unlisted: list[tuple[str, str, str]] = []  # (typed form, its HGNC symbol, accepted gene it is close to)
    seen_near = set(wrong_forms)
    for r in sorted(coding_other, key=lambda r: r["Approved symbol"]):
        for f in [r["Approved symbol"], *r["prev"], *r["alias"]]:
            n = normalize(f)
            if not fuzzy_ok(n) or n in forms or n in seen_near or NOISE_ALIAS.search(f):
                continue
            close = {i for L in (len(n) - 1, len(n), len(n) + 1) for g in by_len[L] if within_one(n, g) for i in forms[g]}
            if len(close) == 1:
                near_unlisted.append((f, r["Approved symbol"], answers[close.pop()]["canonical"]))
                seen_near.add(n)
    tiers = Counter(a["tier"] for a in answers)
    n_alias = sum(len(a["aliases"]) for a in answers)
    stats = {
        "orpha_assoc": len(orpha), "orpha_kept_assoc": len(orpha_kept), "orpha_genes": len(orpha_genes & accepted),
        "clingen_kept": len(clingen_kept), "clingen_only": [s for s in clingen_only if s in accepted],
        "manual": manual_used, "dropped": dropped, "n": len(answers), "tiers": tiers, "n_alias": n_alias,
        "reasons": reasons, "famous_missing": famous_missing, "famous_n": len(FAMOUS_CHECK),
        "near_unlisted": near_unlisted, "near_wrong": near_wrong, "families": families,
        "family_capped": family_capped, "fame_capped": fame_capped,
        "n_local": sum(len(v) - 1 for a in answers for v in a.get("names", {}).values()),
    }

    text = render(answers, stats, orpha_meta, orpha_info, clingen_meta, clingen_created, hgnc_meta)
    OUT.write_text(text, encoding="utf-8")
    check(OUT)

    # Report.
    print(f"Orphadata {orpha_info['date']} ({orpha_info['licence']}): {orpha_info['disorders']} disorders, "
          f"{len(orpha)} associations, {len(orpha_kept)} kept (germline disease-causing, assessed)")
    print(f"ClinGen (file created {clingen_created}): {len(clingen)} curations, {len(clingen_kept)} Definitive/Strong")
    print(f"accepted genes: {len(answers)} (Orphanet {stats['orpha_genes']}, ClinGen only {len(stats['clingen_only'])}, "
          f"manual {len(manual_used)})")
    print("  ClinGen-only: " + " ".join(stats["clingen_only"]))
    print("  manual: " + " ".join(manual_used))
    print("dropped: " + "; ".join(f"{s} ({why})" for s, why in sorted(dropped.items())))
    print(f"aliases: {n_alias}  tiers: " + ", ".join(f"{t}={tiers[t]}" for t in (1, 2, 3)))
    print("aliases dropped: " + ", ".join(f"{k} {v}" for k, v in sorted(reasons.items())))
    print("dropped curated/tier-1 aliases: " + "; ".join(dropped_famous_alias))
    print("disease-name aliases dropped: " + " ".join(disease_dropped))
    print("family-stem aliases dropped: " + " ".join(stem_dropped))
    print("local names dropped: " + "; ".join(local_dropped))
    print(f"local names kept: {stats['n_local']}")
    print(f"families capped ({len(families)}, {len(family_capped)} genes moved to tier 1): "
          + "; ".join(f"{k}({len(v)})" for k, v in sorted(families.items(), key=lambda kv: -len(kv[1]))[:40]))
    print("fame cap to tier 2: " + " ".join(sorted(fame_capped)))
    print("unlisted digit-free names one typo from an answer (added as wrong): "
          + "; ".join(f"{f} ({g}) ~ {near}" for f, g, near in near_unlisted))
    for k in (3, 2):
        top = [a["canonical"] for a in answers if a["tier"] == k]
        print(f"tier {k}: {len(top)}; par needs {TIME_LIMIT_S / SECONDS_PER_ANSWER / {1: 1, 2: 1.5, 3: 2}[k]:.1f} of them")
    print(f"famous genes checked: {len(FAMOUS_CHECK)}, missing: " + ("; ".join(f"{s} [{why}]" for s, why in famous_missing) or "none"))
    for label, path, meta in (("Orphadata", ORPHA_FILE, orpha_meta), ("ClinGen", CLINGEN_FILE, clingen_meta),
                              ("HGNC", HGNC_FILE, hgnc_meta)):
        print(f"download {label}: {path.relative_to(ROOT)} {meta['bytes']:,} bytes, fetched {meta['fetched']}")
    print(f"wrote {OUT.relative_to(ROOT)}: {OUT.stat().st_size:,} bytes")


# --- output --------------------------------------------------------------------------------------


def q(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def block(text: str, indent: int = 4) -> str:
    return "\n".join(textwrap.wrap(text, width=100, initial_indent=" " * indent, subsequent_indent=" " * indent,
                                   break_long_words=False, break_on_hyphens=False))


def group_by_reason(dropped: dict[str, str]) -> dict[str, list[str]]:
    out: dict[str, list[str]] = defaultdict(list)
    for g, why in sorted(dropped.items()):
        out[why].append(g)
    return out


def num(n: int, lang: str) -> str:
    """Thousands separator per language (translation guide: EN 4,307, FR 4 307, DE 4.307)."""
    return {"en": f"{n:,}", "fr": f"{n:,}".replace(",", NBSP), "de": f"{n:,}".replace(",", ".")}[lang]


def and_list(items: list[str], lang: str) -> str:
    word = {"en": "and", "fr": "et", "de": "und"}[lang]
    return f"{', '.join(items[:-1])} {word} {items[-1]}" if len(items) > 1 else "".join(items)


PROMPT = {
    "en": "Name as many genes as you can whose mutations cause an inherited single-gene (monogenic) disease.",
    "fr": "Cite le plus possible de gènes dont les mutations causent une maladie héréditaire monogénique (due à un seul "
          "gène).",
    "de": "Nenne so viele Gene wie möglich, deren Mutationen eine monogene Erbkrankheit verursachen.",
}
PROMPT_NOTE = {"en": "(source: Orphanet, ClinGen)", "fr": f"(sources{NBSP}: Orphanet, ClinGen)",
               "de": "(Quellen: Orphanet, ClinGen)"}


def reveal_text(n: int, manual: list[str]) -> dict[str, str]:
    return {
        "en": f"This round accepts {num(n, 'en')} genes. Most come from Orphanet, which lists them with disease-causing "
              f"germline mutations. ClinGen adds genes with Definitive or Strong evidence for a monogenic disease. "
              f"{and_list(manual, 'en')} were added by hand: they are textbook disease genes that neither source lists as "
              f"causal. Of the Mendelian disease genes reported in 2017, 87% were found by sequencing, mostly of exomes.",
        "fr": f"Cette observation accepte {num(n, 'fr')} gènes. La plupart viennent d'Orphanet, qui leur associe des "
              f"mutations germinales causales. ClinGen ajoute les gènes dont le lien avec une maladie monogénique est jugé "
              f"«{NBSP}Definitive{NBSP}» ou «{NBSP}Strong{NBSP}». {and_list(manual, 'fr')} ont été ajoutés à la main{NBSP}: ce sont "
              f"des gènes classiques, qu'aucune des deux sources ne classe comme causaux. Parmi les gènes de maladies "
              f"mendéliennes publiés en 2017, 87{NBSP}% ont été trouvés par séquençage, surtout d'exomes.",
        "de": f"Diese Beobachtung akzeptiert {num(n, 'de')} Gene. Die meisten stammen aus Orphanet, das sie mit "
              f"krankheitsverursachenden Keimbahnmutationen führt. ClinGen ergänzt Gene, deren Zusammenhang mit einer "
              f"monogenen Krankheit als „Definitive“ oder „Strong“ eingestuft ist. {and_list(manual, 'de')} wurden von Hand "
              f"ergänzt: Es sind Lehrbuchgene, die keine der beiden Quellen als ursächlich führt. Von den 2017 beschriebenen "
              f"Genen mendelscher Krankheiten wurden 87{NBSP}% durch Sequenzierung gefunden, meist von Exomen.",
    }


def text_map(t: dict[str, str]) -> str:
    return "{ " + ", ".join(f"{k}: {q(t[k])}" for k in ("en", "fr", "de")) + " }"


def names_map(names: dict[str, list[str]]) -> str:
    return "{ " + ", ".join(f"{k}: [{', '.join(q(x) for x in v)}]" for k, v in names.items()) + " }"


def render(answers, s, orpha_meta, orpha_info, clingen_meta, clingen_created, hgnc_meta) -> str:
    n = len(answers)
    tiers = s["tiers"]
    manual = s["manual"]
    reveal = reveal_text(n, manual)
    famous = "; ".join(f"{g} ({why})" for g, why in s["famous_missing"]) or "none"
    fam = sorted(s["families"].items(), key=lambda kv: -len(kv[1]))
    par = TIME_LIMIT_S / SECONDS_PER_ANSWER
    notes = (
        "Generated by tools/monogenic_genes_round.py; edit that script, not this file. "
        f"RULE (stated in the reveal): a gene is accepted if (1) Orphadata en_product6.xml (Orphanet data of "
        f"{orpha_info['date'][:10]}, CC BY 4.0) has an Assessed association of type 'Disease-causing germline "
        f"mutation(s) in', 'Disease-causing germline mutation(s) (loss of function) in' or 'Disease-causing "
        f"germline mutation(s) (gain of function) in' ({s['orpha_kept_assoc']} of {s['orpha_assoc']} "
        f"associations; {s['orpha_genes']} genes); or (2) ClinGen gene-disease validity (file created "
        f"{clingen_created}, CC0) classifies it Definitive or Strong ({len(s['clingen_only'])} genes not in the "
        f"Orphanet set, e.g. MYL3, BARD1, POT1, TMEM127, DDX41, ALK, EGFR); or (3) a manual addition with a "
        f"MedlinePlus Genetics source: "
        + "; ".join(f"{g} ({MANUAL_ADD[g][0]})" for g in manual)
        + ". NOT kept: Orphanet 'Major susceptibility factor in', 'Modifying germline mutation in', 'Role in the "
        "phenotype of' (genes in contiguous-gene syndromes such as Williams or Prader-Willi), 'Candidate gene "
        "tested in', 'Biomarker tested in', 'Part of a fusion gene in' and 'Disease-causing somatic mutation(s) "
        "in'; Orphanet associations 'Not yet assessed'; ClinGen Moderate, Limited, Disputed and Refuted. "
        "Dropped after the rule: "
        + "; ".join(
            f"{len(gs)} {why} ({', '.join(gs[:8])}{'...' if len(gs) > 8 else ''})"
            for why, gs in sorted(group_by_reason(s["dropped"]).items())
        )
        + ". PROMPT: 'inherited single-gene (monogenic)' rather than 'Mendelian', because mitochondrially encoded "
        "genes (MT-TL1, MT-ND4...) are accepted: monogenic and inherited, but maternally rather than in a "
        "Mendelian way. Non-coding RNA genes (RMRP, TERC, RNU4ATAC, MIR96...) are accepted. "
        f"CANONICAL = current HGNC symbol (HGNC fetched {hgnc_meta['fetched']}, mapped by HGNC ID). "
        f"ALIASES ({s['n_alias']:,}): HGNC previous symbols, HGNC alias symbols that are not disease names or "
        "disease-locus codes (CADASIL, LHON, SMA1, CMT2A2, HUS, CMT1, LGMD2... are dropped, as in "
        "mito-genome-genes; previous symbols such as PARK2 or SCA1 are kept because they were official gene "
        "symbols), plus curated protein names for famous genes (dystrophin, huntingtin, factor VIII, tau, "
        "factor V Leiden, HbS, pRb...). Also removed: clone IDs, anything under 3 characters, the generic PI3K, "
        "anything that is the official symbol of another HGNC gene, shared by two accepted genes, a synonym of a "
        "protein-coding gene outside the list, a family stem (an HGNC synonym such that another accepted gene's "
        "symbol or synonym is the same spelling plus a member suffix, i.e. a number or a letter with an optional "
        "digit, but not a number after a number and not R or L, which name a receptor or ligand: GLUT, AKT, RAC, "
        "ACTA, FLN, IL2R, HNF1, SUR, MYH...; plus CDKN2, INK4, TGFbeta and TNF-R by hand; curated protein names "
        "are exempt, so factor VII and factor VIII both stay, and so are GBA, ND4, ATP6, ATP8, COI and ACTH, "
        "the usual names of one gene), or (digit-free, "
        "8+ characters) one typo from another gene's symbol or synonym. Curated names kept despite a one-typo "
        "neighbour: E-cadherin (CDH1), with P-, N-, M- and OB-cadherin credited to CDH3, CDH2, CDH15 and CDH11, "
        "and VE-, R-, T/H- and K-cadherin listed as wrong answers. Counts: "
        + ", ".join(f"{k} {v}" for k, v in sorted(s["reasons"].items()))
        + f". LOCAL NAMES: {s['n_local']} French/German spellings of protein names (dystrophine, facteur VIII, "
        "Faktor VIII...), listed after the HGNC symbol so the symbol stays the displayed name; gene symbols need "
        "none. WRONG: friendly hints for common non-answers (BRCA, TSC, PKD/polycystin, NF, alpha-globin, "
        "presenilin, fibrillin, type I collagen, factor XIII, SMN2, HLA-B27, HLA-DQ2/DQ8, CCR5, BCR-ABL1, MYC, "
        f"IDH1, SNRPN, trisomy 21, APOE4), {len(s['near_wrong'])} unlisted cadherins, and "
        f"{len(s['near_unlisted'])} digit-free unlisted gene names one typo from an accepted answer, which the "
        "game's typo tolerance would otherwise credit. The game no longer forgives typos in inputs that contain "
        "a digit (src/game/match.ts), so the 97 earlier entries for numbered neighbours (PAFAH1B2 vs PAFAH1B1...) "
        "are gone; the script mirrors that rule. "
        f"TIERS ({tiers[1]} / {tiers[2]} / {tiers[3]}), by how readily a spatial omics researcher recalls the "
        "gene as a disease gene, not by evidence or publication counts. Tier 1 = textbook genes most researchers "
        "would name (CFTR, HBB, DMD, HTT, BRCA1/2, TP53, FMR1, F8, PAH, SMN1, FBN1...; DMPK, RET, VHL, HFE, ATP7B, "
        "SERPINA1, GBA1, F9, LMNA, COL1A1, FGFR3, HBA1 and HBA2 moved to tier 2 after the fact-check). Tier 2 = a "
        "curated list of genes known to many biomedical researchers (cancer predisposition, neurodegeneration, "
        "muscular dystrophies, cardiomyopathies and channelopathies, inborn errors of metabolism, primary "
        "immunodeficiencies, collagen and RASopathy genes, MODY, famous mitochondrial genes); specialist genes "
        "(FAH, HGD, PYGM, HMBS, GALT, ACADM, CBS, NPHS1, CTNS, ELANE, TNFRSF1A, SERPING1, CD40LG, CLCN1, CACNA1S, "
        "CNBP, PKP2, MT-TK, TOR1A, SDHD, KMT2D, CEP290, FOXG1) moved to tier 3. Tier 3 = everything else, then two "
        "caps so that listing a family or a marker panel cannot beat recall. (a) FAMILY CAP: a symbol's stem is "
        "the symbol without its trailing number (and letter-number suffix: COL4A1 -> COL, KRT6A -> KRT, SCN1A -> "
        "SCN); FANC* and the 37 mitochondrially encoded genes (MT-ND1, MT-TL1...) form one family each; digit-free symbols of 4+ "
        "letters also group by dropping the last letter (SDHA-SDHD, PIGA-PIGY, SGCA-SGCE). Every family with "
        f"{FAMILY_MIN}+ accepted genes ({len(fam)} families, e.g. "
        + ", ".join(f"{k} {len(v)}" for k, v in fam[:12])
        + f") is capped at tier 1, except curated tier-1/tier-2 flagships (FANCA, COL1A1/COL1A2/COL2A1/COL3A1/"
        f"COL4A5/COL7A1, SCN1A/SCN4A/SCN5A, MT-TL1, MT-ND4, KCNQ1, KCNJ11, ATXN1-3...): {len(s['family_capped'])} "
        "genes moved down, including the specialist genes above that sit in a family (CACNA1S, CLCN1, CEP290, "
        "KMT2D, MT-TK, TNFRSF1A). Some stems join unrelated genes (C2 and C9 complement genes with C1R; RELN "
        "with RELA): harmless, they only lower tiers. (b) FAME CAP at tier 2: genes famous for other reasons, so "
        "typing them is not a rare insight: cell-type and panel markers (PTPRC, CD3E, CD19, CD79A, VIM, DES, "
        "ACTA2, KRT5, SOX10, GATA3, SFTPC, ALB, LYZ...), somatic cancer genes (NPM1, TET2, DNMT3A, ASXL1, EZH2, "
        "IDH2, CTNNB1, NRAS, MET, ALK, ERBB2, ABL1, AKT1, MTOR, NOTCH1, ESR1, MYCN, KRAS, BRAF, EGFR, PIK3CA...) "
        "and common-disease risk genes (TCF7L2, NOD2, FTO, PNPLA3, PTPN22...); curated list (FAMOUS_OTHER in the "
        f"script), applied to {len(s['fame_capped'])} genes that were tier 3 (family members already at tier 1 "
        "stay there). Within each tier the file is ordered by the number of supporting disease associations, so "
        "the reveal shows the more notable genes first. "
        f"SCORING: {TIME_LIMIT_S} s, seconds_per_answer {SECONDS_PER_ANSWER} (par {par:g} tier-1 equivalents, "
        f"i.e. {par:g} tier-1, {par / 1.5:.1f} tier-2 or {par / 2:.1f} tier-3 genes). PLEASE CONFIRM: "
        "docs/decisions.md suggests about 5 s per answer; 4 s is kept here because symbols are short, and at 5 s "
        "nine textbook tier-1 genes alone would give the full score. A strong expert reaches par with e.g. 8 "
        "tier-1 and 3 tier-2 genes. "
        f"SANITY CHECK: {s['famous_n']} textbook genes checked (see FAMOUS_CHECK in the script); missing from "
        f"Orphanet and ClinGen: {famous}. Orphanet is a rare-disease resource, so genes of common monogenic "
        "conditions can be absent (FLG, ichthyosis vulgaris). FLAGS: (a) some genes count through rare "
        "monogenic disorders while being famous as risk genes (APOE: lipoprotein glomerulopathy, a rare kidney "
        "disease; Orphanet lists APOE only as a susceptibility factor for dysbetalipoproteinemia, so the APOE4 hint "
        "names the kidney disease rather than 'rare lipid disorders'; TCF7L2: a neurodevelopmental disorder; TREM2: Nasu-Hakola disease; NOD2: Blau "
        "syndrome), so a player thinking of risk alleles still scores; that follows the sources, and the fame cap "
        "keeps them at tier 2 at most. (b) MT-TP (tRNA-Pro) cannot be accepted because the game ignores hyphens "
        "and it would be typed exactly like MTTP (abetalipoproteinemia). (c) The list is long (about "
        f"{n // 100 * 100:,} genes), so the round file is large. "
        "FACT-CHECK 2026-12-07 (content-reviewer, applied): tier exploit fixed with the family and fame caps; tier "
        "1 narrowed and specialist tier-2 genes moved to tier 3; wrong-gene aliases removed (TOR1A 'DQ2', CFH "
        "'HUS', MPZ 'CMT1', CAPN3 'LGMD2', family stems); prompt says 'inherited single-gene (monogenic)'; the "
        "97 digit-typo hints dropped (the matcher no longer corrects inputs with digits); E-cadherin allowed with "
        "its neighbours blocked; aliases added (hexosaminidase A, factor V Leiden, HbS, sickle haemoglobin, pRb); "
        "hints added (APOE4, presenilin, polycystin, fibrillin, type I collagen, HLA-DQ2/DQ8); SNRPN hint "
        "mentions maternal uniparental disomy; Orphadata licence link added; reveal wording fixed. French and "
        "German texts drafted by Claude (translations: draft)."
    )
    orpha_label = (
        f"Orphadata: Rare diseases with their associated genes (en_product6.xml, Orphanet data version "
        f"{orpha_info['date'][:10]}). Licence: CC BY 4.0, https://creativecommons.org/licenses/by/4.0/. Kept: "
        f"Assessed germline disease-causing associations. Orphadata Science: Free access data from Orphanet. "
        f"© INSERM 1999. Fetched {orpha_meta['fetched']}; filtered (changes made)"
    )
    clingen_label = (
        f"ClinGen gene-disease validity curations, Definitive or Strong (CC0; file created {clingen_created}, "
        f"accessed {clingen_meta['fetched']})"
    )
    hgnc_label = f"HGNC: approved symbols, previous and alias symbols (CC0), fetched {hgnc_meta['fetched']}"
    lines = [
        "# Generated by tools/monogenic_genes_round.py (do not edit by hand; rerun the script instead).",
        f"# Orphadata en_product6.xml: {orpha_meta['url']} (fetched {orpha_meta['fetched']}, sha256 {orpha_meta['sha256'][:16]}...)",
        f"# ClinGen gene validity: {clingen_meta['url']} (fetched {clingen_meta['fetched']}, sha256 {clingen_meta['sha256'][:16]}...)",
        f"# HGNC symbols and synonyms: genenames.org custom download (fetched {hgnc_meta['fetched']}, sha256 {hgnc_meta['sha256'][:16]}...)",
        "# Needs review by a group member before it ships.",
        "id: monogenic-disease-genes",
        "mode: expert",
        "type: name",
        "status: draft",
        "topics: [genes, disease, genetics]",
        "prompt:",
        *(f"  {k}: {q(v)}" for k, v in PROMPT.items()),
        "prompt_note:",
        *(f"  {k}: {q(v)}" for k, v in PROMPT_NOTE.items()),
        f"time_limit_s: {TIME_LIMIT_S}",
        "multi: true",
        f"seconds_per_answer: {SECONDS_PER_ANSWER}",
        "answers:",
    ]
    for a in answers:
        extra = f", names: {names_map(a['names'])}" if a.get("names") else ""
        lines.append(f"  - {{ canonical: {q(a['canonical'])}, aliases: [{', '.join(q(x) for x in a['aliases'])}], "
                     f"tier: {a['tier']}{extra} }}")
    lines.append("wrong:")
    for w in WRONG:
        lines.append(f"  - text: {q(w['text'])}")
        lines.append(f"    aliases: [{', '.join(q(x) for x in w.get('aliases', []))}]")
        lines.append("    note:")
        lines += [f"      {k}: {q(w['note'][k])}" for k in ("en", "fr", "de")]
        if w.get("names"):
            lines.append(f"    names: {names_map(w['names'])}")
    lines.append("  # Unlisted cadherins one typo from an accepted cadherin name (blocks the game's typo tolerance).")
    for text, al, sym in s["near_wrong"]:
        lines.append(f"  - {{ text: {q(text)}, aliases: [{', '.join(q(x) for x in al)}], "
                     f"note: {text_map(not_listed_note(f'{text} ({sym})'))} }}")
    lines.append("  # Unlisted digit-free gene names one typo from an accepted answer (blocks the game's typo tolerance).")
    for form, sym, near in s["near_unlisted"]:
        label = form if form == sym else f"{form} ({sym})"
        lines.append(f"  - {{ text: {q(form)}, aliases: [], note: {text_map(not_listed_note(label, near))} }}")
    lines += ["reveal:", *(f"  {k}: {q(v)}" for k, v in reveal.items())]
    lines += [
        "sources:",
        "  - kind: database",
        f"    label: {q(orpha_label)}",
        f"    url: {q(ORPHA_PAGE)}",
        "  - kind: database",
        f"    label: {q(clingen_label)}",
        f"    url: {q(CLINGEN_PAGE)}",
        "  - kind: database",
        f"    label: {q(hgnc_label)}",
        f"    url: {q('https://www.genenames.org/')}",
    ]
    for g in s["manual"]:
        lines += ["  - kind: database", f"    label: {q(MANUAL_ADD[g][1])}", f"    url: {q(MANUAL_ADD[g][2])}"]
    lines += [
        "  - kind: literature",
        f"    label: {q('Strande et al. (2017) Evaluating the clinical validity of gene-disease associations: an evidence-based framework developed by the Clinical Genome Resource. Am J Hum Genet 100:895-906')}",
        f"    url: {q('https://doi.org/10.1016/j.ajhg.2017.04.015')}",
        "  - kind: literature",
        f"    label: {q('Bamshad et al. (2019) Mendelian gene discovery: fast and furious with no end in sight. Am J Hum Genet 105:448-455')}",
        f"    url: {q('https://doi.org/10.1016/j.ajhg.2019.07.011')}",
        "review:",
        f"  drafted_by: {q('Claude (draft)')}",
        "  reviewed_by: []",
        "  notes: >-",
        block(notes),
        "translations:",
        "  fr: { status: draft, translated_by: Claude }",
        "  de: { status: draft, translated_by: Claude }",
        "",
    ]
    return "\n".join(lines)


def check(path: Path) -> None:
    """Parse the output back and re-run the content tests' ambiguity checks (local names included)."""
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    assert data["type"] == "name" and data["multi"] is True and data["mode"] == "expert"
    seen: dict[str, str] = {}
    entries = [(a["canonical"], answer_all_forms({"aliases": [], **a})) for a in data["answers"]]
    entries += [(f"wrong:{w['text']}", wrong_all_forms(w)) for w in data["wrong"]]
    for who, forms in entries:
        for f in forms:
            n = normalize(f)
            assert seen.get(n, who) == who, f"'{f}' is ambiguous between {seen[n]} and {who}"
            seen[n] = who
    for key in ("prompt", "prompt_note", "reveal"):
        assert set(data[key]) == {"en", "fr", "de"}, key
    for w in data["wrong"]:
        assert set(w["note"]) == {"en", "fr", "de"}, w["text"]


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--refresh", action="store_true", help="download the raw files again")
    build(ap.parse_args().refresh)
