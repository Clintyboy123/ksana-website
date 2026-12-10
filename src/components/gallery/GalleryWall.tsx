"use client";
/**
 * The gallery wall: columns of photographs that scroll forever, alternating up and down,
 * staggered so no two rows line up (motion after the "ATRIUM" archive brief: about a third
 * of a tile per second, columns in counter-direction). Photographs are mixed with K-SANA's
 * own solid tiles (ink and sand, in the stipple) for rhythm. The wall pauses under the
 * pointer or keyboard focus so a piece can be picked; any piece opens full screen (arrow
 * keys, swipe, Escape). Reduced motion: the columns stand still and the wall shows every
 * piece. Each column renders its cells twice so a -50% loop is seamless.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gallery, type GalleryItem } from "@/content/gallery";
import { Pic } from "@/components/ui/Pic";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";

type Cell = { kind: "photo"; item: GalleryItem; index: number } | { kind: "solid"; tone: "ink" | "sand" };

const SPEED = 0.342; // tiles per second: only the first-paint fallback, before the wall is measured
const PX_PER_S = 36; // Clint's marquee speed (2026-12-04): one steady linear ~36 px/s
const SOLIDS: ("ink" | "sand")[] = ["ink", "sand", "sand", "ink", "sand", "ink", "sand"];

/**
 * Photographs dealt round the columns in order, then a solid tile slipped into each column
 * every third cell, offset per column so solids never line up across a row or bunch up.
 */
function deal(columns: number): Cell[][] {
  const cols: Cell[][] = Array.from({ length: columns }, () => []);
  gallery.forEach((item, index) => cols[index % columns].push({ kind: "photo", item, index }));
  let s = 0;
  return cols.map((photos, c) => {
    const out: Cell[] = [];
    photos.forEach((p, k) => {
      out.push(p);
      if ((k + c) % 3 === 1) out.push({ kind: "solid", tone: SOLIDS[s++ % SOLIDS.length] });
    });
    return out;
  });
}

function Tile({ cell, copy, onOpen }: { cell: Cell; copy: boolean; onOpen: (i: number) => void }) {
  if (cell.kind === "solid") return <div className={`gw-tile gw-solid gw-solid--${cell.tone} ${cell.tone === "ink" ? "tex-light" : "tex"}`} aria-hidden="true" />;
  const { item, index } = cell;
  return (
    <button
      type="button"
      className="gw-tile gw-photo group"
      data-site-check-ignore="UI: hover zoom (1.2 s) and caption (0.6 s) on the tile under the pointer"
      onClick={() => onOpen(index)}
      aria-label={`${item.title}. Open full screen`}
      tabIndex={copy ? -1 : 0}
      aria-hidden={copy || undefined}
    >
      <Pic src={item.src} alt={copy ? "" : item.alt} fill eager sizes="(min-width: 1024px) 18vw, (min-width: 768px) 24vw, 48vw" className="object-cover" />
      <span className="gw-cap" aria-hidden="true">
        {item.title}
      </span>
    </button>
  );
}

