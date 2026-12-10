#!/usr/bin/env python3
"""Build the hero's 2027 range assets (public/hero/range/).

  <python with numpy, Pillow> tools/hero_range_assets.py <cutout-dir> [preview.jpg]

Garments: the three licensed Freepik blanks (assets/hero/stock, see LICENCE.txt) cut out with
Magnific's background removal (2026-12-09, clean professional edges) ->
assets/hero/cutout-magnific/hoodie.png, sweater.png, tee.png (pass that folder as <cutout-dir>). Each becomes
one "shade" image: the fabric's light and folds as grey, the garment shape as alpha. The page
paints a colour through that alpha (CSS mask) and multiplies the shade over it, so a swatch
recolours the garment with a fade, and the print sits under the folds like a real print.

Prints: the 2027 artwork PNGs (Zet: KSANA WEBSITE 27/WEBSITE ARTWORK, copied to
assets/hero/art) trimmed to the ink, light version (for light garments) and Dark version
(pale ink, for dark garments) where one exists.

The preview composites every piece in its default colour, the way the page will.
"""
import json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CUT = sys.argv[1]
OUT = os.path.join(ROOT, "public", "hero", "range")
ART = os.path.join(ROOT, "assets", "hero", "art")
os.makedirs(OUT, exist_ok=True)
H = 900  # garment image height (shown at most ~500px tall; 900 covers high-density screens)

# Print area per garment, as fractions of the trimmed garment image: centre x, top y, width.
# maxH caps tall prints (as a fraction of the garment height), so they stay on the chest.
PRINT = {
    "hoodie": {"cx": 0.5, "top": 0.43, "w": 0.3, "maxH": 0.3},
    "sweater": {"cx": 0.5, "top": 0.27, "w": 0.38, "maxH": 0.42},
    "tee": {"cx": 0.5, "top": 0.21, "w": 0.4, "maxH": 0.44},
}



def clean_hem(im):
    """Tidy a cut-out: keep only the garment (drop loose specks), and trim thin slivers along
    the bottom edge (the back hem peeking under the front reads as a dark wedge once recoloured)."""
    from scipy import ndimage

    arr = np.asarray(im).copy()
    a = arr[..., 3]
    solid = a > 24
    lab, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, lab, range(1, n + 1))
        keep = 1 + int(np.argmax(sizes))
        a[(lab != keep) & (lab > 0)] = 0
    ys = np.nonzero(a.max(axis=1) > 24)[0]
    top, bot = ys.min(), ys.max()
    band = int(bot - (bot - top) * 0.1)  # the bottom 10% of the garment
    r = max(3, round(im.height * 0.011))
    yy, xx = np.ogrid[-r : r + 1, -r : r + 1]
    disc = xx * xx + yy * yy <= r * r
    # Open the whole shape (so the band's top edge makes no notch), apply it to the band only.
    opened = ndimage.binary_opening(a > 24, structure=disc)
    lower = a[band:]
    lower[~opened[band:]] = 0
    arr[..., 3] = a
    return Image.fromarray(arr, "RGBA")


meta = {"garments": {}, "art": {}}
for g in ("hoodie", "sweater", "tee"):
    im = clean_hem(Image.open(os.path.join(CUT, f"{g}.png")).convert("RGBA"))
    a = np.asarray(im)[..., 3]
    ys, xs = np.nonzero(a > 16)
    pad = 20
    box = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + pad), min(im.height, ys.max() + pad))
    im = im.crop(box)
    k = H / im.height
    im = im.resize((round(im.width * k), H), Image.LANCZOS)
    arr = np.asarray(im).astype(np.float32)
    lum = (0.2126 * arr[..., 0] + 0.7152 * arr[..., 1] + 0.0722 * arr[..., 2]) / 255
    alpha = arr[..., 3] / 255
    inside = alpha > 0.9
    hi = np.percentile(lum[inside], 96)  # the brightest fabric becomes pure white
    shade = np.clip(lum / hi, 0, 1)
    shade = 0.12 + 0.88 * shade  # keep the deepest folds from going fully black on light colours
    rgb = (np.stack([shade] * 3, axis=-1) * 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([rgb, (alpha * 255).astype(np.uint8)]), "RGBA")
    out.save(os.path.join(OUT, f"{g}-shade.webp"), quality=86, method=6)
    meta["garments"][g] = {"w": out.width, "h": out.height, "print": PRINT[g]}
    print(g, out.size)

