import type { Metadata } from "next";
import { CheckoutView } from "@/components/shop/CheckoutView";
import { Split } from "@/components/motion/Split";

export const metadata: Metadata = { title: "Checkout", description: "Send your K-SANA order.", robots: { index: false } };

export default function Checkout() {
  return (
    <section className="min-h-svh pb-[var(--section)] pt-[calc(var(--nav-h)+var(--block))]">
      <div className="shell pb-[var(--block)]">
        <Split as="h1" mode="write" className="t-display text-center md:text-left" text="Checkout" />
      </div>
      <CheckoutView />
    </section>
  );
}
