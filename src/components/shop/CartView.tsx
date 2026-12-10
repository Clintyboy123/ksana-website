"use client";
import Link from "next/link";
import { SIZES, type Size } from "@/content/products";
import { cart, useCart } from "@/lib/cart";
import { Qty } from "@/components/shop/Buy";
import { Pic } from "@/components/ui/Pic";
import { LogoMark } from "@/components/brand/Logo";
import { zar } from "@/lib/format";
import { useHydrated } from "@/lib/hydrated";

export function CartView() {
  const { rows, count, subtotal } = useCart();
  // The cart lives in the browser, so wait for it before deciding it is empty.
  const ready = useHydrated();

  if (!ready) return <p className="shell min-h-[40svh] text-center text-muted md:text-left">Loading your cart…</p>;

  if (rows.length === 0) {
    return (
      <div className="shell grid-12 items-center gap-y-[var(--block)]">
        <div className="col-span-12 text-center md:col-span-6 md:text-left">
          <p className="t-statement mx-auto max-w-[22ch] md:mx-0">Nothing in here yet. Four designs are waiting.</p>
          <Link href="/shop/" className="btn mt-[var(--stack-3)]">
            Explore the collection
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
        <div className="col-span-12 mx-auto w-[64%] md:col-span-4 md:col-start-8 md:mx-0 md:w-auto">
          <LogoMark className="mx-auto h-auto w-40 text-ink md:mx-0" />
        </div>
      </div>
    );
  }

  return (
    <div className="shell grid-12 items-start gap-y-[var(--block)]">
      <ul className="col-span-12 space-y-3 md:col-span-7" aria-label="Items in your cart">
        {rows.map((r) => (
          <li key={`${r.slug}-${r.size}`} className="grid grid-cols-[5.5rem_1fr] gap-4 bg-paper p-3 md:grid-cols-[7.5rem_1fr] md:gap-6 md:p-4">
            <Link href={`/shop/${r.slug}/`} className="card relative block aspect-[4/5] overflow-hidden" style={{ backgroundColor: r.product.field }} aria-label={r.product.name}>
              <Pic src={r.product.images[0].src} alt="" fill sizes="120px" className="object-cover object-top" />
            </Link>
            <div className="flex min-w-0 flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Link href={`/shop/${r.slug}/`} className="font-display text-[1.375rem] leading-tight tracking-[-0.02em]">
                    {r.product.name}
                  </Link>
                  <p className="t-small text-muted">
                    {r.product.colour} · {zar(r.product.price)} each
                  </p>
                </div>
                <p className="tnum shrink-0 font-semibold" aria-label={`Line total ${zar(r.lineTotal)}`}>
                  {zar(r.lineTotal)}
                </p>
              </div>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-end gap-3">
                  <label className="block">
                    <span className="sr-only">Size for {r.product.name}</span>
                    <select className="h-13 bg-stone px-3 font-semibold" value={r.size} onChange={(e) => cart.setSize(r.slug, r.size, e.target.value as Size)}>
                      {SIZES.map((s) => (
                        <option key={s} value={s} disabled={r.product.stock[s] <= 0}>
                          {s}
                          {r.product.stock[s] <= 0 ? " (sold out)" : ""}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="[&>div]:bg-stone">
                    <Qty value={r.qty} max={r.max} onChange={(n) => cart.setQty(r.slug, r.size, n)} label={`Quantity for ${r.product.name}`} />
                  </div>
                </div>
                <button type="button" className="link t-small min-h-11 text-earth-deep" onClick={() => cart.remove(r.slug, r.size)}>
                  Remove
                </button>
              </div>
              {r.qty >= r.max && <p className="t-small text-earth-deep">That is all we have in {r.size}.</p>}
            </div>
          </li>
        ))}
      </ul>

      <aside className="top-[calc(var(--nav-h)+1rem)] col-span-12 bg-ink p-6 text-stone md:sticky md:col-span-4 md:col-start-9 md:p-8 tex-light" aria-label="Order summary">
        <h2 className="font-display text-[1.75rem] leading-tight tracking-[-0.02em]">Summary</h2>
        <dl className="mt-[var(--stack-2)] space-y-3">
          <div className="flex justify-between gap-4">
            <dt>
              Subtotal ({count} {count === 1 ? "item" : "items"})
            </dt>
            <dd className="tnum font-semibold">{zar(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-mist">
            <dt>Delivery</dt>
            <dd>Chosen at checkout</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="tnum font-display text-[2.25rem] leading-none tracking-[-0.02em]">{zar(subtotal)}</dd>
          </div>
        </dl>
        <p className="t-small mt-2 text-mist">Prices in South African rand, VAT included.</p>
        <Link href="/checkout/" className="btn on-dark mt-[var(--stack-3)] w-full hover:!bg-paper hover:!text-ink">
          Proceed to checkout
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </Link>
        <p className="mt-4 text-center">
          <Link href="/shop/" className="link t-small">
            Keep looking
          </Link>
        </p>
      </aside>
    </div>
  );
}
