#!/usr/bin/env python3
"""Compose the full-UV albedo texture for one K-SANA tee from the UV contract (public/models/tee.json).

  python tools/tee_texture.py --slug hunter-gatherer --art assets/artwork/hunter-gatherer-white.png \
         --color "#161514" --width-cm 30 --top-cm 7
  python tools/tee_texture.py --all                 # every product in tools/tee_products.json
  python tools/tee_texture.py --all --only khoi-culture,khoe-khoen

What it draws, in order:
  1. garment colour over the whole sheet (so no UV seam can ever show a gap)
  2. faint rib lines on the collar strip
  3. tone-on-tone twin-needle stitch rows at the bottom hem and both sleeve hems
  4. the artwork on the front (and optionally the back): W cm wide measured on the artwork's visible ink,
     top edge T cm below the collar seam, centred. The artwork is only cropped to its ink, resized with
     LANCZOS on premultiplied alpha and composited "over" - no filters, no colour changes, no distortion.
  5. the black woven KS label on the hem of the wearer's right sleeve

Outputs: assets/tee-textures/<slug>.png (master, --size, default 4096) and
         public/textures/tee/<slug>.webp (--web-size, default 2048, quality 88).
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R = lambda *p: os.path.join(ROOT, *p)


def hex_rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0


def load_premult(path, crop=True):
    im = Image.open(path).convert("RGBA")
    if crop:
        box = im.getchannel("A").getbbox()
        if box:
            im = im.crop(box)
    a = np.asarray(im).astype(np.float32) / 255.0
    a[..., :3] *= a[..., 3:4]
    return a


def resize_premult(a, w, h):
    """LANCZOS per channel in float, on premultiplied data (no dark/bright fringes on edges)."""
    chans = [np.asarray(Image.fromarray(a[..., c], "F").resize((w, h), Image.LANCZOS)) for c in range(4)]
    out = np.clip(np.stack(chans, -1), 0, 1)
    out[..., :3] = np.minimum(out[..., :3], out[..., 3:4])
    return out


def over(canvas, layer, x, y):
    """Composite premultiplied RGBA `layer` over opaque RGB `canvas` with its top-left at (x, y)."""
    H, W = canvas.shape[:2]
    h, w = layer.shape[:2]
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, W), min(y + h, H)
    if x1 <= x0 or y1 <= y0:
        return
    l = layer[y0 - y:y1 - y, x0 - x:x1 - x]
    canvas[y0:y1, x0:x1] = l[..., :3] + canvas[y0:y1, x0:x1] * (1 - l[..., 3:4])


class Sheet:
    def __init__(self, contract, size, colour):
        self.c, self.n = contract, size
        self.col = colour
        self.img = np.empty((size, size, 3), np.float32)
        self.img[:] = colour
        self.mask = np.zeros((size, size), np.float32)      # where ink sits (for the stills' print finish)
        self.ppm = size / contract["metresPerUV"]           # pixels per metre
        lum = float(colour @ [0.2126, 0.7152, 0.0722])
        self.dark = lum < 0.35

    def px(self, u, v):
        return u * self.n, (1.0 - v) * self.n

    def tone(self, amount):
        """Tone-on-tone thread colour: a little lighter on dark cloth, a little darker on light cloth."""
        target = np.ones(3, np.float32) if self.dark else np.zeros(3, np.float32)
        return self.col * (1 - amount) + target * amount

    # ---- collar ribs
    def collar_ribs(self, period_m=0.0020, depth=0.028):
        u0, v0, u1, v1 = self.c["collar"]["uvRect"]
        pad = 0.006
        xa, yb = self.px(u0 - pad, v0 - 0.002)
        xb, ya = self.px(u1 + pad, v1 + pad)
        xa, xb, ya, yb = int(xa), int(np.ceil(xb)), int(ya), int(np.ceil(yb))
        x = (np.arange(xa, xb) + 0.5) / self.ppm
        wave = 0.5 + 0.5 * np.cos(2 * np.pi * x / period_m)          # 1 on the rib, 0 in the groove
        k = (1 - depth * (1 - wave)) if not self.dark else (1 + 2.2 * depth * wave)
        self.img[ya:yb, xa:xb] = np.clip(self.img[ya:yb, xa:xb] * k[None, :, None], 0, 1)

    # ---- stitching
    def stitch_row(self, u0, u1, v, thick_m=0.00045, dash_m=0.0024, gap_m=0.0007, amount=0.075):
        xa, yc = self.px(u0, v)
        xb, _ = self.px(u1, v)
        t = thick_m * self.ppm
        ya, yb = int(np.floor(yc - t - 2)), int(np.ceil(yc + t + 2))
        xa_i, xb_i = int(np.floor(xa)), int(np.ceil(xb))
        ys = np.arange(ya, yb) + 0.5
        xs = np.arange(xa_i, xb_i) + 0.5
        cy = np.clip(t / 2 + 0.5 - np.abs(ys - yc), 0, 1)
        per = (dash_m + gap_m) * self.ppm
        ph = np.mod(xs - xa, per) - per / 2
        cx = np.clip(dash_m * self.ppm / 2 + 0.5 - np.abs(ph), 0, 1)
        cov = (cy[:, None] * cx[None, :] * min(1.0, t + 0.35))[..., None]
        region = self.img[ya:yb, xa_i:xb_i]
        region[:] = region * (1 - cov) + self.tone(amount) * cov
        # a hair of shadow under each thread so the row reads as raised, not printed
        sh = np.clip(t / 2 + 0.5 - np.abs(ys - (yc + t * 0.9)), 0, 1)[:, None, None] * 0.03
        region[:] = region * (1 - sh * (1 - cov))

    def stitches(self):
        st = self.c["stitch"]
        rows = (st["fromEdgeMetres"], st["fromEdgeMetres"] + st["rowGapMetres"])
        mpv = self.c["metresPerUV"]
        bleed = 0.004
        for key in ("front", "back"):
            p = self.c[key]
            for r in rows:
                self.stitch_row(p["uvRect"][0] - bleed, p["uvRect"][2] + bleed, p["hemV"] + r / mpv)
        for s in self.c["sleeves"].values():
            for r in rows:
                self.stitch_row(s["centreU"] - s["hemHalfWidthU"] - bleed, s["centreU"] + s["hemHalfWidthU"] + bleed,
                                s["hemV"] + r / mpv)

    # ---- artwork
    def place_art(self, path, panel, width_cm, top_cm):
        p = self.c[panel]
        art = load_premult(path)
        ah, aw = art.shape[:2]
        w = max(1, int(round(width_cm / 100.0 * self.ppm)))
        h = max(1, int(round(w * ah / aw)))
        art = resize_premult(art, w, h)
        cu, cv = p["collarBottomUV"]
        cx, cy = self.px(cu, cv - (top_cm / 100.0) / p["metresPerV"])
        x, y = int(round(cx - w / 2)), int(round(cy))
        over(self.img, art, x, y)
        m = self.mask[max(y, 0):y + h, max(x, 0):x + w]
        m[:] = np.maximum(m, art[:m.shape[0], :m.shape[1], 3])
        hem_y = self.px(0, p["hemV"])[1]
        info = dict(panel=panel, width_cm=width_cm, top_cm=top_cm, height_cm=round(h / self.ppm * 100, 1),
                    px=[w, h], bottom_above_hem_cm=round((hem_y - (y + h)) / self.ppm * 100, 1))
        if info["bottom_above_hem_cm"] < 3 or w / self.ppm > (p["uvRect"][2] - p["uvRect"][0]) * p["metresPerU"]:
            print("  WARNING: artwork runs off the %s panel" % panel, info, file=sys.stderr)
        return info

    # ---- sleeve label
    def sleeve_label(self, mark_path):
        L = self.c["sleeveLabel"]
        wm, hm = L["sizeMetres"]
        s = 16000.0                                              # build at 16 px/mm, then scale once
        W, Hh = int(wm * s), int(hm * s)
        lab = np.zeros((Hh, W, 4), np.float32)
        lab[..., :3] = np.array([0.045, 0.045, 0.047], np.float32)
        lab[..., 3] = 1.0
        yy, xx = np.mgrid[0:Hh, 0:W]
        weave = 0.006 * (((xx // 3) + (yy // 3)) % 2)            # barely-there woven texture
        lab[..., :3] += weave[..., None]
        for y_m, t_m, g in ((0.0016, 0.00035, 0.50), (0.0024, 0.00018, 0.32)):   # woven border lines at the top
            y0, y1 = int(y_m * s), int((y_m + t_m) * s)
            lab[y0:y1, int(0.001 * s):W - int(0.001 * s), :3] = g
        mark = load_premult(mark_path)
        mh = int(0.0138 * s)
        mw = int(mh * mark.shape[1] / mark.shape[0])
        mark = resize_premult(mark, mw, mh)
        mark[..., :3] *= 0.93                                    # woven white, not paper white
        mx, my = (W - mw) // 2, int(0.0058 * s)
        l = lab[my:my + mh, mx:mx + mw]
        l[..., :3] = mark[..., :3] + l[..., :3] * (1 - mark[..., 3:4])
        w, h = max(2, int(round(wm * self.ppm))), max(2, int(round(hm * self.ppm)))
        lab = resize_premult(lab, w, h)
        cx, by = self.px(*L["uv"])
        over(self.img, lab, int(round(cx - w / 2)), int(round(by - h)))

    def rgb8(self):
        return Image.fromarray((np.clip(self.img, 0, 1) * 255.0 + 0.5).astype(np.uint8), "RGB")


def build(prod, args, contract):
    slug = prod["slug"]
    sh = Sheet(contract, args.size, hex_rgb(prod["color"]))
    if not args.no_rib:
        sh.collar_ribs()
    if not args.no_stitch:
        sh.stitches()
    info = [sh.place_art(R(prod["art"]) if not os.path.isabs(prod["art"]) else prod["art"], "front",
                         prod["width_cm"], prod["top_cm"])]
    if prod.get("back_art"):
        info.append(sh.place_art(R(prod["back_art"]) if not os.path.isabs(prod["back_art"]) else prod["back_art"],
                                 "back", prod.get("back_width_cm", 28), prod.get("back_top_cm", 8)))
    if not args.no_label:
        sh.sleeve_label(args.label)
    os.makedirs(R("assets", "tee-textures", "masks"), exist_ok=True)
    os.makedirs(R("public", "textures", "tee"), exist_ok=True)
    png = R("assets", "tee-textures", slug + ".png")
    webp = R("public", "textures", "tee", slug + ".webp")
    im = sh.rgb8()
    im.save(png, optimize=True)
    web = im if args.web_size == args.size else im.resize((args.web_size, args.web_size), Image.LANCZOS)
    web.save(webp, "WEBP", quality=args.quality, method=6)
    mask = Image.fromarray((sh.mask * 255 + 0.5).astype(np.uint8), "L")
    mask.save(R("assets", "tee-textures", "masks", slug + ".png"), optimize=True)
    print("%-26s %s  ->  %s (%d px, %.0f KB), %s (%d px, %.0f KB)" % (
        slug, "; ".join("%s %gcm wide x %gcm high, top %gcm below collar seam, %gcm above hem" % (
            i["panel"], i["width_cm"], i["height_cm"], i["top_cm"], i["bottom_above_hem_cm"]) for i in info),
        os.path.relpath(png, ROOT), args.size, os.path.getsize(png) / 1e3,
        os.path.relpath(webp, ROOT), args.web_size, os.path.getsize(webp) / 1e3))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--all", action="store_true", help="build every product in --products")
    ap.add_argument("--only", default="", help="with --all: comma list of slugs")
    ap.add_argument("--products", default=R("tools", "tee_products.json"))
    ap.add_argument("--contract", default=R("public", "models", "tee.json"))
    ap.add_argument("--slug"); ap.add_argument("--art"); ap.add_argument("--color")
    ap.add_argument("--width-cm", type=float); ap.add_argument("--top-cm", type=float)
    ap.add_argument("--back-art"); ap.add_argument("--back-width-cm", type=float, default=28)
    ap.add_argument("--back-top-cm", type=float, default=8)
    ap.add_argument("--size", type=int, default=4096, help="master PNG size (px)")
    ap.add_argument("--web-size", type=int, default=2048, help="WebP size (px)")
    ap.add_argument("--quality", type=int, default=88)
    ap.add_argument("--label", default=R("assets", "logo", "ks-mark-white.png"))
    ap.add_argument("--no-label", action="store_true"); ap.add_argument("--no-stitch", action="store_true")
    ap.add_argument("--no-rib", action="store_true")
    args = ap.parse_args()
    with open(args.contract) as fh:
        contract = json.load(fh)
    if args.all:
        with open(args.products) as fh:
            prods = json.load(fh)["products"]
        only = [s for s in args.only.split(",") if s]
        prods = [p for p in prods if not only or p["slug"] in only]
    else:
        if not (args.slug and args.art and args.color and args.width_cm and args.top_cm is not None):
            ap.error("need --slug --art --color --width-cm --top-cm (or --all)")
        prods = [dict(slug=args.slug, art=args.art, color=args.color, width_cm=args.width_cm, top_cm=args.top_cm,
                      back_art=args.back_art, back_width_cm=args.back_width_cm, back_top_cm=args.back_top_cm)]
    for p in prods:
        build(p, args, contract)


if __name__ == "__main__":
    main()
