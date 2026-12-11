"use client";
/**
 * Page change: a brush-painting reveal (Clint's reference recording, 2026-12-10). On an
 * internal link the old page freezes and the new page is painted over it with big
 * dry-brush strokes: one sweeps up from the bottom left, one runs through the middle, then
 * strokes fill the top, bottom and sides, with flaky edges and specks, in 1.8 s.
 *
 * Built on a view transition: the browser keeps a picture of the old page, and the live new
 * page shows through a mask stepping through 24 painted frames (globals.css, "Page change";
 * the frames come from tools/brush_reveal.py). Clicks reach the new page while it paints.
 * No cover, no logo. Browsers without view transitions, and reduced motion, change page
 * straight away. If the brush sprite hasn't loaded in time the new page fades in instead.
 *
 * Announces "ksana:revealed" so the new page can start its entrance as the paint lands.
 * Test hooks: html[data-brush] = land | port | fade while painting (ksana-tools/covercheck.mjs).
 */
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { prefersReducedMotion } from "@/lib/gsap";
import { asset, stripBase } from "@/lib/base";

declare global {
  interface Window {
    __ksanaRevealed?: boolean;
  }
}

const announce = () => {
  window.__ksanaRevealed = true;
  window.dispatchEvent(new Event("ksana:revealed"));
};

const SPRITE = { land: asset("/texture/brush-reveal-land.webp"), port: asset("/texture/brush-reveal-port.webp") } as const;
/** Screens narrower than this (width / height) get the portrait strokes. */
const PORTRAIT = 0.85;

/** Decode each sprite once; resolves true when the one asked for is ready. */
const sprites = new Map<string, Promise<boolean>>();
const loadSprite = (src: string) => {
  let p = sprites.get(src);
  if (!p) {
    const img = new Image();
    img.src = src;
    p = img.decode().then(
      () => true,
      () => false,
    );
    sprites.set(src, p);
  }
  return p;
};
const within = <T,>(p: Promise<T>, ms: number, fallback: T) =>
  Promise.race([p, new Promise<T>((r) => setTimeout(() => r(fallback), ms))]);

export function Transition() {
  const pathname = usePathname();
  const router = useRouter();
  const pending = useRef<(() => void) | null>(null);
  const busy = useRef(false);
  const first = useRef(true);

  // Once the page has settled: load the brush sprites (about 50 KB each) and prefetch every
  // internal page, so a page change never waits on the network while the old page is frozen
  // (phone menu links are hidden, so Next wouldn't prefetch them on its own).
  useEffect(() => {
    const load = () => {
      Object.values(SPRITE).forEach(loadSprite);
      const pages = new Set<string>();
      document.querySelectorAll<HTMLAnchorElement>("a[href^='/']").forEach((a) => {
        const u = new URL(a.href, window.location.href);
        if (u.origin === window.location.origin && !a.hasAttribute("download")) pages.add(stripBase(u.pathname));
      });
      pages.forEach((p) => router.prefetch(p));
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(load, 1500);
    return () => clearTimeout(t);
  }, [router]);

  // After each route change: let the view transition take its picture of the new page.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      // First load: wait for type so the headline never reflows mid-entrance (capped at 1.2 s).
      const fonts = document.fonts?.ready ?? Promise.resolve();
      within(fonts, 1200, undefined).then(announce);
      return;
    }
    const done = pending.current;
    if (done) {
      // The new page is in the DOM. (Not requestAnimationFrame: the browser holds frames
      // while a view transition waits for its update, so rAF would never fire.)
      pending.current = null;
      setTimeout(done, 0);
    } else announce(); // back/forward, reduced motion, no view transitions
  }, [pathname]);

  // Internal link clicks: paint the new page over the old one.
  useEffect(() => {
    const onClick = async (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname) return; // same page (hash links scroll natively)
      if (prefersReducedMotion() || typeof document.startViewTransition !== "function") return; // plain change
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      const root = document.documentElement;
      const shape = window.innerWidth / window.innerHeight < PORTRAIT ? "port" : "land";
      const ready = await within(loadSprite(SPRITE[shape]), 400, false);
      root.dataset.brush = ready ? shape : "fade";
      window.__ksanaRevealed = false;
      const href = stripBase(url.pathname) + url.search + url.hash;
      const t = document.startViewTransition(
        () =>
          new Promise<void>((resolve) => {
            pending.current = resolve;
            router.push(href);
            // Safety net: never hold the old picture longer than 2.5 s (resolving twice is harmless).
            setTimeout(() => {
              if (pending.current === resolve) pending.current = null;
              resolve();
            }, 2500);
          }),
      );
      // The new page's entrance starts as the first strokes land.
      t.ready.then(() => setTimeout(announce, 150), announce);
      t.finished.finally(() => {
        busy.current = false;
        delete root.dataset.brush;
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
