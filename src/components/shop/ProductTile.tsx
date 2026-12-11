import Link from "next/link";
import { stockLabel, type Product } from "@/content/products";
import { Pic } from "@/components/ui/Pic";
import { nw, zar } from "@/lib/format";

/**
 * A piece shown through its photographs: the cover photo, and on hover the next
 * photograph of it being worn comes up from below. No entrance animation: the cards
 * stand still from the start (Clint, 2026-12-11); hover stays.
 */
export function ProductTile({ product: p, sizes, priority = false, tall = false }: { product: Product; sizes: string; priority?: boolean; tall?: boolean }) {
  const main = p.images[0];
  const worn = p.images[1];
  const stock = stockLabel(p);
  return (
    <Link href={`/shop/${p.slug}/`} className="group block">
      <div className={`card relative overflow-hidden ${tall ? "aspect-[4/5] md:aspect-[5/6]" : "aspect-[4/5]"}`} style={{ backgroundColor: p.field }}>
        <Pic
          src={main.src}
          alt="" // the link is named by its visible text (name, price, line); the photo is decoration here
          fill
          priority={priority}
          sizes={sizes}
          className={main.fit !== "contain" ? "object-cover transition-transform duration-[1200ms] ease-[var(--ease-rise)] group-hover:scale-[1.08]" : "object-contain p-[7%] transition-transform duration-[900ms] ease-[var(--ease-rise)] group-hover:scale-[1.08]"}
        />
        {worn && (
          <div className="absolute inset-0 hidden translate-y-full transition-transform duration-[900ms] ease-[var(--ease-glide)] group-hover:translate-y-0 group-focus-visible:translate-y-0 md:block" aria-hidden="true" data-site-check-ignore="UI: the worn photo slides up on hover (0.9 s)">
            <Pic src={worn.src} alt="" fill sizes={sizes} className="object-cover object-top transition-transform duration-[1200ms] ease-[var(--ease-rise)] group-hover:scale-[1.08]" />
          </div>
        )}
        {stock.tone !== "ok" && <span className="t-small absolute left-0 top-0 bg-ink px-3 py-2 font-semibold text-paper">{stock.text}</span>}
      </div>
      <div className="mt-4 flex flex-col items-center gap-1 text-center md:flex-row md:items-baseline md:justify-between md:gap-6 md:text-left">
        <h3 className="font-display text-[clamp(1.375rem,1.9vw,1.875rem)] leading-tight tracking-[-0.02em]">{p.name}</h3>
        <p className="t-body tnum shrink-0 font-semibold">{zar(p.price)}</p>
      </div>
      <p className="t-small mt-1 text-center text-muted md:text-left">
        {nw(`${p.colour} · ${p.line}`)}
        <span className="sr-only">. {stock.text}</span>
      </p>
    </Link>
  );
}
