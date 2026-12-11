"use client";
/**
 * Where the work comes from, then the four designs as a fan of photographs: one panel
 * stands open, the rest wait as slim strips with their names on the spine. Hover, focus
 * or tap a strip and it opens while the others close (desktop: side by side; phones:
 * stacked, so every strip is still a comfortable tap target).
 */
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { Pic } from "@/components/ui/Pic";
import { Split } from "@/components/motion/Split";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";

const panels = [
  { src: "/photos/hunter-02", name: "Hunter Gatherer", note: "Black, white print", href: "/shop/hunter-gatherer/", alt: "Woman in the Hunter Gatherer tee reaching toward the camera", pos: "50% 30%" },
  { src: "/photos/culture-01", name: "Khoi Culture", note: "White, colour print", href: "/shop/khoi-culture/", alt: "Man in the Khoi Culture tee, hands folded", pos: "50% 30%" },
  { src: "/photos/people-02", name: "Khoe-Khoen", note: "Olive Green, white print", href: "/shop/khoe-khoen/", alt: "Woman in the olive green Khoe-Khoen tee, seated on a stool", pos: "50% 32%" },
  { src: "/photos/dusk-01", name: "Family at Dusk", note: "White, colour print", href: "/shop/family-at-dusk/", alt: "Man in the Family at Dusk tee, looking down", pos: "50% 30%" },
  { src: "/photos/duo-05", name: "Worn together", note: "Khoi Culture and Family at Dusk", href: "/shop/", alt: "Two people in the Khoi Culture and Family at Dusk tees", pos: "50% 28%" },
];

const scrim = { maskImage: "linear-gradient(to top, black, transparent)" }; // taste-skill-ignore: neutral scrim over a photograph so the label reads

export function Story() {
  const [active, setActive] = useState(0);
  const fan = useRef<HTMLUListElement>(null);

  // Entrance: the panels float up into place one after another while each photograph
  // blurs into focus (4s, house ease).
  useLayoutEffect(() => {
    setupGsap();
    const el = fan.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLElement>(".fan__p", el);
      const imgs = gsap.utils.toArray<HTMLElement>(".fan__img img", el);
      gsap.set(items, { y: 80, autoAlpha: 0 });
      gsap.set(imgs, { filter: "blur(16px)" });
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } })
        .to(items, { y: 0, autoAlpha: 1, duration: 4, ease: "rise", stagger: 0.12 }, 0)
        .to(imgs, { filter: "blur(0px)", duration: 4.5, ease: "rise", stagger: 0.12, clearProps: "filter" }, 0);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section className="on-dark bg-ink text-stone tex-light" aria-labelledby="story-h">
      <div className="shell grid-12 gap-y-[var(--block)] py-[var(--section)]">
        {/* Centred on every screen, the heading on top (Clint, 2026-12-10). */}
        <div className="col-span-12 text-center">
          <Split as="h2" id="story-h" className="t-title" text="Painted before it was written." />
        </div>
        <div className="col-span-12 mx-auto max-w-[34rem] space-y-[var(--stack-2)] text-center" data-reveal>
          <p data-r>
            Long before anyone wrote southern Africa down, the Khoi and the San painted it. Hunts, dances, animals and journeys, set on rock in red and yellow ochre, charcoal and white clay. Some of those paintings are thousands of years old and still clear.
          </p>
          <p data-r>
            K-SANA starts there. We do not copy the old panels. We draw new work in their spirit: people in silhouette, a line that shows the hand, colour taken from the ground. Then we put it where people will see it every day.
          </p>
          <p data-r className="pt-2">
            <Link href="/about/" className="link before:absolute before:-inset-x-2 before:-inset-y-3 before:content-['']">
              Read our story
            </Link>
          </p>
        </div>

        <ul ref={fan} className="fan col-span-12" aria-label="The four designs, worn">
          {panels.map((p, i) => {
            const open = active === i;
            return (
              <li key={p.src} className="fan__p" data-open={open || undefined} onMouseEnter={() => setActive(i)}>
                <span className="fan__img">
                  <Pic src={p.src} alt={p.alt} fill sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" style={{ objectPosition: p.pos }} />
                </span>
                <span className="fan__scrim" style={scrim} aria-hidden="true" />

                {/* Closed: the name on the spine. The whole strip is the button. */}
                <button type="button" className="fan__btn" onClick={() => setActive(i)} onFocus={() => setActive(i)} aria-expanded={open} aria-label={`${p.name}: show photograph`}>
                  <span className="fan__spine t-label" aria-hidden="true">
                    {p.name}
                  </span>
                </button>

                {/* Open: name, note and a way to the tee. */}
                <div className="fan__cap" aria-hidden={!open}>
                  <div className="fan__name">
                    <p className="t-statement text-paper">{p.name}</p>
                    <p className="t-small mt-1 text-paper/75">{p.note}</p>
                  </div>
                  <div className="fan__meta">
                    <span className="fan__no">{String(i + 1).padStart(2, "0")}</span>
                    <Link href={p.href} className="link t-small text-paper" tabIndex={open ? 0 : -1}>
                      {p.href === "/shop/" ? "Shop the tees" : "View the tee"}
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
