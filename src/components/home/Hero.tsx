"use client";
/**
 * The opening: "Rooted in history, / elevated in style." (HeroLine), blurring into focus,
 * centred over the Khoe-Khoen elder artwork, which fills the wall behind it as a live
 * dot-matrix at 10% (HeroDots): the history the line speaks of, there but quiet. The
 * action and the tagline sit just under the line. On scroll the artwork moves at half the
 * page's speed (parallax); nothing fades.
 * The line, the action and the tagline form one group centred on the screen (2026-12-11).
 */
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import { site } from "@/content/site";
import { HeroDots } from "@/components/home/HeroDots";
import { HeroLine } from "@/components/home/HeroLine";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";

const WALL_OPACITY = 0.1;

export function Hero() {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    setupGsap();
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const wall = q("[data-wall]");
      const line = q("[data-heroline]");
      gsap.set(wall, { autoAlpha: 0, filter: "blur(14px)", scale: 1.04 });
      gsap.set(line, { autoAlpha: 0, filter: "blur(18px)", scale: 1.03 });
      gsap.set(q("[data-h]"), { y: 24, autoAlpha: 0 });

      // Entrance, on cue from the page curtain: the wall and then the line blur into focus,
      // the action and the tagline rise in after; all settled within ~3 s (first-screen rule).
      const play = () => {
        gsap.to(wall, { autoAlpha: WALL_OPACITY, filter: "blur(0px)", scale: 1, duration: 2.8, ease: "rise", clearProps: "filter" });
        gsap.to(line, { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 2.6, ease: "rise", delay: 0.2, clearProps: "filter" });
        gsap.to(q("[data-h]"), { y: 0, autoAlpha: 1, duration: 2, ease: "rise", stagger: 0.12, delay: 0.3 });
      };
      if (window.__ksanaRevealed) play();
      else window.addEventListener("ksana:revealed", play, { once: true });

      // Parallax: as the page scrolls on, the artwork travels at about half the page's speed,
      // so it reads as a wall further back. It only moves; it never fades. (A wrapper takes
      // the scroll so it never fights the entrance tween on the wall itself.)
      gsap.to(q("[data-wall-px]"), { yPercent: 50, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom top", scrub: 0.6 } });
      return () => window.removeEventListener("ksana:revealed", play);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="relative h-svh min-h-[38rem] overflow-hidden" aria-label="K-SANA">
      {/* The wall: the artwork in dots, full view, at 10%. It sits under the header bar. */}
      <div data-wall-px className="absolute inset-x-0 bottom-0 top-[var(--nav-h)]">
        <div data-wall className="absolute inset-0" style={{ opacity: WALL_OPACITY }}>
          <HeroDots />
        </div>
      </div>

      {/* One centred group in the middle of the screen: the line, then the action and the
          tagline under it (Clint, 2026-12-11: "move the main text up to the middle"). */}
      <div className="shell relative z-10 flex h-full flex-col items-center justify-center py-[var(--nav-h)] text-center">
        <h1>
          <span className="sr-only">{site.headline}</span>
          <span className="t-display hero-line block">
            <HeroLine className="mx-auto" />
          </span>
        </h1>
        <div data-foot className="mt-[var(--stack-3)] flex flex-col items-center gap-[var(--stack-2)]">
          <Link href="#collection" data-h className="btn">
            Explore the collection
            <span className="arrow" aria-hidden="true">
              ↓
            </span>
          </Link>
          <p data-h className="t-body max-w-[19rem] text-balance text-muted md:max-w-[28rem]">
            {site.tagline} Khoi-San heritage, drawn by hand and printed on cotton.
          </p>
        </div>
      </div>
    </section>
  );
}
