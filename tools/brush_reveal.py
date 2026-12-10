#!/usr/bin/env python3
"""Make the brush-painting matte for page transitions (Clint's reference, 2026-12-10).

  python tools/brush_reveal.py [--sheet out.jpg]

A frame sequence (24 frames in a 6x4 grid), of a few big wet brush strokes painting the
screen in: one sweeps up from the bottom left, one through the middle, then strokes spread
right and left and the corners fill last. Edges are chunky and flaky, with paint specks
thrown off around them. Frame 0 is empty, the last frame is solid.

public/texture/brush-reveal-land.webp   landscape screens (16:10 frames)
public/texture/brush-reveal-port.webp   portrait screens (9:16 frames)

Used as a CSS mask on the new page in a view transition (the new page is painted over a
frozen picture of the old one), one frame per step: mask-size 600% 400%, mask-position
stepping through the grid (see globals.css).
The CSS steps through the frames evenly; within each stroke's time slot the brush moves on
the house curve, cubic-bezier(0.16, 1, 0.3, 1) (lands fast, settles), and the slots are
staggered so the strokes land one after another. White with the shape in the alpha channel.
"""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "texture")
FRAMES = 24


def rise(t: float) -> float:
    """The house curve, cubic-bezier(0.16, 1, 0.3, 1): time -> progress."""
    x1, y1, x2, y2 = 0.16, 1.0, 0.3, 1.0
    lo, hi = 0.0, 1.0
    for _ in range(40):  # solve x(u) = t
        u = (lo + hi) / 2
        x = 3 * (1 - u) ** 2 * u * x1 + 3 * (1 - u) * u**2 * x2 + u**3
        lo, hi = (u, hi) if x < t else (lo, u)
    u = (lo + hi) / 2
    return 3 * (1 - u) ** 2 * u * y1 + 3 * (1 - u) * u**2 * y2 + u**3


