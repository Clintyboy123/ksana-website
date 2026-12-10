"use client";
/**
 * One scroll-animation pass per page. Markup opts in with data attributes, so
 * sections stay plain server components:
 *
 *   data-reveal            group: its [data-r] children rise in, staggered, once
 *   .split[data-split]     words or letters rise into place; "fill" inks in with the scroll (see <Split>)
 *   data-img-reveal        picture fades in and blurs into focus (no wipes)
 *   data-parallax="0.12"   element drifts against the scroll by that fraction
 *   data-drift             its first child (a wide row) slides sideways with the scroll
 *   .frame / .fan__p       (automatic) the photograph inside drifts against the scroll: parallax
 *   data-wipe              opens left to right with the scroll, like a line being written
 *   data-fill-scope        a fill statement inside it inks in across this element's scroll
 *   data-hold              skip here; the component runs its own timeline
 *
 * Nothing is hidden in CSS: initial states are set here, before first paint, so the
 * page is complete without scripts and under prefers-reduced-motion.
 */
import { useLayoutEffect, useRef } from "react";
import { gsap, ScrollTrigger, prefersReducedMotion, setupGsap } from "@/lib/gsap";
import { playSplit, prepSplit } from "@/lib/text-motion";

const useIso = typeof window === "undefined" ? () => {} : useLayoutEffect;

export function MotionRoot({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useIso(() => {
    setupGsap();
    if (!root.current || prefersReducedMotion()) return;
    let armSplits: (() => void) | null = null;
    const ctx = gsap.context(() => {
      const start = "top 86%";

      gsap.utils.toArray<HTMLElement>("[data-reveal]:not([data-hold])").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>("[data-r]");
        if (!items.length) return;
        gsap.set(items, { y: 40, autoAlpha: 0 }); // cards float up into place
        ScrollTrigger.create({
          trigger: group,
          start,
          once: true,
          onEnter: () => gsap.to(items, { y: 0, autoAlpha: 1, duration: 4, ease: "rise", stagger: 0.12, overwrite: true }),
        });
      });

      // Text already on screen when the page opens waits for the page curtain to lift, so its
      // entrance is seen rather than played underneath the curtain.
      const splits = gsap.utils.toArray<HTMLElement>(".split[data-split]:not([data-hold]):not([data-split='fill'])");
      splits.forEach((el) => prepSplit(el));
      const create = () => splits.forEach((el) => ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => playSplit(el) }));
      if (window.__ksanaRevealed) create();
      else {
        // Registered on this page's context, so the triggers are cleaned up with the page.
        armSplits = () => ctx.add(create);
        window.addEventListener("ksana:revealed", armSplits, { once: true });
      }

      // Statements ink in word by word, tied to the scroll so the reader sets the pace.
      gsap.utils.toArray<HTMLElement>(".split[data-split='fill']:not([data-hold])").forEach((el) => {
        const words = el.querySelectorAll<HTMLElement>(".w > span");
        prepSplit(el);
        const scope = el.closest<HTMLElement>("[data-fill-scope]");
        gsap.to(words, {
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          // Inside a pinned block, read across the whole pin; elsewhere, as the sentence crosses the screen.
          // data-fill-end on an ancestor sets when it is fully inked (e.g. "center 52%": by the time it sits mid-screen).
          scrollTrigger: scope
            ? { trigger: scope, start: "top 55%", end: "bottom 110%", scrub: 0.4 }
            : { trigger: el, start: el.closest<HTMLElement>("[data-fill-end]") ? "top 88%" : "top 82%", end: el.closest<HTMLElement>("[data-fill-end]")?.dataset.fillEnd ?? "bottom 45%", scrub: 0.4 },
        });
      });

      gsap.utils.toArray<HTMLElement>("[data-img-reveal]:not([data-hold])").forEach((el) => {
        // Pictures fade in and blur into focus (no wipes). Ones already on the first screen
        // settle within the hero's ~3 s; further down they take the full 4 s.
        const img = el.querySelector("img");
        const firstScreen = window.scrollY < 4 && el.getBoundingClientRect().top < window.innerHeight;
        const dur = firstScreen ? 2.6 : 4;
        gsap.set(el, { autoAlpha: 0 });
        if (img) gsap.set(img, { scale: 1.08, filter: "blur(14px)" });
        ScrollTrigger.create({
          trigger: el,
          start: "top 92%",
          once: true,
          onEnter: () => {
            // overwrite "auto", not true: true would also kill the frame's parallax tween.
            gsap.to(el, { autoAlpha: 1, duration: dur * 0.6, ease: "rise", overwrite: "auto" });
            if (img) gsap.to(img, { scale: 1, filter: "blur(0px)", duration: dur, ease: "rise", overwrite: "auto", clearProps: "filter,scale,transform" });
          },
        });
      });

      // A row wider than the screen drifts sideways with the scroll (gallery wall).
      gsap.utils.toArray<HTMLElement>("[data-drift]").forEach((el) => {
        const row = el.firstElementChild as HTMLElement | null;
        if (!row) return;
        const dist = () => Math.max(0, row.scrollWidth - window.innerWidth);
        gsap.fromTo(row, { x: 0 }, { x: () => -dist(), ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 15%", scrub: 0.8, invalidateOnRefresh: true } });
      });

      // The signature comes into focus as it enters the view (blur-in, 4 s; no wipes).
      gsap.utils.toArray<HTMLElement>("[data-wipe]").forEach((el) => {
        gsap.set(el, { autoAlpha: 0, filter: "blur(10px)", y: 20 });
        ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => gsap.to(el, { autoAlpha: 1, filter: "blur(0px)", y: 0, duration: 4, ease: "rise", clearProps: "filter" }) });
      });

      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = parseFloat(el.dataset.parallax || "0.1");
        gsap.fromTo(
          el,
          { yPercent: amount * 100 },
          { yPercent: -amount * 100, ease: "none", scrollTrigger: { trigger: el.parentElement || el, start: "top bottom", end: "bottom top", scrub: 0.6 } },
        );
      });

      // Parallax, site-wide: inside every photo frame (and every fan panel) the picture
      // drifts against the scroll, so photographs sit a layer behind the page. Done on a
      // CSS variable read by the image's own `translate`, so it never fights the reveal,
      // hover zoom or fan scale, which all use `transform`. Frames overscan 8% (CSS .px).
      gsap.utils.toArray<HTMLElement>(".frame:has(img[data-nimg='fill']), .fan__p").forEach((frame) => {
        if (frame.closest("[data-parallax]")) return; // already moving as a whole
        frame.classList.add("px");
        gsap.fromTo(frame, { "--py": "-6%" }, { "--py": "6%", ease: "none", scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: 0.6 } });
      });
    }, root);

    // Pictures and fonts arriving late change heights; keep trigger positions honest.
    const refresh = () => ScrollTrigger.refresh();
    const t = setTimeout(refresh, 600);
    window.addEventListener("load", refresh);
    return () => {
      clearTimeout(t);
      window.removeEventListener("load", refresh);
      if (armSplits) window.removeEventListener("ksana:revealed", armSplits);
      ctx.revert();
    };
  }, []);

  return <div ref={root}>{children}</div>;
}
