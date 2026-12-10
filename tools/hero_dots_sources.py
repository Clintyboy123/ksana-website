#!/usr/bin/env python3
"""Make the luminance source for the dot-matrix hero: public/hero/khoe-art.webp

  <python with numpy, Pillow, scipy> tools/hero_dots_sources.py

The Khoe-Khoen elder artwork (assets/hero/khoe-khoen-elder.webp, supplied by Clint
2026-11-23): the elder and the spear, black line on white, full view (cropped only to the
drawing), prepared for a dot grid:
  - line work thickened so fine strokes survive as dots instead of averaging away
  - the inside of the figure filled with a light tone, so the face shows as the finest
    pinpoint dots with the drawn features as bigger dots on top
"""
import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "hero", "khoe-khoen-elder.webp")
OUT = os.path.join(ROOT, "public", "hero", "khoe-art.webp")
OUT_H = 1000  # source height in px; the canvas downsamples it hard anyway

art = Image.open(SRC).convert("RGBA")
bg = Image.new("RGBA", art.size, (255, 255, 255, 255))
art = Image.alpha_composite(bg, art).convert("L")
ink0 = np.asarray(art) < 200
ys, xs = np.nonzero(ink0)
bbox = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)

arr = np.asarray(art.filter(ImageFilter.MinFilter(9))).copy()  # lines ~8px heavier on the 2000px source
ink = arr < 128
body = ndimage.binary_fill_holes(ndimage.binary_closing(ink, iterations=10))
arr[body & ~ink] = 196

out = Image.fromarray(arr).crop(bbox)
pad = 12
canvas = Image.new("L", (out.width + 2 * pad, out.height + 2 * pad), 255)
canvas.paste(out, (pad, pad))
k = OUT_H / canvas.height
canvas = canvas.resize((round(canvas.width * k), OUT_H), Image.LANCZOS)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
canvas.save(OUT, quality=90, method=6)
print("khoe-art.webp", canvas.size)
