#!/usr/bin/env python3
"""Build the "Try the Look" runway figures and product thumbnails.

  python tools/runway_assets.py <cutout-dir>

Model figures: transparent cut-outs (made on-device with tools/cutout.swift, or supplied
as PNG cut-outs) are cleaned at the edge, fitted onto a 9:16 canvas with the feet on the
floor line, and written as WebP at 640x1138 and 1080x1920 to public/runway/.
Product thumbnails: the finished tee stills (assets/renders/<slug>-front.png) at 400x500.

The look list below is the single source of truth for which photo plays which look.
"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "runway")
os.makedirs(OUT, exist_ok=True)
SRC = sys.argv[1] if len(sys.argv) > 1 else "."

# file in SRC -> output name. The three 2024 frames exist on the drive only as 720px
# exports; they were upscaled 4x with Magnific Precision (sublime, portraits) and the
# results are kept in assets/runway-src/IMG_*-magnific-4x.png, then cut out with
# tools/cutout.swift. The flag marks sources that still need a soft Lanczos upscale here.
LOOKS = [
    ("3181.png", "look-dusk", False),
    ("Keenan.png", "look-culture-summer", False),
    ("3220.png", "look-khoe", False),
    ("riska.png", "look-hunter", False),
    ("3352.png", "look-culture-denim", False),
    ("Kirbz.png", "look-khoe-stool", False),
]
W, H = 1080, 1920
TOP, FLOOR = 0.035, 0.012  # head room and floor margin, as fractions of the canvas height


def clean_edges(im: Image.Image) -> Image.Image:
    """Pull the mask in by a hair and soften it, so no wall colour fringes the figure."""
    a = im.getchannel("A")
    k = max(3, (im.height // 1400) * 2 + 1)
    a = a.filter(ImageFilter.MinFilter(k)).filter(ImageFilter.GaussianBlur(max(0.6, k / 4)))
    out = im.copy()
    out.putalpha(a)
    return out


for src, name, low in LOOKS:
    im = Image.open(os.path.join(SRC, src)).convert("RGBA")
    bbox = im.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    im = im.crop(bbox)
    target_h = int(H * (1 - TOP - FLOOR))
    scale = target_h / im.height
    if im.width * scale > W * 0.98:  # very wide poses fit the width instead
        scale = W * 0.98 / im.width
    size = (round(im.width * scale), round(im.height * scale))
    if low:
        # Upscale in two steps with a light unsharp mask between, then clean the edge.
        mid = (round(size[0] * 0.6), round(size[1] * 0.6))
        im = im.resize(mid, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=1.2, percent=60, threshold=2))
    im = clean_edges(im.resize(size, Image.LANCZOS))
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(im, ((W - size[0]) // 2, H - round(H * FLOOR) - size[1]))
    canvas.save(os.path.join(OUT, f"{name}-1080.webp"), quality=86, method=6)
    canvas.resize((640, 1138), Image.LANCZOS).save(os.path.join(OUT, f"{name}-640.webp"), quality=84, method=6)
    print(f"{name}: source {bbox[2]-bbox[0]}x{bbox[3]-bbox[1]} -> figure {size[0]}x{size[1]}{'  (upscaled from a 720px export)' if low else ''}")

# Product thumbnails: each tee cropped from the runway photo where it is worn (chest to hip,
# 4:5), on transparent, so the panel shows the real garment.
THUMBS = {"family-at-dusk": "look-dusk", "khoi-culture": "look-culture-summer", "khoe-khoen": "look-khoe", "hunter-gatherer": "look-hunter"}
for slug, look in THUMBS.items():
    im = Image.open(os.path.join(OUT, f"{look}-1080.webp")).convert("RGBA")
    a = np.asarray(im)[..., 3] > 24
    ys, xs = np.where(a)
    top, bot = ys.min(), ys.max()
    h = bot - top
    y0, y1 = top + int(h * 0.12), top + int(h * 0.47)  # shoulders to hips
    cx = int(np.median(xs[(ys > y0) & (ys < y1)]))
    w = int((y1 - y0) * 0.8)
    crop = im.crop((cx - w // 2, y0, cx + w // 2, y1)).resize((400, 500), Image.LANCZOS)
    crop.save(os.path.join(OUT, f"tee-{slug}.webp"), quality=86, method=6)
print("thumbnails done")
