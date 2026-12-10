import type { Metadata } from "next";
import { ShopGrid } from "@/components/shop/ShopGrid";
import { Split } from "@/components/motion/Split";

export const metadata: Metadata = {
  title: "Shop",
  description:
    "Shop K-SANA T-shirts: original Khoi-San-inspired artwork printed on cotton. Sizes XS to XXL, prices in rand, delivery across South Africa.",
};

export default function Shop() {
  return (
    <>
      {/* Try the Look removed 2026-12-10 (Clint); archived in ksana-website-archive. */}
      <section className="pb-[var(--section)] pt-[calc(var(--nav-h)+var(--block))]">
        <div className="shell grid-12 items-end gap-y-[var(--stack-2)] pb-[var(--block)]">
          <Split
            as="h1"
            mode="write"
            className="t-display col-span-12 text-center md:col-span-8 md:text-left"
            text="The collection"
          />
          <p
            className="col-span-12 mx-auto max-w-[24rem] text-center md:col-span-4 md:mx-0 md:pb-4 md:text-left"
            data-reveal
          >
            <span data-r className="block">
              Wearable art, printed on cotton. Sizes XS to XXL, prices in rand,
              delivered anywhere in South Africa.
            </span>
          </p>
        </div>
        <ShopGrid />
      </section>
    </>
  );
}
