import type { Metadata } from "next";
import { CartView } from "@/components/shop/CartView";
import { Split } from "@/components/motion/Split";

export const metadata: Metadata = { title: "Cart", description: "Your K-SANA cart.", robots: { index: false } };

export default function Cart() {
  return (
    <section className="min-h-svh pb-[var(--section)] pt-[calc(var(--nav-h)+var(--block))]">
      <div className="shell pb-[var(--block)]">
        <Split as="h1" mode="write" className="t-display text-center md:text-left" text="Your cart" />
      </div>
      <CartView />
    </section>
  );
}