def noise(rng, w, h, cell):
    """Smooth value noise in 0..1 (random grid, bicubic-upsampled)."""
    g = rng.random((max(2, h // cell + 2), max(2, w // cell + 2)))
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((w + 2 * cell, h + 2 * cell), Image.BICUBIC)
    return np.asarray(im, np.float32)[cell : cell + h, cell : cell + w] / 255.0


def bezier(p0, p1, p2, p3, n=160):
    t = np.linspace(0, 1, n)[:, None]
    return (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t**2 * p2 + t**3 * p3


# Strokes in screen fractions: four bezier points, width (share of the screen's mean
# side), and the time slot (0..1 of the transition) in which it is painted.
LAND = [
    ([(-0.15, 1.05), (0.12, 0.7), (0.3, 0.35), (0.6, 0.02)], 0.38, (0.00, 0.40)),  # sweeps up from bottom left
    ([(1.15, 0.48), (0.65, 0.38), (0.25, 0.54), (-0.15, 0.44)], 0.43, (0.12, 0.50)),  # broad band through the middle, in from the right
    ([(1.15, 0.08), (0.8, 0.18), (0.45, 0.04), (-0.05, 0.16)], 0.38, (0.24, 0.60)),  # across the top, right to left
    ([(-0.1, 0.88), (0.35, 0.72), (0.7, 0.86), (1.15, 0.74)], 0.40, (0.34, 0.68)),  # along the bottom
    ([(0.98, 1.12), (0.8, 0.7), (1.0, 0.3), (0.84, -0.12)], 0.29, (0.44, 0.74)),  # up the right side
    ([(0.05, 0.02), (0.3, 0.32), (0.1, 0.62), (0.25, 1.05)], 0.28, (0.52, 0.78)),  # down the left
]
PORT = [
    ([(-0.25, 0.85), (0.2, 0.6), (0.6, 0.5), (1.25, 0.3)], 0.48, (0.00, 0.40)),
    ([(0.5, 1.08), (0.65, 0.7), (0.3, 0.4), (0.6, -0.08)], 0.44, (0.12, 0.50)),
    ([(1.25, 0.06), (0.7, 0.16), (0.3, 0.02), (-0.25, 0.14)], 0.44, (0.24, 0.60)),
    ([(-0.25, 0.7), (0.3, 0.78), (0.7, 0.66), (1.25, 0.76)], 0.44, (0.34, 0.68)),
    ([(1.25, 0.98), (0.7, 0.88), (0.3, 1.0), (-0.25, 0.9)], 0.44, (0.44, 0.74)),
    ([(-0.25, 0.28), (0.3, 0.36), (0.7, 0.26), (1.25, 0.4)], 0.40, (0.52, 0.78)),
]


def matte(w: int, h: int, strokes, seed: int) -> list[np.ndarray]:
    rng = np.random.default_rng(seed)
    wobble = noise(rng, w, h, max(10, w // 22)) * 0.55 + noise(rng, w, h, max(4, w // 70)) * 0.3 + noise(rng, w, h, 2) * 0.15  # edge shape
    flake = noise(rng, w, h, 2)  # small breaks along the edge
    speck = noise(rng, w, h, 2)  # spatter, in small clumps
    bristle = rng.random(4096)  # one random value per bristle, across the brush
    side = (w * h) ** 0.5
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    paths = []
    for pts, width, win in strokes:
        p = bezier(*[np.array([x * w, y * h], np.float32) for x, y in pts], n=220)
        t = np.gradient(p, axis=0)
        t /= np.linalg.norm(t, axis=1, keepdims=True)
        r0 = width * side / 2
        u = np.linspace(0, 1, len(p))
        # The brush lands a little narrow, opens up, and thins as it lifts.
        rad = r0 * (0.62 + 0.38 * np.sin(np.clip(u * 1.8, 0, 1) * np.pi / 2)) * (1 - 0.12 * u)
        paths.append((p, t, rad, win))
    frames = []
    strength = np.full((h, w), -9.0, np.float32)
    across = np.zeros((h, w), np.float32)  # where across its brush each pixel was painted (-1..1)
    sid = np.zeros((h, w), np.float32)
    done = [0] * len(paths)
    for k in range(FRAMES):
        prog = k / (FRAMES - 1)
        for si, (p, tg, rad, (a, b)) in enumerate(paths):
            q = rise(float(np.clip((prog - a) / (b - a), 0, 1))) if prog > a else 0.0
            upto = int(round(q * (len(p) - 1))) if q > 0 else -1
            for i in range(done[si], upto + 1):
                (cx, cy), r = p[i], rad[i]
                x0, x1 = int(max(0, cx - r * 1.3)), int(min(w, cx + r * 1.3 + 1))
                y0, y1 = int(max(0, cy - r * 1.3)), int(min(h, cy + r * 1.3 + 1))
                if x0 >= x1 or y0 >= y1:
                    continue
                dx, dy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
                v = (dx * -tg[i][1] + dy * tg[i][0]) / r  # across the brush
                along = (dx * tg[i][0] + dy * tg[i][1]) / r
                # A round-ish brush, a little short along the stroke.
                st = 1 - np.hypot(v, along * 1.25) ** 1.6
                win_ = st > strength[y0:y1, x0:x1]
                strength[y0:y1, x0:x1][win_] = st[win_]
                across[y0:y1, x0:x1][win_] = v[win_]
                sid[y0:y1, x0:x1][win_] = si
            done[si] = max(done[si], upto + 1)
        # Dry bristles: towards each side of a brush the paint breaks into streaks along the stroke.
        idx = ((across * 0.5 + 0.5) * 70 + sid * 97).astype(np.int32) % len(bristle)
        dry = np.clip((np.abs(across) - 0.55) / 0.4, 0, 1)
        field = strength + 0.62 * (wobble - 0.5) + 0.16 * (flake - 0.5) - dry * 0.5 * bristle[idx]
        # Paint bleeds in from 56% so the last dry gaps close by about 74% (1.3 s) and nothing lingers.
        thr = 0.06 - 1.4 * min(1.0, max(0.0, (prog - 0.56) / 0.18)) ** 2
        body = field > thr
        spat = (field > thr - 0.3) & (speck > 0.86)  # specks thrown just past the edge
        a = (body | spat).astype(np.float32)
        if k == 0:
            a[:] = 0
        if k == FRAMES - 1:
            a[:] = 1
        frames.append(a)
    return frames


COLS, ROWS = 6, 4


def sprite(frames, name):
    """Frames in a 6x4 grid (left to right, top to bottom), white with the shape in alpha."""
    h, w = frames[0].shape
    rows = [np.concatenate(frames[r * COLS : (r + 1) * COLS], axis=1) for r in range(ROWS)]
    alpha = np.concatenate(rows, axis=0)
    im = Image.fromarray((alpha * 255).astype(np.uint8), "L").filter(ImageFilter.GaussianBlur(0.5))
    out = Image.new("RGBA", im.size, (255, 255, 255, 0))
    out.putalpha(im)
    path = os.path.join(OUT, name)
    out.save(path, quality=70, alpha_quality=50, method=6)
    cov = [float(f.mean()) for f in frames]
    print(name, im.size, f"{os.path.getsize(path) / 1024:.0f} KB", "coverage", " ".join(f"{c:.2f}" for c in cov))
    return frames


if __name__ == "__main__":
    land = sprite(matte(640, 400, LAND, 1652), "brush-reveal-land.webp")
    port = sprite(matte(360, 640, PORT, 1652), "brush-reveal-port.webp")
    if "--sheet" in sys.argv:
        out = sys.argv[sys.argv.index("--sheet") + 1]
        cols = 6
        tw, th = 256, 160
        sheet = Image.new("RGB", (cols * (tw + 6), 4 * (th + 6)), "white")
        for i, f in enumerate(land):
            g = Image.fromarray(((1 - f) * 235 + 20).astype(np.uint8)).resize((tw, th))
            sheet.paste(g, ((i % cols) * (tw + 6), (i // cols) * (th + 6)))
        sheet.save(out, quality=85)
        ph = Image.new("RGB", (12 * 106, 2 * 196), "white")
        for i, f in enumerate(port):
            g = Image.fromarray(((1 - f) * 235 + 20).astype(np.uint8)).resize((106, 190))
            ph.paste(g, ((i % 12) * 106, (i // 12) * 196))
        ph.save(out.replace(".jpg", "-port.jpg"), quality=85)
