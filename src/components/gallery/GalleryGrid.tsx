"use client";
/**
 * The gallery as image cards (Clint, 2026-12-11: "just give me image cards"). One grid:
 * portrait cards 4:5, landscape shots two cards wide. Cards float up and blur into focus
 * as they scroll in (4 s on the house curve; the first screen settles within ~3 s, after
 * the page change). Hover zooms the picture (×1.08, 1.2 s). Any card opens full screen
 * (arrow keys, swipe, Escape). The old moving wall is archived in
 * ksana-website-archive/2026-12-11-gallery-wall.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { gallery } from "@/content/gallery";
import { Pic } from "@/components/ui/Pic";
import { gsap, ScrollTrigger, prefersReducedMotion, setupGsap } from "@/lib/gsap";

export function GalleryGrid() {
  const list = gallery;
  const grid = useRef<HTMLUListElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const touch = useRef<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);

  // Entrance: cards float up and their pictures blur into focus, batched as they scroll in.
  useEffect(() => {
    setupGsap();
    const el = grid.current;
    if (!el || prefersReducedMotion()) return;
    let arm: (() => void) | null = null;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".gg-item", el);
      const imgs = (b: Element[]) => b.map((i) => i.querySelector("img")).filter(Boolean) as HTMLImageElement[];
      gsap.set(items, { y: 40, autoAlpha: 0 });
      gsap.set(imgs(items), { scale: 1.08, filter: "blur(14px)" });
      const start = () =>
        ScrollTrigger.batch(items, {
          start: "top 94%",
          once: true,
          onEnter: (batch) => {
            const first = window.scrollY < 4;
            const dur = first ? 2.6 : 4;
            gsap.to(batch, { y: 0, autoAlpha: 1, duration: dur, ease: "rise", stagger: 0.12, overwrite: true });
            gsap.to(imgs(batch), { scale: 1, filter: "blur(0px)", duration: dur, ease: "rise", stagger: 0.12, overwrite: true, clearProps: "filter,scale,transform" });
          },
        });
      if (window.__ksanaRevealed) start();
      else {
        arm = () => ctx.add(start);
        window.addEventListener("ksana:revealed", arm, { once: true });
      }
    }, el);
    return () => {
      if (arm) window.removeEventListener("ksana:revealed", arm);
      ctx.revert();
    };
  }, []);

  const openAt = (i: number) => {
    opener.current = document.activeElement as HTMLElement;
    setOpen(i);
  };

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
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open === null, close, step]); // eslint-disable-line react-hooks/exhaustive-deps

  // The viewer fades in, then each new picture settles softly.
  useEffect(() => {
    if (open === null || !box.current) return;
    box.current.querySelector<HTMLButtonElement>("[data-close]")?.focus();
    if (prefersReducedMotion()) return;
    gsap.fromTo(box.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: "rise" }); // site-check: allow (UI: opening the viewer)
  }, [open === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open === null || !stageRef.current || prefersReducedMotion()) return;
    gsap.fromTo(stageRef.current, { scale: 0.965, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.7, ease: "rise" }); // site-check: allow (UI: the next picture in the viewer)
  }, [open]);

  const current = open === null ? null : list[open];

  return (
    <>
      <div className="gg-wrap">
        <ul ref={grid} className="gg" data-hold>
          {list.map((item, i) => (
            <li key={item.src} className={item.wide ? "gg-item gg-item--wide" : "gg-item"}>
              <button
                type="button"
                className="gg-card"
                data-site-check-ignore="UI: hover zoom (1.2 s) on the card under the pointer"
                onClick={() => openAt(i)}
                aria-label={`${item.alt}. Open full screen`}
              >
                <Pic
                  src={item.src}
                  alt=""
                  fill
                  priority={i < 3}
                  sizes={item.wide ? "(min-width: 1024px) 46vw, (min-width: 768px) 62vw, 96vw" : "(min-width: 1024px) 23vw, (min-width: 768px) 31vw, 48vw"}
                  className="object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>

      {current && open !== null && (
        <div
          ref={box}
          role="dialog"
          aria-modal="true"
          aria-label={`Photograph ${open + 1} of ${list.length}`}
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
            <button type="button" onClick={() => step(-1)} aria-label="Previous photograph" className="absolute left-0 top-0 hidden h-full w-[9vw] cursor-w-resize place-items-center text-2xl transition-transform duration-600 ease-[var(--ease-rise)] hover:-translate-x-1 md:grid">
              ←
            </button>
            <button type="button" onClick={() => step(1)} aria-label="Next photograph" className="absolute right-0 top-0 hidden h-full w-[9vw] cursor-e-resize place-items-center text-2xl transition-transform duration-600 ease-[var(--ease-rise)] hover:translate-x-1 md:grid">
              →
            </button>
          </div>
          <div className="shell flex shrink-0 justify-center gap-8 py-5 md:hidden">
            <button type="button" onClick={() => step(-1)} className="link min-h-11">
              Previous
            </button>
            <button type="button" onClick={() => step(1)} className="link min-h-11">
              Next
            </button>
          </div>
          <div className="hidden h-[var(--stack-3)] shrink-0 md:block" aria-hidden="true" />
        </div>
      )}
    </>
  );
}
