"use client";
/**
 * Checkout without a payment gateway: collect delivery details, show the full total,
 * then hand a complete order to WhatsApp or email. Nothing here pretends to take money.
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useHydrated } from "@/lib/hydrated";
import { cart, useCart } from "@/lib/cart";
import { PROVINCES, activeProvider, buildOrder, deliveryOptions, type Customer, type Order, type PaymentStart } from "@/lib/checkout";
import { site } from "@/content/site";
import { zar, cn } from "@/lib/format";

const blank: Customer = { name: "", email: "", phone: "", address1: "", suburb: "", city: "", province: "Eastern Cape", postcode: "", note: "" };
const DRAFT = "ksana-checkout-v1";

type Draft = { c: Customer; deliveryId: string };

/** What the visitor typed earlier in this tab (kept if they step back to the cart). */
function readDraft(): Draft {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    return {
      c: { ...blank, ...(d?.c ?? {}) },
      deliveryId: deliveryOptions.some((o) => o.id === d?.deliveryId) ? d.deliveryId : deliveryOptions[0].id,
    };
  } catch {
    return { c: blank, deliveryId: deliveryOptions[0].id };
  }
}

export function CheckoutView() {
  const hydrated = useHydrated();
  if (!hydrated) return <p className="shell min-h-[40svh] text-center text-muted md:text-left">Loading…</p>;
  return <Checkout initial={readDraft()} />;
}

