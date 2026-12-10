import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories, getProduct, products, related, stockLabel } from "@/content/products";
import { site } from "@/content/site";
import { Buy } from "@/components/shop/Buy";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { ProductTile } from "@/components/shop/ProductTile";
import { Pic } from "@/components/ui/Pic";
import { Split } from "@/components/motion/Split";
import { nw, zar } from "@/lib/format";

export const dynamicParams = false;
export const generateStaticParams = () => products.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProduct((await params).slug);
  if (!p) return {};
  return { title: `${p.name}, ${p.colour}`, description: `${p.line} ${zar(p.price)}. ${p.story[0]}` };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProduct((await params).slug);
  if (!p) notFound();
  const cat = categories.find((c) => c.id === p.category)!;
  const stock = stockLabel(p);
  const more = related(p);
  const worn = p.images[1] ?? p.images[0];

  // Structured data so search engines can show price and availability.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `K-SANA ${p.name}`,
    description: p.story.join(" "),
    brand: { "@type": "Brand", name: site.name },
    color: p.colour,
    offers: {
      "@type": "Offer",
      priceCurrency: "ZAR",
      price: p.price,
      availability: p.status === "coming-soon" ? "https://schema.org/PreOrder" : stock.tone === "out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
      url: `${site.url}/shop/${p.slug}/`,
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="pb-[var(--section)] pt-[calc(var(--nav-h)+1.5rem)]">
        <div className="shell">
          <p className="mb-6 text-center md:hidden">
            <Link href="/shop/" className="link t-small">
              ← Back to the shop
            </Link>
          </p>
          <nav aria-label="Breadcrumb" className="t-small mb-6 hidden text-center text-muted md:block md:text-left">
            <Link href="/shop/" className="link text-ink">
              Shop
            </Link>{" "}
            /{" "}
            <Link href={`/shop/?category=${p.category}`} className="link text-ink">
              {cat.label}
            </Link>{" "}
            / {p.name}
          </nav>
          <div className="grid-12 items-start gap-y-[var(--block)]">
            <div className="col-span-12 md:col-span-7">
              <ProductGallery product={p} />
            </div>
            <div className="top-[calc(var(--nav-h)+1rem)] col-span-12 text-center md:sticky md:col-span-4 md:col-start-9 md:text-left">
              <Split as="h1" mode="write" className="t-title" text={p.name} />
              <div data-reveal>
                <p data-r className="mt-[var(--stack-2)] flex flex-col items-center gap-1 md:flex-row md:flex-wrap md:items-baseline md:justify-start md:gap-x-4">
                  <span className="tnum font-display text-[clamp(1.75rem,2.4vw,2.25rem)] tracking-[-0.02em]">{zar(p.price)}</span>
                  <span className="t-small text-muted">VAT included · {p.colour}</span>
                </p>
                <p data-r className="t-small mt-1 font-semibold">
                  {stock.text}
                </p>
                <p data-r className="mx-auto mt-[var(--stack-2)] max-w-[30rem] md:mx-0">
                  {nw(p.story[0])}
                </p>
                <div data-r className="mt-[var(--stack-3)] text-left">
                  <Buy product={p} />
                </div>
                <ul data-r className="t-small mt-[var(--stack-2)] space-y-1.5 text-muted">
                  {p.details.map((d) => (
                    <li key={d}>{nw(d)}</li>
                  ))}
                  {p.status === "available" && <li>Delivery anywhere in South Africa, or collect in Gqeberha</li>}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* The story behind the print, beside a photograph of the tee being worn. */}
      <section className="on-dark bg-ink text-stone tex-light" aria-labelledby="story-h">
        <div className="shell grid-12 items-center gap-y-[var(--block)] py-[var(--section)]">
          <div className="col-span-12 mx-auto w-[82%] md:col-span-6 md:mx-0 md:w-auto">
            <div className="frame card aspect-[4/5]" data-img-reveal>
              <Pic src={worn.src} alt={worn.alt} fill sizes="(min-width: 768px) 44vw, 82vw" className="object-cover object-top" />
            </div>
          </div>
          <div className="col-span-12 text-center md:col-span-5 md:col-start-8 md:text-left">
            <Split as="h2" id="story-h" className="t-title" text="The story" />
            <div className="mx-auto mt-[var(--stack-2)] max-w-[30rem] space-y-[var(--stack-2)] md:mx-0" data-reveal>
              {p.story.slice(1).map((t) => (
                <p key={t.slice(0, 24)} data-r>
                  {nw(t)}
                </p>
              ))}
              <p data-r className="pt-2">
                <Link href="/gallery/" className="link">
                  More from the shoot
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="more-h">
        <div className="shell">
          <Split as="h2" id="more-h" className="t-title text-center md:text-left" text="More from the wall" />
          <ul className="mt-[var(--block)] grid grid-cols-1 items-start gap-x-[var(--gap)] gap-y-[calc(var(--gap)*3)] md:grid-cols-3">
            {more.map((m, i) => (
              <li key={m.slug} className={`mx-auto w-full max-w-[30rem] md:mx-0 md:max-w-none ${i === 1 ? "md:mt-[5vw]" : ""}`}>
                <ProductTile product={m} sizes="(min-width: 768px) 32vw, 100vw" />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
