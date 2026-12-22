# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy", "scipy", "scikit-image", "pillow"]
# ///
"""Cell maps for four rounds, drawn from real single-cell positions (CODEX, colorectal cancer).

Rounds: shuffled-maps, t-cells-inside, spots-from-cells, misleading-window.
Data: Schuerch et al. (2020) Cell 182:1341, Mendeley Data doi:10.17632/mpjzbtfgfr.1, CC BY 4.0.
Input: data/raw/crc-codex/cells.csv (gitignored), the columns File Name, X:X, Y:Y, groups, patients and ClusterName of
CRC_clusters_neighborhoods_markers.csv. Run `uv run tools/crc_maps.py --fetch` once to stream those columns (the full
file is 223 MB and is not kept).
Run from the repository root; it rewrites content/images/<round>/ and prints
the numbers quoted in the rounds, plus the target polygon of misleading-window.
"""
import csv, collections, io, json, os, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure

CELLS = "data/raw/crc-codex/cells.csv"
FILE = "https://data.mendeley.com/public-files/datasets/mpjzbtfgfr/files/c24351b3-76d7-444f-9edf-0246356b0c78/file_downloaded"
KEEP = ["File Name", "groups", "patients", "X:X", "Y:Y", "ClusterName"]


def fetch():
    r = urllib.request.urlopen(FILE, timeout=120)
    rows = csv.DictReader(io.TextIOWrapper(r, encoding="utf-8", errors="replace", newline=""))
    os.makedirs(os.path.dirname(CELLS), exist_ok=True)
    with open(CELLS, "w", newline="") as f:
        w = csv.DictWriter(f, KEEP, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


if "--fetch" in sys.argv:
    fetch()

UM = 0.377  # µm per pixel (Schürch et al. 2020, 20x CODEX)
def cls(n):
    if n == "tumor cells": return "tumour"
    if "T cells" in n or n == "Tregs": return "T"
    if n == "B cells": return "B"
    if "macrophages" in n or "monocytes" in n or "DCs" in n: return "mac"
    if n in ("dirt", "undefined", "tumor cells / immune cells", "immune cells", "immune cells / vasculature"): return None
    return "other"
def load():
    f = collections.defaultdict(list)
    for r in csv.DictReader(open(CELLS)):
        c = cls(r["ClusterName"])
        if c: f[r["File Name"]].append((float(r["X:X"])*UM, float(r["Y:Y"])*UM, c, r["groups"], r["patients"]))
    return {k: (np.array([[a[0], a[1]] for a in v]), np.array([a[2] for a in v]), v[0][3], v[0][4]) for k, v in f.items()}

from PIL import Image, ImageDraw
BG = (29, 24, 56)
COL = {"tumour": (255, 111, 158), "T": (255, 215, 94), "B": (96, 180, 255), "mac": (95, 212, 150), "other": (122, 113, 168)}
def crop(xy, t, size=540, cx=None, cy=None):
    mn, mx = xy.min(0), xy.max(0); c = np.array([cx if cx is not None else (mn[0]+mx[0])/2, cy if cy is not None else (mn[1]+mx[1])/2]); o = c - size/2
    k = ((xy >= o) & (xy < o + size)).all(1); return xy[k] - o, t[k]
def draw(xy, t, size=540, px=400, r_um=4.2, col=COL, order=("other", "mac", "B", "tumour", "T"), ss=4):
    im = Image.new("RGB", (px*ss, px*ss), BG); d = ImageDraw.Draw(im); f = px*ss/size; r = r_um*f
    for c in order:
        for x, y in xy[t == c]*f: d.ellipse([x-r, y-r, x+r, y+r], fill=col[c])
    return im.resize((px, px), Image.LANCZOS)
def sheet(ims, cols, path, w=250):
    rows = -(-len(ims)//cols); s = Image.new("RGB", (cols*(w+6), rows*(w+20)), "white"); d = ImageDraw.Draw(s)
    for i, (n, im) in enumerate(ims):
        x, y = (i % cols)*(w+6), (i//cols)*(w+20); s.paste(im.resize((w, w), Image.LANCZOS), (x, y)); d.text((x+2, y+w+3), n, fill=(0, 0, 0))
    s.save(path, quality=88)

def viridis(v):
    stops = [(68,1,84),(59,82,139),(33,145,140),(94,201,98),(253,231,37)]; v = min(max(v,0),1)*4; i = min(int(v),3); f = v-i
    return tuple(int(a+(b-a)*f) for a, b in zip(stops[i], stops[i+1]))
def spots(size, pitch=100, off=(0, 0)):
    out = []; row = 0; y = off[1]
    while y < size+30:
        x = off[0] + (pitch/2 if row % 2 else 0)
        while x < size+30: out.append((x, y)); x += pitch
        y += pitch*.866; row += 1
    return np.array(out)
def spotmap(xy, t, S, size, px=600, ss=2, r=27.5):
    im = Image.new("RGB", (px*ss, px*ss), BG); d = ImageDraw.Draw(im); f = px*ss/size; vals = []
    for x, y in S:
        k = ((xy-[x, y])**2).sum(1) < r*r; v = (t[k] == "tumour").mean() if k.sum() >= 2 else None; vals.append(v)
        d.ellipse([(x-r)*f, (y-r)*f, (x+r)*f, (y+r)*f], fill=viridis(v) if v is not None else (60, 52, 100))
    return im.resize((px, px), Image.LANCZOS), vals

D = load()
OUT = "content/images/"
two = {**COL, "mac": COL["other"], "B": COL["other"]}; tum = {**two, "T": COL["other"]}
def save(im, d, n, q=80): os.makedirs(OUT+d, exist_ok=True); im.convert("RGB").save(f"{OUT}{d}/{n}.webp", quality=q - 10, method=6)
rng = np.random.default_rng(20261222); shown = []; info = {}
def add(d, n, im): save(im, d, n); shown.append((f"{d[:9]}/{n}", im))
def share(t): return {c: round(100*float((t == c).mean())) for c in COL}
# A: real maps next to maps whose colours were shuffled over the same dots
for n, k in (("real-a", "reg036_B"), ("real-b", "reg030_B"), ("real-c", "reg018_B"), ("real-d", "reg024_A")): xy, t = crop(*D[k][:2], size=500); add("shuffled-maps", n, draw(xy, t, size=500)); info[n] = (k, len(t), share(t))
for n, k in (("shuffled-a", "reg007_A"), ("shuffled-b", "reg008_B"), ("shuffled-c", "reg041_A"), ("shuffled-d", "reg032_A")): xy, t = crop(*D[k][:2], size=500); add("shuffled-maps", n, draw(xy, rng.permutation(t), size=500)); info[n] = (k, len(t), share(t))
# D: T cells among the tumour cells, or kept out
for n, k in (("in-a", "reg045_A"), ("in-b", "reg031_A"), ("in-c", "reg003_B"), ("out-a", "reg043_A"), ("out-b", "reg052_B"), ("out-c", "reg029_A")):
    xy, t = crop(*D[k][:2], size=500); add("t-cells-inside", n, draw(xy, t, size=500, col=two, order=("other", "mac", "B", "tumour", "T"), r_um=4.4))
    X, T = D[k][:2]; _, nn = cKDTree(X).query(X, 11); info[n] = (k, len(t), share(t), "share of tumour cells among T cells' 10 neighbours / overall", round(float((T[nn[:, 1:]][T == "T"] == "tumour").mean()/(T == "tumour").mean()), 2))
# B: one spot map, several single-cell maps
size = 420; xy, t = crop(*D["reg013_B"][:2], size=size); t = np.where(t == "tumour", "tumour", "other"); S = spots(size, off=(35, 40))
sm, v = spotmap(xy, t, S, size); save(sm, "spots-from-cells", "spot-map", 85); shown.append(("spot-map", sm.resize((400, 400))))
inside = (((xy[:, None] - S[None])**2).sum(2) < 27.5**2).any(1)
gap = t.copy(); gap[~inside] = rng.permutation(gap[~inside]); isl = t.copy(); isl[~inside] = "other"; mir = xy*[-1, 1] + [size, 0]; flip = xy*[1, -1] + [0, size]; mix = rng.permutation(t)
def ringed(a, b):
    im = draw(a, b, size=size, col=tum, r_um=4.2).resize((1600, 1600), Image.LANCZOS); d = ImageDraw.Draw(im); f = 1600/size
    for x, y in S: d.ellipse([(x-27.5)*f, (y-27.5)*f, (x+27.5)*f, (y+27.5)*f], outline=(255, 248, 239), width=7)
    return im.resize((400, 400), Image.LANCZOS)
for n, a, b in (("real", xy, t), ("islands", xy, isl), ("gaps-shuffled", xy, gap), ("mirrored", mir, t), ("flipped", flip, t), ("all-shuffled", xy, mix)):
    add("spots-from-cells", n, ringed(a, b)); w = spotmap(a, b, S, size)[1]
    diff = [abs((p or 0)-(q or 0)) for p, q in zip(v, w)]; info["spots " + n] = ("same spot map" if v == w else f"differs in {sum(x > .25 for x in diff)} of {len(v)} spots by more than 25 points", round(100*float((b == 'tumour').mean())))
# C: where a small window overestimates the T-cell share
k = "reg018_B"; xy, t = crop(*D[k][:2], size=540); base = float((t == "T").mean()); im = draw(xy, t, size=540, px=640, col=two, r_um=4.4, ss=3)
d = ImageDraw.Draw(im); w = 640*100/540; d.rectangle([640-w-10, 640-w-10, 640-10, 640-10], outline=(255, 248, 239), width=3); save(im, "misleading-window", "t-cell-map", 82)
g = np.arange(0, 541, 5.); M = np.zeros((len(g), len(g)))
for i, y in enumerate(g):
    for j, x in enumerate(g):
        q = (abs(xy[:, 0]-x) < 50) & (abs(xy[:, 1]-y) < 50); ok = 40 <= x <= 500 and 40 <= y <= 500 and q.sum() >= 20
        M[i, j] = (t[q] == "T").mean()/base if ok else 0
polys = []
for c in measure.find_contours(np.pad(ndi.gaussian_filter(M, .8), 1), 2.0):
    c = measure.approximate_polygon((c-1)*5/540, .008)[:-1, ::-1]
    if len(c) > 3 and abs(sum(c[i-1][0]*c[i][1]-c[i][0]*c[i-1][1] for i in range(len(c))))/2 > .002: polys.append([[round(float(min(1, max(0, a))), 3), round(float(min(1, max(0, b))), 3)] for a, b in c])
info["window"] = (k, len(t), "overall T share", round(base, 3), "best", round(float(M.max()), 1), "area >=2x", round(float((M >= 2).mean()), 3), "polys", len(polys))
side = lambda x0, x1: float(np.mean(M[(g >= 40) & (g <= 500)][:, (g >= x0) & (g <= x1)])); sm = ndi.gaussian_filter(M, .8); info["window shares"] = ("max in target", round(float(sm.max()), 2), "median right third", round(float(np.median(M[(g >= 40) & (g <= 500)][:, (g >= 360) & (g <= 500)])) * base, 3))
print("targets:", json.dumps(polys)); o = im.copy(); d = ImageDraw.Draw(o)
for p in polys: q = [(a*640, b*640) for a, b in p]; d.line(q + [q[0]], fill=(0, 255, 0), width=4)
shown.append(("window+targets", o.resize((400, 400))))
[print(a, b) for a, b in info.items()]
os.makedirs("data/raw/crc-codex", exist_ok=True); sheet(shown, 7, "data/raw/crc-codex/contact-sheet.jpg", w=205)