# Art: trim each to its ink.
FILES = {
    "hoodie-1": ("K-SANA T-SHIRT ARTWORK 27Hoodie 1@300x.png", "K-SANA T-SHIRT ARTWORK 27Hoodie 1 Dark@300x.png"),
    "sweater-1": ("K-SANA T-SHIRT ARTWORK 27Sweater 1@300x.png", "K-SANA T-SHIRT ARTWORK 27Sweater 1 Dark@300x.png"),
    "tee-1": ("K-SANA T-SHIRT ARTWORK 27Tshirt 1@300x.png", None),
    "tee-2": ("K-SANA T-SHIRT ARTWORK 27Tshirt 2@300x.png", None),
    "tee-3": ("K-SANA T-SHIRT ARTWORK 27Tshirt 3@300x.png", None),
    "tee-4": ("K-SANA T-SHIRT ARTWORK 27Tshirt 4@300x.png", "K-SANA T-SHIRT ARTWORK 27Tshirt 4 Dark@300x.png"),
}
for key, (light, dark) in FILES.items():
    entry = {}
    for tone, fn in (("light", light), ("dark", dark)):
        if not fn:
            continue
        im = Image.open(os.path.join(ART, fn)).convert("RGBA")
        im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
        k = 480 / im.width  # prints show at ~180-240px wide; 480 stays sharp on high-density screens
        im = im.resize((480, round(im.height * k)), Image.LANCZOS)
        im.save(os.path.join(OUT, f"{key}-{tone}.webp"), quality=90, method=6)
        entry[tone] = {"w": im.width, "h": im.height}
    meta["art"][key] = entry
    print(key, entry)

json.dump(meta, open(os.path.join(ROOT, "src", "content", "range-assets.json"), "w"), indent=1)

# Preview: each piece in its default colour, composited like the page.
if len(sys.argv) > 2:
    sys.path.insert(0, os.path.join(ROOT, "tools"))
    pieces = json.load(open(os.path.join(ROOT, "tools", "range-preview.json")))
    tiles = []
    for p in pieces:
        g = meta["garments"][p["garment"]]
        shade = Image.open(os.path.join(OUT, f"{p['garment']}-shade.webp")).convert("RGBA")
        sa = np.asarray(shade).astype(np.float32) / 255
        col = np.array([int(p["hex"][i : i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
        base = np.ones_like(sa[..., :3]) * col
        canvas = Image.fromarray((base * 255).astype(np.uint8), "RGB").convert("RGBA")
        art = Image.open(os.path.join(OUT, f"{p['art']}-{p['tone']}.webp")).convert("RGBA")
        pw = g["print"]["w"] * shade.width
        ph = pw * art.height / art.width
        if ph > g["print"]["maxH"] * shade.height:  # tall prints: fit the height instead
            ph = g["print"]["maxH"] * shade.height
            pw = ph * art.width / art.height
        pw, ph = round(pw), round(ph)
        art = art.resize((pw, ph), Image.LANCZOS)
        canvas.alpha_composite(art, (round(g["print"]["cx"] * shade.width - pw / 2), round(g["print"]["top"] * shade.height)))
        c = np.asarray(canvas).astype(np.float32)[..., :3] / 255
        c = c * sa[..., :3]  # multiply the fabric shading over colour and print
        out = Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8), "RGB").convert("RGBA")
        out.putalpha(shade.getchannel("A"))
        bg = Image.new("RGBA", out.size, (250, 249, 247, 255))
        bg.alpha_composite(out)
        bg = bg.convert("RGB")
        bg.thumbnail((420, 420))
        tiles.append(bg)
    sheet = Image.new("RGB", (430 * 3, 430 * 2), (250, 249, 247))
    for i, t in enumerate(tiles):
        sheet.paste(t, ((i % 3) * 430, (i // 3) * 430))
    sheet.save(sys.argv[2])
    print("preview", sys.argv[2])
