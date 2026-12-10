#!/usr/bin/env python3
"""Make the two alpha masks behind the painted script headings.

  python tools/brush_masks.py

public/texture/brush-sweep.webp  A wet stroke, three thirds wide: solid paint, a ragged
                                 bristle edge, then nothing. Sliding it across a word
                                 (mask-position 100% -> 0%) paints the word in left to right.
public/texture/brush-grain.webp  Dry-brush streaks that stay in the letters at rest, so the
                                 type reads as paint, not as a font.
Both are white with the shape in the alpha channel (CSS masks read alpha).
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "texture")
rng = np.random.default_rng(1652)


def save(alpha: np.ndarray, name: str) -> None:
    a = Image.fromarray((np.clip(alpha, 0, 1) * 255).astype(np.uint8), "L")
    im = Image.new("RGBA", a.size, (255, 255, 255, 0))
    im.putalpha(a)
    im.save(os.path.join(OUT, name), lossless=True, method=6)
    print(name, a.size)


# --- sweep ----------------------------------------------------------------
W, H = 1500, 300
third = W // 3
alpha = np.zeros((H, W), np.float32)
alpha[:, :third] = 1
y = 0
while y < H:
    band = int(rng.integers(2, 9))  # one bristle, 2-8 px of the 300 px height
    # Where this bristle's paint runs out: most reach well into the edge, a few lag behind.
    reach = third + int(third * np.clip(rng.beta(3.2, 1.4), 0.15, 0.98))
    alpha[y : y + band, third:reach] = 1
    # Dry tail: the bristle breaks into a few long dashes past its reach.
    x = reach
    for _ in range(int(rng.integers(0, 4))):
        x += int(rng.integers(6, 30))
        dash = int(rng.integers(10, 60))
        alpha[y : y + band, x : min(x + dash, 2 * third)] = 1
        x += dash
    y += band
# Soft wet edge on each bristle, kept crisp enough to read as hair, not blur.
im = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))
save(np.asarray(im) / 255.0, "brush-sweep.webp")

# --- grain ----------------------------------------------------------------
S = 512
noise = rng.random((S, S)).astype(np.float32)
# Stretch the noise along the stroke so it becomes bristle streaks (wraps for tiling).
im = Image.fromarray((noise * 255).astype(np.uint8))
tiled = Image.new("L", (S * 3, S * 3))
for i in range(3):
    for j in range(3):
        tiled.paste(im, (i * S, j * S))
streak = np.asarray(tiled.resize((S * 3 // 64, S * 3), Image.BILINEAR).resize((S * 3, S * 3), Image.BICUBIC), np.float32) / 255
streak = streak[S : 2 * S, S : 2 * S]
fine = np.asarray(im.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255
g = 0.9 * streak + 0.1 * fine
# Mostly paint: only the driest streaks show the ground through.
lo, hi = np.quantile(g, 0.025), np.quantile(g, 0.08)
save(np.clip((g - lo) / (hi - lo), 0, 1) * 0.8 + 0.2, "brush-grain.webp")
