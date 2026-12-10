"use client";
/** Product pictures: one large frame on the piece's ground colour, thumbnails to change it. */
import { useRef, useState } from "react";
import type { Product } from "@/content/products";
import { Pic } from "@/components/ui/Pic";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";
import { cn } from "@/lib/format";

export function ProductGallery({ product: p }: { product: Product }) {
  const [i, setI] = useState(0);
  const frame = useRef<HTMLDivElement>(null);
  const pick = (k: number) => {
    if (k === i) return;
    setI(k);
    if (prefersReducedMotion() || !frame.current) return;
    setupGsap();
    requestAnimationFrame(() => {
      const el = frame.current?.querySelector(`[data-k="${k}"]`);
      // Picking a view: the new picture blurs into focus (UI feedback, 0.9 s; no wipes).
      if (el) gsap.fromTo(el, { autoAlpha: 0, filter: "blur(12px)", scale: 1.04 }, { autoAlpha: 1, filter: "blur(0px)", scale: 1, duration: 0.9, ease: "rise", clearProps: "filter" }); // site-check: allow (UI: picking a product view)
    });
  };
  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <div ref={frame} className="card relative aspect-[4/5] flex-1 overflow-hidden" style={{ backgroundColor: p.field }}>
        {p.images.map((img, k) => (
          <div key={img.src} data-k={k} className={cn("absolute inset-0", k === i ? "z-10" : "z-0 opacity-0")} aria-hidden={k !== i}>
            <Pic src={img.src} alt={img.alt} fill priority={k === 0} sizes="(min-width: 768px) 52vw, 100vw" className={img.fit === "contain" ? "object-contain p-[5%]" : img.fit === "cover" ? "object-cover" : "object-cover object-top"} />
          </div>
        ))}
      </div>
      {p.images.length > 1 && (
        <ul className="flex justify-center gap-2 md:w-20 md:flex-col md:justify-start" aria-label="Product pictures">
          {p.images.map((img, k) => (
            <li key={img.src} className="w-14 md:w-auto">
              <button type="button" onClick={() => pick(k)} aria-label={`Show: ${img.alt}`} aria-pressed={k === i} className={cn("card relative block aspect-[4/5] w-full overflow-hidden transition-[outline-color] duration-600", k === i ? "outline outline-[3px] -outline-offset-[3px] outline-ink" : "hover:outline hover:outline-[3px] hover:-outline-offset-[3px] hover:outline-clay")} style={{ backgroundColor: p.field }}>
                <Pic src={img.src} alt="" fill sizes="80px" className={img.fit === "contain" ? "object-contain p-1" : "object-cover object-top"} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