function Column({ cells, dir, phase, onOpen }: { cells: Cell[]; dir: "up" | "down"; phase: number; onOpen: (i: number) => void }) {
  const dur = cells.length / SPEED;
  return (
    <div className="gw-col" data-col>
      <div className={`gw-track gw-track--${dir}`} data-phase={phase} style={{ animationDuration: `${dur.toFixed(2)}s`, animationDelay: `${(-phase * dur).toFixed(2)}s` }}>
        {cells.map((c, i) => (
          <Tile key={`a${i}`} cell={c} copy={false} onOpen={onOpen} />
        ))}
        {cells.map((c, i) => (
          <div key={`b${i}`} className="gw-dup contents">
            <Tile cell={c} copy onOpen={onOpen} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GalleryWall() {
  const [open, setOpen] = useState<number | null>(null);
  const list = gallery;
  const wall = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const touch = useRef<number | null>(null);
  const [paused, setPaused] = useState(false);
  const three = useMemo(() => deal(3), []);
  const two = useMemo(() => deal(2), []);

  const openAt = (i: number) => {
    opener.current = document.activeElement as HTMLElement;
    setOpen(i);
  };

  // Entrance: the columns rise into place one after another while they already run, on cue
  // from the page curtain. Off screen or while the viewer is open, the wall is paused.
  useEffect(() => {
    setupGsap();
    const el = wall.current;
    if (!el) return;
    let ctx: gsap.Context | null = null;
    if (!prefersReducedMotion()) {
      ctx = gsap.context(() => {
        const cols = el.querySelectorAll("[data-col]");
        gsap.set(cols, { yPercent: 14, autoAlpha: 0 });
        const play = () => gsap.to(cols, { yPercent: 0, autoAlpha: 1, duration: 2.1, ease: "rise", stagger: 0.12 });
        if (window.__ksanaRevealed) play();
        else window.addEventListener("ksana:revealed", play, { once: true });
      }, el);
    }
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting));
    io.observe(el);

    // Speed: one steady ~36 px/s whatever the tile size, so each column's loop time comes
    // from its measured height (half the track = one set of tiles).
    const pace = () =>
      el.querySelectorAll<HTMLElement>(".gw-track").forEach((t) => {
        const half = t.scrollHeight / 2;
        if (!half) return;
        const dur = half / PX_PER_S;
        t.style.animationDuration = `${dur.toFixed(2)}s`;
        t.style.animationDelay = `${(-parseFloat(t.dataset.phase || "0") * dur).toFixed(2)}s`;
      });
    pace();
    const ro = new ResizeObserver(pace);
    ro.observe(el);

    // Hover holds the wall: the columns ease to a stop (0.7 s) and ease back (0.9 s), never snap.
    let raf = 0;
    const ramp = (to: number, ms: number) => {
      const anims = [...el.querySelectorAll<HTMLElement>(".gw-track")].flatMap((t) => t.getAnimations());
      if (!anims.length) return;
      cancelAnimationFrame(raf);
      const from = anims[0].playbackRate;
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        const r = from + (to - from) * (1 - Math.pow(1 - k, 3));
        anims.forEach((a) => (a.playbackRate = r));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const fine = window.matchMedia("(hover: hover)").matches && !prefersReducedMotion();
    const hold = () => ramp(0, 700);
    const go = () => ramp(1, 900);
    if (fine) {
      el.addEventListener("pointerenter", hold);
      el.addEventListener("pointerleave", go);
    }
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerenter", hold);
      el.removeEventListener("pointerleave", go);
      io.disconnect();
      ctx?.revert();
    };
  }, []);

  const close = useCallback(() => {
    const done = () => {
      setOpen(null);
      opener.current?.focus();
    };
    if (prefersReducedMotion() || !box.current) return done();
    gsap.to(box.current, { autoAlpha: 0, duration: 0.6, ease: "rise", onComplete: done }); // site-check: allow (UI: closing the viewer)
  }, []);
  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + list.length) % list.length)), [list.length]);

  useEffect(() => {
    if (open === null) return;
    setupGsap();
    const el = wall.current;
    document.documentElement.style.overflow = "hidden";
    el?.setAttribute("data-held", "");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      el?.removeAttribute("data-held");
      window.removeEventListener("keydown", onKey);
    };
  }, [open === null, close, step]); // eslint-disable-line react-hooks/exhaustive-deps

  // Entrance for the viewer, then a soft settle each time the picture changes.
  useEffect(() => {
    if (open === null || !box.current || prefersReducedMotion()) return;
    gsap.fromTo(box.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "rise" }); // site-check: allow (UI: opening the viewer)
    box.current.querySelector<HTMLButtonElement>("[data-close]")?.focus();
  }, [open === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open === null || !stageRef.current || prefersReducedMotion()) return;
    gsap.fromTo(stageRef.current, { scale: 0.965, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: "rise" }); // site-check: allow (UI: the next picture in the viewer)
  }, [open]);

  const current = open === null ? null : list[open];

  return (
    <>
      <div ref={wall} className="gw" role="group" aria-label="The gallery, scrolling. Hover, focus or use the pause button to hold it." data-paused={paused || undefined}>
        {/* Three columns from tablets up, two on phones; alternating directions, staggered phases. */}
        <div className="gw-cols gw-cols--3">
          {three.map((cells, i) => (
            <Column key={i} cells={cells} dir={i % 2 ? "up" : "down"} phase={[0.3, 0.04, 0.62][i]} onOpen={openAt} />
          ))}
        </div>
        <div className="gw-cols gw-cols--2">
          {two.map((cells, i) => (
            <Column key={i} cells={cells} dir={i % 2 ? "up" : "down"} phase={[0.3, 0.7][i]} onOpen={openAt} />
          ))}
        </div>
      </div>

      {/* Auto-moving content always has a visible pause (Clint 2026-12-04). */}
      <button type="button" className="gw-pause" onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Play the gallery wall" : "Pause the gallery wall"} title={paused ? "Play" : "Pause"}>
        {paused ? (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M8 5.5v13l10.5-6.5z" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z" />
          </svg>
        )}
      </button>

      {current && open !== null && (
        <div
          ref={box}
          role="dialog"
          aria-modal="true"
          aria-label={`${current.title}, ${open + 1} of ${list.length}`}
          className="on-dark fixed inset-0 z-[90] flex flex-col bg-ink text-stone"
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="shell flex h-[var(--nav-h)] shrink-0 items-center justify-between">
            <p className="t-small tnum" aria-live="polite">
              {open + 1} of {list.length}
            </p>
            <button type="button" data-close onClick={close} className="link t-small min-h-11">
              Close
            </button>
          </div>
          <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && close()}>
            <div ref={stageRef} key={current.src} className="pointer-events-none absolute inset-x-[var(--gutter)] inset-y-2 md:inset-x-[9vw]">
              <Pic src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" priority />
            </div>
            <button type="button" onClick={() => step(-1)} aria-label="Previous piece" className="absolute left-0 top-0 hidden h-full w-[9vw] cursor-w-resize place-items-center text-2xl transition-transform duration-600 ease-[var(--ease-rise)] hover:-translate-x-1 md:grid">
              ←
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next piece" className="absolute right-0 top-0 hidden h-full w-[9vw] cursor-e-resize place-items-center text-2xl transition-transform duration-600 ease-[var(--ease-rise)] hover:translate-x-1 md:grid">
              →
            </button>
          </div>
          <div className="shell flex shrink-0 flex-col items-center gap-3 py-5 text-center md:flex-row md:justify-between md:text-left">
            <p>
              <span className="t-name">{current.title}</span> <span className="t-small text-mist">· Photograph</span>
            </p>
            <div className="flex gap-8 md:hidden">
              <button type="button" onClick={() => step(-1)} className="link min-h-11">
                Previous
              </button>
              <button type="button" onClick={() => step(1)} className="link min-h-11">
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
