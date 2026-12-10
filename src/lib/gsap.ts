"use client";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";

let ready = false;
/** Register plugins once, in the browser only, and define the house easing curves. */
export function setupGsap() {
  if (ready || typeof window === "undefined") return gsap;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  // "rise": a long, soft landing for type and pictures. "glide": symmetrical, for page curtains.
  CustomEase.create("rise", "0.16, 1, 0.3, 1");
  CustomEase.create("glide", "0.16, 1, 0.3, 1"); // one curve everywhere (kept as an alias)
  gsap.defaults({ ease: "rise", duration: 4 }); // house rule: prominent motion runs 4s on one ease-out
  ScrollTrigger.config({ ignoreMobileResize: true });
  ready = true;
  return gsap;
}

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export { gsap, ScrollTrigger };
