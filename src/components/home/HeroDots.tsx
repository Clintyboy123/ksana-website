"use client";
/**
 * The hero wall: the Khoe-Khoen artwork as a live dot-matrix (LED halftone), drawn on a
 * canvas every frame (technique after the "Kindred dot-matrix" brief). It runs large behind
 * the hero line (about 1.35x the wall, head centred); it slowly drifts, breathes and rolls; the dots shimmer; twice
 * a loop a crackle sweeps through it dot by dot (the front thins and sparkles) and the
 * artwork re-forms behind it. 20 s seamless loop. No row jumps.
 *
 * Source: public/hero/khoe-art.webp, the elder artwork (tools/hero_dots_sources.py).
 * Reduced motion: one still frame. Paused when off screen or the tab is hidden.
 */
import { useEffect, useRef } from "react";
import { asset } from "@/lib/base";

const LOOP = 20;
const INK = "#151413";
const LEVELS = [0, 0.26, 0.52, 0.78, 1];
const TILE_H = 640;

const fract = (x: number) => x - Math.floor(x);
const hash = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mixAt = (t: number, on: number, off: number, dur: number) => smooth(on, on + dur, t) * (1 - smooth(off, off + dur, t));

function loadTile(src: string) {
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const c = document.createElement("canvas");
      c.height = TILE_H;
      c.width = Math.round((TILE_H * img.naturalWidth) / img.naturalHeight);
      const x = c.getContext("2d")!;
      x.imageSmoothingQuality = "high";
      x.drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = reject;
    img.src = src;
  });
}

export function HeroDots() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let alive = true;
    let visible = true;
    let art: HTMLCanvasElement | null = null;

    let W = 0, H = 0, DPR = 1, step = 6, rowStep = 10, cols = 0, rows = 0, R = 3;
    let seeds = new Float32Array(0);
    let box = { cx: 0, cy: 0, h: 1 }; // where the artwork sits
    const field = document.createElement("canvas");
    const fx = field.getContext("2d", { willReadFrequently: true })!;

    // A background, so it runs large: about 1.35x the wall's height (on phones at least 1.08x
    // the width), cropped by the edges, with the elder's head (FOCUS, a point in the artwork)
    // held a third of the way down the wall, so the head sits up behind the line.
    const FOCUS = { x: 0.44, y: 0.58 };
    const layout = () => {
      if (!art) return;
      const aspect = art.width / art.height;
      const h = Math.max(H * 1.35, (W * 1.08) / aspect);
      const w = h * aspect;
      box = { cx: W / 2 + w * (0.5 - FOCUS.x), cy: H * 0.34 + h * (0.5 - FOCUS.y), h };
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = Math.max(1, r.width);
      H = Math.max(1, r.height);
      DPR = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * DPR);
      canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      // A finer scanline grid than the brief's (W/205, rows x2.05) so the drawing reads.
      step = Math.max(3.2, W / 340);
      rowStep = step * 1.6;
      cols = Math.ceil(W / step);
      rows = Math.ceil(H / rowStep);
      R = step * 0.46;
      field.width = cols;
      field.height = rows;
      seeds = new Float32Array(cols * rows);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) seeds[j * cols + i] = 0.55 * hash(i, j) + 0.45 * hash(j * 3.1, 7.7);
      layout();
    };

    const render = (tRaw: number) => {
      if (!art) return;
      const t = ((tRaw % LOOP) + LOOP) % LOOP;
      const a = (2 * Math.PI * t) / LOOP;

      // The artwork into the field (one field pixel = one dot), with a slow drift, breathe and roll.
      fx.setTransform(1, 0, 0, 1, 0, 0);
      fx.fillStyle = "#fff";
      fx.fillRect(0, 0, cols, rows);
      const sway = reduced ? 0 : (0.012 * Math.sin(a) + 0.005 * Math.sin(2 * a + 1.3)) * W;
      const scale = reduced ? 1 : 1 + 0.03 * Math.sin(a + 0.9);
      const rot = reduced ? 0 : 0.02 * Math.sin(a + 2.1);
      const h = box.h;
      const w = (h * art.width) / art.height;
      const px = box.cx + sway;
      const foot = box.cy + h / 2;
      fx.save();
      fx.scale(cols / W, rows / H);
      fx.translate(px, foot);
      fx.rotate(rot);
      fx.scale(scale, scale);
      fx.translate(-px, -foot);
      fx.drawImage(art, px - w / 2, box.cy - h / 2, w, h);
      fx.restore();
      const d = fx.getImageData(0, 0, cols, rows).data;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = INK;
      ctx.beginPath();
      const tick = Math.floor(t * 7);
      // The crackle: a front that sweeps through the dots and back, twice a loop.
      const m = reduced ? 0 : mixAt(t, 4, 12, 1.6);
      for (let j = 0; j < rows; j++) {
        const yc = (j + 0.5) * rowStep;
        for (let i = 0; i < cols; i++) {
          const k = (j * cols + i) * 4;
          let v = Math.min(1, Math.max(0, (1 - d[k] / 255 - 0.16) / 0.42));
          if (v <= 0) continue;
          const seed = seeds[j * cols + i];
          if (m > 0.001 && m < 0.999) {
            const dist = Math.abs(seed - m);
            if (dist < 0.12) v *= (dist / 0.12) * (hash(i + tick, j) <= 0.4 ? 0.3 : 1);
          }
          if (!reduced) v *= 0.86 + 0.14 * Math.sin(t * 3.2 + seed * 40);
          const xc = (i + 0.5) * step;
          let level = 0;
          for (let n = LEVELS.length - 1; n > 0; n--) {
            if (v >= LEVELS[n] - 0.13) {
              level = n;
              break;
            }
          }
          if (!level) continue;
          const r = level === 1 ? R * 0.38 : R * LEVELS[level];
          ctx.moveTo(xc + r, yc);
          ctx.arc(xc, yc, r, 0, Math.PI * 2);
        }
      }
      ctx.fill();
    };

    const t0 = performance.now();
    const frame = (now: number) => {
      raf = 0;
      if (!alive) return;
      render((now - t0) / 1000);
      if (!reduced && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const kick = () => {
      if (!raf && alive && art) raf = requestAnimationFrame(frame);
    };

    resize();
    loadTile(asset("/hero/khoe-art.webp"))
      .then((tile) => {
        art = tile;
        layout();
        kick();
      })
      .catch(() => {});

    const ro = new ResizeObserver(() => {
      resize();
      kick();
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) kick();
    });
    io.observe(canvas);
    const onVis = () => kick();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 block h-full w-full" aria-hidden="true" />;
}
