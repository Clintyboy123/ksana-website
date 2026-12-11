import type { Metadata } from "next";
import Link from "next/link";
import { Split } from "@/components/motion/Split";
import { Heritage } from "@/components/about/Heritage";
import { site } from "@/content/site";
import { products } from "@/content/products";

export const metadata: Metadata = {
  title: "About",
  description: "The story behind K-SANA: Khoi-San heritage, storytelling, people and nature, and why we make wearable art.",
};

/**
 * About, set as a page of type: no pictures, so the words carry it. One centred column on
 * every screen (Clint, 2026-12-10: "center the text"), one rhythm (stack within a block, block
 * between blocks, section between sections), space alone for the pauses (no dividers: Clint, 2026-12-10). Every line
 * of text comes into focus word by word in a random order, quickly (Split mode "blur").
 */
/** A chapter: paragraphs, with one existing sentence pulled out as its statement line. */
type Chapter = { title: string; blocks: (string | { line: string })[] };

const chapters: Chapter[] = [
  {
    title: "The first people",
    blocks: [
      "The Khoi and the San are the first people of southern Africa. Herders and hunter-gatherers, they lived across this land for thousands of years before anyone drew a border on it.",
      "Their descendants are still here, in the Eastern Cape and far beyond it.",
      { line: "K-SANA was started in Gqeberha in 2023 to keep that fact in plain sight." },
    ],
  },
  {
    title: "A story told in pictures",
    blocks: [
      "The old stories were not kept in books. They were spoken, sung, danced, and painted on rock: who hunted what, where the rain came from, how to behave toward the animals that feed you.",
      "That is the tradition we work in.",
      { line: "Every K-SANA design is a small story with people in it: a family on a ridge, three walkers, a hunter at first light." },
    ],
  },
  {
    title: "People and nature",
    blocks: [
      "In the old paintings people are never alone. There is always an animal, a path, weather.",
      { line: "The Khoi-San understanding is that people belong to the land, not the other way round." },
      "We try to design the same way: figures small against big skies, colour taken from ochre, sand and stone, and nothing made that does not need to be.",
    ],
  },
  {
    title: "Appreciation, with respect",
    blocks: [
      "We want this culture celebrated, not borrowed. So we draw our own figures and signs instead of lifting them from sacred sites, we avoid imagery whose meaning is not ours to use, and we say plainly what is inspired by the past and what is new.",
      { line: "If you know this history better than we do and see something we should change, tell us. We will listen." },
    ],
  },
  {
    title: "Why a T-shirt",
    blocks: [
      "A T-shirt is the most public surface most of us own. It goes to work, to town, to the taxi rank. It starts conversations a gallery wall never will.",
      "So we treat each one as a print: illustrated as a piece of art first, then put on cotton.",
      { line: "You are not wearing a logo. You are carrying a picture of where we come from." },
    ],
  },
];

// Facts already stated elsewhere on the site (site.ts, the shop): nothing new is claimed here.
const facts = [
  { label: "Founded", value: String(site.founded) },
  { label: "Based in", value: "Gqeberha, Eastern Cape" },
  { label: "The collection", value: `${["One", "Two", "Three", "Four", "Five", "Six"][products.length - 1] ?? products.length} designs, XS to XXL` },
];

// One column for all running text (the H1, 1652 and the closing quote may break out of it).
const COL = "max-w-[34rem]";
const BODY = "text-[clamp(1rem,1.15vw,1.0625rem)] leading-[1.6]";
const LINE = "t-statement leading-[1.35] text-ink";

