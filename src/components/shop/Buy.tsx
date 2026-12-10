"use client";
/** Size, quantity and Add to cart. Knows the stock per size and never lets the cart exceed it. */
import Link from "next/link";
import { useState } from "react";
import { SIZES, stockLabel, type Product, type Size } from "@/content/products";
import { cart, useCart } from "@/lib/cart";
import { cn } from "@/lib/format";

export function Qty({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex h-13 items-stretch overflow-hidden rounded-[var(--radius-button)] bg-paper" role="group" aria-label={label}>
      <button type="button" className="w-12 text-xl transition-colors hover:bg-sand disabled:text-clay" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="One fewer">
        −
      </button>
      <output className="tnum grid w-11 place-items-center font-semibold" aria-live="polite">
        {value}
      </output>
      <button type="button" className="w-12 text-xl transition-colors hover:bg-sand disabled:text-clay" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="One more">
        +
      </button>
    </div>
  );
}

export function Buy({ product: p }: { product: Product }) {
  const { rows } = useCart();
  const [size, setSize] = useState<Size | null>(null);
  const [qtyWanted, setQty] = useState(1);
  const [note, setNote] = useState<{ text: string; ok: boolean } | null>(null);
  const [needSize, setNeedSize] = useState(false);

  const inCart = (s: Size) => rows.find((r) => r.slug === p.slug && r.size === s)?.qty ?? 0;
  const left = size ? Math.max(0, p.stock[size] - inCart(size)) : 0;
  // Never offer more than is left in the chosen size.
  const qty = size ? Math.min(qtyWanted, Math.max(left, 1)) : qtyWanted;

  if (p.status === "coming-soon") {
    return (
      <div className="space-y-[var(--stack-2)]">
        <p className="bg-paper p-5">This piece is not on sale yet. Tell us you want one and we will write to you when it lands.</p>
        <Link href={`/contact/?topic=order&about=${encodeURIComponent(p.name)}`} className="btn w-full md:w-auto">
          Tell me when it lands
          <span className="arrow" aria-hidden="true">
            →
          </span>
        </Link>
      </div>
    );
  }

  const add = () => {
    if (!size) {
      setNeedSize(true);
      setNote({ text: "Choose a size first.", ok: false });
      return;
    }
    const r = cart.add(p.slug, size, qty);
    if (!r.ok) return setNote({ text: r.reason, ok: false });
    setNote({ text: r.capped ? `Added. That is all we have in ${size} (${r.qty} in your cart).` : `Added: ${qty} × ${p.name}, size ${size}.`, ok: true });
    setQty(1);
  };

  const stock = stockLabel(p, size ?? undefined);

  return (
    <div>
      <fieldset>
        <legend className="label flex w-full items-baseline justify-between">
          <span>Size</span>
          <span className={cn("font-normal", stock.tone === "ok" ? "text-muted" : "text-earth-deep")} aria-live="polite">
            {size ? stock.text : "Regular unisex fit"}
          </span>
        </legend>
        <div className={cn("grid grid-cols-6 gap-2 rounded-[var(--radius-button)]", needSize && !size && "outline outline-2 outline-offset-4 outline-earth")}>
          {SIZES.map((s) => {
            const out = p.stock[s] <= 0;
            const on = size === s;
            return (
              <label key={s} className={cn("relative grid h-13 cursor-pointer place-items-center rounded-[var(--radius-button)] text-[0.9375rem] font-semibold transition-colors duration-600", on ? "bg-ink text-paper" : "bg-paper hover:bg-sand", out && "cursor-not-allowed bg-transparent text-muted line-through hover:bg-transparent")}>
                <input
                  type="radio"
                  name="size"
                  value={s}
                  className="peer sr-only"
                  disabled={out}
                  checked={on}
                  onChange={() => {
                    setSize(s);
                    setNeedSize(false);
                    setNote(null);
                  }}
                  aria-label={out ? `${s}, sold out` : s}
                />
                <span className="peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4">{s}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-[var(--stack-2)] flex flex-wrap items-end gap-3">
        <div>
          <span className="label">Quantity</span>
          <Qty value={qty} max={size ? Math.max(left, 1) : 10} onChange={setQty} label="Quantity" />
        </div>
        <button type="button" onClick={add} className="btn h-13 flex-1" disabled={!!size && left <= 0}>
          {size && left <= 0 ? "All in your cart" : "Add to cart"}
        </button>
      </div>

      <p className={cn("mt-3 min-h-6 text-[0.9375rem] font-semibold", note?.ok ? "text-ink" : "text-earth-deep")} role="status">
        {note?.text}{" "}
        {note?.ok && (
          <Link href="/cart/" className="link">
            View cart
          </Link>
        )}
      </p>
    </div>
  );
}