function Checkout({ initial }: { initial: Draft }) {
  const { rows, subtotal } = useCart();
  const router = useRouter();
  const [c, setC] = useState<Customer>(initial.c);
  const [deliveryId, setDeliveryId] = useState(initial.deliveryId);
  const [errors, setErrors] = useState<Partial<Record<keyof Customer, string>>>({});
  const [sent, setSent] = useState<{ order: Order; links: Extract<PaymentStart, { kind: "message" }> } | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify({ c, deliveryId }));
    } catch {}
  }, [c, deliveryId]);

  const delivery = useMemo(() => deliveryOptions.find((o) => o.id === deliveryId)!, [deliveryId]);
  const total = subtotal + delivery.fee;
  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setC((v) => ({ ...v, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e: Partial<Record<keyof Customer, string>> = {};
    if (c.name.trim().length < 2) e.name = "Please give your name.";
    if (!/^\S+@\S+\.\S+$/.test(c.email.trim())) e.email = "That email address does not look right.";
    if (c.phone.replace(/\D/g, "").length < 9) e.phone = "Please give a phone number we can reach you on.";
    if (delivery.needsAddress) {
      if (c.address1.trim().length < 4) e.address1 = "Please give a street address.";
      if (c.city.trim().length < 2) e.city = "Please give a town or city.";
      if (!/^\d{4}$/.test(c.postcode.trim())) e.postcode = "South African postal codes have four digits.";
    }
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return !first;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    const order = buildOrder(rows, delivery, c);
    const start = await activeProvider.start(order);
    if (start.kind === "redirect") {
      window.location.href = start.url;
      return;
    }
    setSent({ order, links: start });
    window.scrollTo({ top: 0 });
  };

  if (sent) {
    return (
      <div className="shell grid-12 gap-y-[var(--block)]">
        <div className="col-span-12 text-center md:col-span-7 md:text-left">
          <p className="t-statement mx-auto max-w-[24ch] md:mx-0">Your order {sent.order.reference} is ready to send.</p>
          <p className="mx-auto mt-[var(--stack-2)] max-w-[34rem] md:mx-0">
            Online card payment is not switched on yet. Send the order to us with one of the buttons below. We confirm stock and reply with the total of {zar(sent.order.total)} and how to pay. Nothing is charged on this site.
          </p>
          <div className="mt-[var(--stack-3)] flex flex-col items-center gap-3 sm:flex-row md:justify-start">
            <a className="btn" href={sent.links.whatsapp} target="_blank" rel="noreferrer">
              Send by WhatsApp
            </a>
            <a className="btn btn-ink" href={sent.links.mailto}>
              Send by email
            </a>
          </div>
          <p className="t-small mt-[var(--stack-3)] text-muted">
            Sent it?{" "}
            <button
              type="button"
              className="link text-ink"
              onClick={() => {
                cart.clear();
                sessionStorage.removeItem(DRAFT);
                router.push("/shop/");
              }}
            >
              Empty my cart and go back to the shop
            </button>
            {" · "}
            <button type="button" className="link text-ink" onClick={() => setSent(null)}>
              Change something
            </button>
          </p>
        </div>
        <pre className="col-span-12 whitespace-pre-wrap bg-paper p-6 font-sans text-[0.9375rem] leading-relaxed md:col-span-4 md:col-start-9" aria-label="The order as it will be sent">
          {/* Shown exactly as it will be sent, so there are no surprises. */}
          {decodeURIComponent(sent.links.whatsapp.split("text=")[1] ?? "")}
        </pre>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="shell text-center md:text-left">
        <p className="t-statement mx-auto max-w-[22ch] md:mx-0">Your cart is empty, so there is nothing to check out.</p>
        <Link href="/shop/" className="btn mt-[var(--stack-3)]">
          Explore the collection
        </Link>
      </div>
    );
  }

  const F = ({ k, label, type = "text", auto, half = false, mode }: { k: keyof Customer; label: string; type?: string; auto: string; half?: boolean; mode?: "numeric" | "tel" | "email" }) => (
    <div className={half ? "col-span-2 sm:col-span-1" : "col-span-2"}>
      <label className="label" htmlFor={`f-${k}`}>
        {label}
      </label>
      <input id={`f-${k}`} className="field" type={type} inputMode={mode} autoComplete={auto} value={c[k]} onChange={set(k)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined} />
      {errors[k] && (
        <p id={`e-${k}`} className="t-small mt-1.5 font-semibold text-earth-deep">
          {errors[k]}
        </p>
      )}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="shell grid-12 items-start gap-y-[var(--block)]">
      <div className="col-span-12 space-y-[var(--block)] md:col-span-7">
        <fieldset>
          <legend className="font-display text-[1.75rem] leading-tight tracking-[-0.02em]">Your details</legend>
          <div className="mt-[var(--stack-2)] grid grid-cols-2 gap-4">
            {F({ k: "name", label: "Full name", auto: "name" })}
            {F({ k: "email", label: "Email", type: "email", auto: "email", half: true, mode: "email" })}
            {F({ k: "phone", label: "Phone or WhatsApp", type: "tel", auto: "tel", half: true, mode: "tel" })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-[1.75rem] leading-tight tracking-[-0.02em]">Delivery</legend>
          <div className="mt-[var(--stack-2)] space-y-2">
            {deliveryOptions.map((o) => (
              <label key={o.id} className={cn("flex cursor-pointer items-center justify-between gap-4 p-4 transition-colors duration-600", deliveryId === o.id ? "bg-ink text-paper" : "bg-paper hover:bg-sand")}>
                <span className="flex items-center gap-4">
                  <input type="radio" name="delivery" value={o.id} checked={deliveryId === o.id} onChange={() => setDeliveryId(o.id)} className="h-5 w-5 accent-[var(--color-earth)]" />
                  <span>
                    <span className="block font-semibold">{o.label}</span>
                    <span className={cn("t-small block", deliveryId === o.id ? "text-mist" : "text-muted")}>{o.detail}</span>
                  </span>
                </span>
                <span className="tnum shrink-0 font-semibold">{o.fee ? zar(o.fee) : "Free"}</span>
              </label>
            ))}
          </div>
          {delivery.needsAddress && (
            <div className="mt-[var(--stack-2)] grid grid-cols-2 gap-4">
              {F({ k: "address1", label: "Street address", auto: "address-line1" })}
              {F({ k: "suburb", label: "Suburb", auto: "address-level3", half: true })}
              {F({ k: "city", label: "Town or city", auto: "address-level2", half: true })}
              <div className="col-span-2 sm:col-span-1">
                <label className="label" htmlFor="f-province">
                  Province
                </label>
                <select id="f-province" className="field" value={c.province} onChange={set("province")} autoComplete="address-level1">
                  {PROVINCES.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>
              {F({ k: "postcode", label: "Postal code", auto: "postal-code", half: true, mode: "numeric" })}
            </div>
          )}
          <div className="mt-4">
            <label className="label" htmlFor="f-note">
              Anything we should know? (optional)
            </label>
            <textarea id="f-note" className="field" value={c.note} onChange={set("note")} rows={3} />
          </div>
        </fieldset>
      </div>

      <aside className="top-[calc(var(--nav-h)+1rem)] col-span-12 bg-ink p-6 text-stone md:sticky md:col-span-4 md:col-start-9 md:p-8 tex-light" aria-label="Order summary">
        <h2 className="font-display text-[1.75rem] leading-tight tracking-[-0.02em]">Your order</h2>
        <ul className="mt-[var(--stack-2)] space-y-2">
          {rows.map((r) => (
            <li key={`${r.slug}-${r.size}`} className="flex justify-between gap-4">
              <span>
                {r.qty} × {r.product.name} <span className="text-mist">· {r.size}</span>
              </span>
              <span className="tnum shrink-0">{zar(r.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-[var(--stack-2)] space-y-2 pt-2">
          <div className="flex justify-between gap-4">
            <dt>Subtotal</dt>
            <dd className="tnum">{zar(subtotal)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Delivery</dt>
            <dd className="tnum">{delivery.fee ? zar(delivery.fee) : "Free"}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="tnum font-display text-[2.25rem] leading-none tracking-[-0.02em]" aria-live="polite">
              {zar(total)}
            </dd>
          </div>
        </dl>
        <button type="submit" className="btn mt-[var(--stack-3)] w-full hover:!bg-paper hover:!text-ink">
          Review and send order
        </button>
        <p className="t-small mt-4 text-mist">
          No payment is taken on this site yet. You send us the order, and {site.name} confirms stock and payment details by WhatsApp or email.
        </p>
        <p className="mt-3 text-center">
          <Link href="/cart/" className="link t-small">
            Back to cart
          </Link>
        </p>
      </aside>
    </form>
  );
}
