#!/usr/bin/env python3
"""Finish the Blender stills for the site.

  python tools/finish_renders.py

Reads assets/renders-raw/*.png (straight from tools/blender/render_stills.py) and writes
assets/renders/*.png. The garment is left exactly as rendered. Only the soft wall shadow
(the semi-transparent pixels) is lightened a little and faded out well before the frame
edge, so a still can sit on any flat colour without showing the edge of its picture.
"""
import glob, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "renders-raw")
OUT = os.path.join(ROOT, "assets", "renders")
SHADOW_STRENGTH = 0.75  # 1 = as rendered
os.makedirs(OUT, exist_ok=True)


def edge_fade(h, w, inset=0.14):
    """1 in the middle, easing to 0 at the frame edge over `inset` of the short side."""
    d = inset * min(h, w)
    y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    x = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]
    t = np.clip(np.minimum(x, y) / d, 0, 1)
    return t * t * (3 - 2 * t)  # smoothstep


for path in sorted(glob.glob(os.path.join(SRC, "*.png"))):
    im = Image.open(path).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    alpha = a[..., 3] / 255.0
    # The cloth is opaque; anything clearly see-through is shadow.
    shadow = np.clip((0.97 - alpha) / 0.12, 0, 1)
    fade = edge_fade(*alpha.shape)
    new_alpha = alpha * (1 - shadow) + alpha * shadow * SHADOW_STRENGTH * fade
    a[..., 3] = np.clip(new_alpha * 255, 0, 255)
    Image.fromarray(a.astype(np.uint8), "RGBA").save(os.path.join(OUT, os.path.basename(path)), optimize=True)
    print("finished", os.path.basename(path))
