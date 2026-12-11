import { Split } from "@/components/motion/Split";

/**
 * One sentence, alone on the ground between the brand line and the story. It inks in
 * word by word as it crosses the screen, so the reader sets the pace.
 */
export function Intro() {
  return (
    // Big and centred (Clint, 2026-12-10: "bigger and move up to the center", then "move this
    // upper"): the site's one section gap above and below, not a whole screen; it finishes
    // inking as it reaches the middle of the screen.
    <section className="py-[var(--section)]" id="intro" aria-label="What K-SANA is" data-fill-end="center 52%">
      <div className="shell w-full">
        <Split as="p" mode="fill" className="t-statement mx-auto max-w-[20ch] text-center text-[1.5rem] md:text-[clamp(1.75rem,1rem+2.6vw,3.25rem)] leading-[1.18] md:max-w-[24ch]" text="K-SANA turns Khoi-San heritage into something you can wear: old stories, drawn by hand, carried on cotton instead of stone." />
      </div>
    </section>
  );
}
