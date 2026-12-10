"use client";
/**
 * The type animations, shared by MotionRoot (scroll) and components with their own
 * timelines (hero, showcase panel). Everything moves on transform, opacity and a short
 * blur; nothing is hidden in CSS, so text is always there without scripts.
 */
import { gsap } from "@/lib/gsap";

/** Hide-state for a split element, set just before it animates in. */
export function prepSplit(el: Element) {
  const mode = (el as HTMLElement).dataset.split;
  if (mode === "chars") gsap.set(el.querySelectorAll(".c"), { yPercent: 112, rotate: 7, autoAlpha: 0, filter: "blur(10px)" });
  else if (mode === "write") gsap.set(el.querySelectorAll(".w > span"), { "--brush": "100%" });
  else if (mode === "fill") gsap.set(el.querySelectorAll(".w > span"), { opacity: 0.16 });
  else if (mode === "blur") gsap.set(el.querySelectorAll(".w > span"), { autoAlpha: 0, filter: "blur(10px)" });
  else gsap.set(el.querySelectorAll(".w > span"), { yPercent: 115 });
}

/**
 * Letters: rise from below the baseline, tilt upright and come into focus, a few
 * hundredths of a second apart. Words: rise out of their masks.
 */
export function playSplit(el: Element, opts: { delay?: number; stagger?: number; duration?: number } = {}) {
  const mode = (el as HTMLElement).dataset.split;
  if (mode === "chars") {
    const chars = el.querySelectorAll(".c");
    // Letters land a few hundredths apart; each takes 4s (house rule), so the line settles gently.
    const stagger = opts.stagger ?? Math.min(0.03, 0.9 / Math.max(chars.length, 1));
    return gsap.to(chars, {
      yPercent: 0,
      rotate: 0,
      autoAlpha: 1,
      filter: "blur(0px)",
      duration: opts.duration ?? 4,
      ease: "rise",
      stagger,
      delay: opts.delay ?? 0,
      overwrite: true,
      clearProps: "filter",
    });
  }
  if (mode === "blur") {
    // Words come into focus in a random order, quickly: each 0.8 s, the whole block within
    // ~0.7 s (less for short lines), so the text settles almost at once but never all together.
    const words = el.querySelectorAll(".w > span");
    return gsap.to(words, {
      autoAlpha: 1,
      filter: "blur(0px)",
      duration: opts.duration ?? 0.8,
      ease: "rise",
      stagger: { amount: Math.min(0.7, words.length * 0.035), from: "random" },
      delay: opts.delay ?? 0,
      overwrite: true,
      clearProps: "filter",
    });
  }
  if (mode === "write") {
    // Painted on: a brush stroke drags across each word, left to right, the next word
    // starting while the brush is still finishing the last.
    return gsap.to(el.querySelectorAll(".w > span"), { "--brush": "0%", duration: opts.duration ?? 4, ease: "rise", stagger: opts.stagger ?? 0.32, delay: opts.delay ?? 0, overwrite: true });
  }
  return gsap.to(el.querySelectorAll(".w > span"), { yPercent: 0, duration: opts.duration ?? 4, ease: "rise", stagger: opts.stagger ?? 0.08, delay: opts.delay ?? 0, overwrite: true });
}

/** Letters leave upward and soften: used when a heading is replaced by another. */
export function leaveSplit(el: Element, opts: { duration?: number } = {}) {
  const mode = (el as HTMLElement).dataset.split;
  const targets = mode === "chars" ? el.querySelectorAll(".c") : el.querySelectorAll(".w > span");
  return gsap.to(targets, { yPercent: -60, autoAlpha: 0, filter: "blur(8px)", duration: opts.duration ?? 0.6, ease: "rise", stagger: 0.012, overwrite: true }); // site-check: allow (UI: a heading being replaced)
}
