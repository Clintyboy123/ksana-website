import { Pic } from "@/components/ui/Pic";
import { Split } from "@/components/motion/Split";
import { heritage, type HeritagePhoto } from "@/content/heritage";

/*
 * About gallery: the San in the Kalahari and the paintings in the Cederberg.
 * Phone and tablet: two columns (wide photos span both, the two portrait ones sit side by
 * side, so the gallery stays about one screen on a phone). Desktop: a 12-column
 * grid of two equal rows: wide 8 cols over row 1, tall 4 cols over both rows, two small
 * 4-col frames on row 2. Photos blur into focus (data-img-reveal) and zoom on hover.
 */
const PLACE: Record<HeritagePhoto["layout"], { box: string; sizes: string }> = {
  wide: { box: "col-span-2 aspect-[3/2] lg:col-span-8 lg:row-start-1", sizes: "(min-width:1024px) 62vw, 100vw" },
  tall: { box: "aspect-[4/5] lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-1", sizes: "(min-width:1024px) 31vw, 50vw" },
  "small-a": { box: "aspect-[4/5] lg:col-span-4 lg:row-start-2", sizes: "(min-width:1024px) 31vw, 50vw" },
  "small-b": { box: "col-span-2 aspect-[16/9] lg:col-span-4 lg:row-start-2", sizes: "(min-width:1024px) 31vw, 100vw" },
};

/** `col` and `dek` are the About page's text column and section-intro style, so this
 *  section opens exactly like "Our roots". */
export function Heritage({ col, dek }: { col: string; dek: string }) {
  return (
    <section className="pb-[var(--section)] text-center" aria-labelledby="people-h">
      <div className="shell flex flex-col items-center">
        <Split as="h2" mode="blur" id="people-h" className="t-title" text="Where it comes from" />
        <Split as="p" mode="blur" className={`mt-[var(--stack-1)] ${col} ${dek}`} text="The San in the Kalahari, and the paintings their ancestors left on the rocks of the Cederberg." />
        <ul className="mt-[var(--block)] grid w-full grid-cols-2 gap-[var(--gap)] lg:grid-cols-12 lg:grid-rows-[repeat(2,clamp(15rem,24vw,24rem))]">
          {heritage.map((p) => (
            <li key={p.src} className={`group card frame relative lg:aspect-auto ${PLACE[p.layout].box}`} data-img-reveal>
              <Pic
                src={p.src}
                alt={p.alt}
                fill
                sizes={PLACE[p.layout].sizes}
                style={{ objectPosition: p.focus }}
                className="object-cover transition-transform duration-[1200ms] ease-[var(--ease-rise)] group-hover:scale-[1.08]"
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
