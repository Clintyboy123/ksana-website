import { products } from "@/content/products";
import { ProductTile } from "@/components/shop/ProductTile";
import { cn } from "@/lib/format";

/** Two rows of the 12-column grid, wide then narrow, narrow then wide, the second of each pair hung lower. */
const pattern = ["md:col-span-7", "md:col-span-5 md:mt-[9vw]", "md:col-span-5", "md:col-span-7 md:mt-[6vw]"];

export function ShopGrid() {
  return (
    <ul className="shell grid grid-cols-1 items-start gap-x-[var(--gap)] gap-y-[calc(var(--gap)*3)] md:grid-cols-12">
      {products.map((p, i) => (
        <li key={p.slug} className={cn("mx-auto w-full max-w-[30rem] md:mx-0 md:max-w-none", pattern[i % pattern.length])}>
          <ProductTile product={p} priority={i < 2} tall={i % 4 === 0 || i % 4 === 3} sizes="(min-width: 768px) 58vw, 100vw" />
        </li>
      ))}
    </ul>
  );
}