export default function About() {
  return (
    <>
      {/* Opening: the line, the statement, then the facts. */}
      <section className="pb-[var(--section)] pt-[calc(var(--nav-h)+var(--block))] text-center" aria-labelledby="about-h">
        <div className="shell flex flex-col items-center">
          {/* Phones wrap it to two lines; the script sits small in its line box, so 1.12 read as two
              separate lines (Clint 2026-12-11). 0.85 keeps it one phrase; one line from md up. */}
          <Split as="h1" mode="blur" id="about-h" className="brush t-display max-md:leading-[0.85]" text="A heritage you can wear." />
          <Split as="p" mode="blur" className={`${LINE} mt-[var(--block)] ${COL}`} text="K-SANA is contemporary apparel inspired by the Khoi-San: their stories, their art and their way of living with the land." />
          <dl className="mt-[var(--block)] grid w-full max-w-[48rem] grid-cols-1 gap-y-[var(--stack-3)] lg:grid-cols-3 lg:gap-x-[var(--gap)]">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="t-label">
                  <Split mode="blur" text={f.label} />
                </dt>
                <dd className="mt-[var(--stack-1)] font-display text-[1.125rem] leading-tight tracking-[-0.01em] lg:whitespace-nowrap">
                  <Split mode="blur" text={f.value} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* The people and the art the brand is inspired by (licensed stock, 2026-12-10). */}
      <Heritage col={COL} dek="t-body text-muted" />

      {/* Our roots: five beliefs, one after another down the centre. */}
      <section className="pb-[var(--section)] text-center" aria-labelledby="roots-h">
        <div className="shell flex flex-col items-center">
          <Split as="h2" mode="blur" id="roots-h" className="t-title" text="Our roots" />
          <Split as="p" mode="blur" className={`t-body mt-[var(--stack-1)] ${COL} text-muted`} text="Five things we believe, and try to show in the work." />
          <ol className="mt-[var(--block)] w-full">
            {chapters.map((c, i) => (
              <li key={c.title} className="flex flex-col items-center [&+&]:mt-[var(--section)]">
                <span className="t-label tnum" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <Split as="h3" mode="blur" className="mt-[var(--stack-1)] font-display text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.05] tracking-[-0.02em]" text={c.title} />
                {c.blocks.map((b) =>
                  typeof b === "string" ? (
                    <Split key={b.slice(0, 24)} as="p" mode="blur" className={`mt-[var(--stack-2)] ${COL} ${BODY}`} text={b} />
                  ) : (
                    <Split key={b.line.slice(0, 24)} as="p" mode="blur" className={`mt-[var(--stack-2)] ${COL} ${LINE}`} text={b.line} />
                  ),
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* The year on the work. */}
      <section className="on-dark bg-ink text-stone tex-light text-center" aria-labelledby="year-h">
        <div className="shell flex flex-col items-center pb-[var(--section)] pt-[var(--section)]">
          <h2 id="year-h" className="font-display text-[clamp(7rem,24vw,16rem)] leading-[0.8] tracking-[-0.05em]" data-parallax="0.06">
            <Split mode="blur" text="1652" />
          </h2>
          <div className={`mt-[var(--block)] ${COL} space-y-[var(--stack-2)]`}>
            <Split as="p" mode="blur" className={BODY} text="You will find this year on several of our pieces. It is when the Dutch East India Company landed at Table Bay, and when the written history of the Cape usually begins." />
            <Split as="p" mode="blur" className={BODY} text="The story of the Khoi and the San is far older than that date. We print the year small, under the work, to mark the point where the old story and the new one met." />
          </div>
        </div>
      </section>
      {/* In our own words, from the brand book: centred, the one thing on the screen. */}
      <section className="on-dark bg-slate text-paper tex-light" aria-label="What we want">
        {/* A hairline marks the pause between the year and the words, now that no photograph does. */}
        <blockquote className="shell flex flex-col items-center border-t border-white/15 py-[var(--section)] text-center">
          <Split as="p" mode="blur" className="t-statement max-w-[30ch] md:text-[clamp(1.75rem,2.6vw,2.5rem)] md:leading-[1.2]" text="We want a world where modern design lives in harmony with ancient wisdom, where cultures are celebrated rather than appropriated, and where people wear our work as a sign of respect." />
          <footer className="t-small mt-[var(--stack-2)] text-[#cfd3da]">
            <Split mode="blur" text="From the K-SANA brand book, 2023" />
          </footer>
          <div className="mt-[var(--stack-3)] flex flex-col items-center gap-[var(--stack-2)] sm:flex-row sm:gap-[var(--block)]" data-reveal>
            <Link data-r href="/shop/" className="btn">
              Shop the collection
              <span className="arrow" aria-hidden="true">
                →
              </span>
            </Link>
            <Link data-r href="/gallery/" className="link before:absolute before:-inset-x-2 before:-inset-y-3 before:content-['']">
              See the artwork
            </Link>
          </div>
        </blockquote>
      </section>
    </>
  );
}
