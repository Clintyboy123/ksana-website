"""Extract the original K-SANA artwork from the Illustrator files as transparent PNGs.

Nothing is redrawn: each artboard is rasterised from the vector source, trimmed to its
ink, and saved. Printed-in-white colourways (dark tees) keep the artwork's exact shapes
and only swap the ink colour, as on the real garments.

Usage: python tools/extract_artwork.py "<folder with the .ai files>"
"""
import os, sys
import pymupdf as fitz
from PIL import Image, ImageChops
import numpy as np

SRC = sys.argv[1] if len(sys.argv) > 1 else "/Volumes/Zet/Work/K-SANA 2024/KSANA WEBSITE 27"
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "artwork")
os.makedirs(OUT, exist_ok=True)
TEE = os.path.join(SRC, "K-SANA T-shirt artwork.ai")
HOOD = os.path.join(SRC, "K-sana Hoodie artwork - A3.ai")
LONG = 3000  # px on the long side of the page render


def render(path, page, clip=None):
    doc = fitz.open(path, filetype="pdf")
    p = doc[page]
    z = LONG / max(p.rect.width, p.rect.height)
    pm = p.get_pixmap(matrix=fitz.Matrix(z, z), alpha=True, clip=clip)
    im = Image.frombytes("RGBA", (pm.width, pm.height), pm.samples)
    # pymupdf returns premultiplied alpha; un-premultiply
    a = np.asarray(im).astype(np.float32)
    al = a[..., 3:4] / 255.0
    rgb = np.where(al > 0, a[..., :3] / np.maximum(al, 1e-6), 0)
    out = np.concatenate([np.clip(rgb, 0, 255), a[..., 3:4]], -1).astype(np.uint8)
    return Image.fromarray(out, "RGBA"), p.rect, z


def trim(im, pad=12):
    bbox = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    if not bbox:
        return im
    l, t, r, b = bbox
    return im.crop((max(0, l - pad), max(0, t - pad), min(im.width, r + pad), min(im.height, b + pad)))


def recolour(im, rgb):
    a = np.asarray(im).copy()
    a[..., 0], a[..., 1], a[..., 2] = rgb
    return Image.fromarray(a, "RGBA")


def knock_out_black(im):
    """Artboards drawn on a black rectangle: black becomes the (black) garment."""
    a = np.asarray(im).astype(np.float32)
    lum = a[..., :3].max(-1)
    alpha = np.clip((lum - 18) / 60.0, 0, 1) * a[..., 3]
    a[..., 3] = alpha
    return Image.fromarray(a.astype(np.uint8), "RGBA")


def frac_clip(rect, x0, y0, x1, y1):
    return fitz.Rect(rect.x0 + rect.width * x0, rect.y0 + rect.height * y0, rect.x0 + rect.width * x1, rect.y0 + rect.height * y1)


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"), optimize=True)
    print(f"{name}: {im.size}")


def page_rect(path, page):
    return fitz.open(path, filetype="pdf")[page].rect


JOBS = [
    # name, file, page, clip (fractions of page) or None, post
    ("family-at-dusk", TEE, 3, None, None),
    ("family-at-dusk-light-script", TEE, 8, None, None),
    ("khoi-culture", TEE, 1, None, None),
    ("khoi-culture-earth", TEE, 0, None, None),
    ("three-figures", TEE, 6, None, None),
    ("hunter-gatherer-sunrise", TEE, 9, None, None),
    ("rock-art-band", TEE, 10, (0, 0, 1, 0.5), None),
    ("khoi-culture-brush", TEE, 11, (0, 0, 1, 0.49), None),
    ("khoi-culture-brush-earth", TEE, 11, (0, 0.5, 1, 1), "knock"),
    ("rock-art-column-gold", TEE, 12, (0.64, 0, 1, 0.9), None),
    ("family-khoi-culture", TEE, 14, None, None),
    ("k-sana-script", TEE, 13, None, None),
    ("hunter-gatherer", TEE, 15, None, None),
    ("portrait", HOOD, 0, None, None),
    ("rock-art-square", HOOD, 1, None, None),
    ("rock-art-pattern", HOOD, 2, (0, 0.12, 1, 1), None),
    ("khoe-khoen", HOOD, 3, None, None),
    ("khoe-khoen-poster", HOOD, 5, None, None),
    ("khoe-khoen-script", HOOD, 6, None, None),
    ("rooted-in-history", HOOD, 7, None, None),
    ("portrait-since-1652", HOOD, 9, None, None),
]

for name, path, page, clip, post in JOBS:
    r = page_rect(path, page)
    im, _, _ = render(path, page, frac_clip(r, *clip) if clip else None)
    if post == "knock":
        im = knock_out_black(im)
    im = trim(im)
    save(im, name)
    if name in ("hunter-gatherer", "khoe-khoen", "rooted-in-history", "k-sana-script"):
        save(recolour(im, (246, 243, 238)), name + "-white")
