#!/usr/bin/env python3
"""Build the hero lockup outlines: src/content/hero-line.json

  <python with fonttools, brotli, uharfbuzz, freetype-py, numpy> tools/hero_line.py [leading]

Shapes "Rooted in history, / elevated in style." with HarfBuzz (the ligatures the browser
uses), takes the Bolognaise glyph outlines as one SVG path, two centred lines, and writes
viewBox + outline. `leading` is baseline to baseline in em (default below). It also prints
the closest the two lines come to each other, so the lockup can be set as tight as it goes
without letters colliding (a script's descenders and ascenders interlock).
Coordinates are font units, y down.
"""
import json, os, sys
import numpy as np
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.freetypePen import FreeTypePen

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = os.path.join(ROOT, "src", "fonts", "Bolognaise.woff2")
OUT = os.path.join(ROOT, "src", "content", "hero-line.json")
LINES = ["Rooted in history,", "elevated in style."]
LEADING = float(sys.argv[1]) if len(sys.argv) > 1 else 0.75
RS = 0.1  # raster scale for the clearance check

tt = TTFont(FONT)
tt.flavor = None
TTF = os.path.join(os.environ.get("TMPDIR", "/tmp"), "bolognaise-line.ttf")
tt.save(TTF)
tt = TTFont(TTF)
UPM = tt["head"].unitsPerEm
ASC = tt["hhea"].ascent
gs = tt.getGlyphSet()
font = hb.Font(hb.Face(hb.Blob.from_file_path(TTF)))


def shape(text):
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"liga": True, "kern": True})
    x, out = 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        out.append((tt.getGlyphName(info.codepoint), x + pos.x_offset, pos.y_offset))
        x += pos.x_advance
    return out, x


shaped = [shape(t) for t in LINES]
width = max(adv for _, adv in shaped)
place = []
for li, (glyphs, adv) in enumerate(shaped):
    ox = (width - adv) / 2
    base = ASC + li * LEADING * UPM
    place += [(li, n, ox + x, base - yo) for n, x, yo in glyphs]

pen = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
for _, n, x, base in place:
    gs[n].draw(TransformPen(pen, (1, 0, 0, -1, x, base)))

# Raster each line on its own to find the ink box and the closest approach between lines.
H_UNITS = ASC + LEADING * UPM + 900
Wp, Hp = int(width * RS) + 40, int(H_UNITS * RS) + 40
masks = []
for li in range(len(LINES)):
    ft = FreeTypePen(gs)
    for l, n, x, base in place:
        if l == li:
            gs[n].draw(TransformPen(ft, (RS, 0, 0, RS, x * RS + 20, Hp - (base * RS + 20))))
    masks.append(ft.array(width=Wp, height=Hp, contain=False) > 0.5)
a, b = masks
gap = None
for c in range(Wp):
    ya, yb = np.nonzero(a[:, c])[0], np.nonzero(b[:, c])[0]
    if len(ya) and len(yb):
        g = yb.min() - ya.max()
        gap = g if gap is None else min(gap, g)
# also check horizontal neighbours: any pixel of line 2 within reach of line 1
overlap = int((a & b).sum())
both = a | b
iy, ix = np.nonzero(both)
x0, y0 = (ix.min() - 20) / RS, (iy.min() - 20) / RS
x1, y1 = (ix.max() - 20) / RS, (iy.max() - 20) / RS
pad = 60
vb = [round(x0 - pad), round(y0 - pad), round(x1 - x0 + 2 * pad), round(y1 - y0 + 2 * pad)]
json.dump({"text": LINES, "upm": UPM, "leading": LEADING, "viewBox": vb, "outline": pen.getCommands()}, open(OUT, "w"), separators=(",", ":"))
print(f"leading {LEADING}em: closest vertical approach {gap / RS / UPM:.3f}em, overlapping ink {overlap} px; viewBox {vb}")
