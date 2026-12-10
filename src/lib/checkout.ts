/**
 * Checkout: delivery options, order totals and the order message.
 *
 * HOW ORDERS WORK TODAY
 * There is no payment gateway connected. "Send order" builds a complete order request and
 * hands it to WhatsApp or email; K-SANA confirms stock and sends payment details by hand.
 * The site never claims a payment was taken.
 *
 * ADDING ONLINE PAYMENT LATER
 * Implement PaymentProvider for the gateway (PayFast, Yoco, Ozow, Peach...) and switch
 * `activeProvider`. Hosted-redirect gateways only need `start()` to return the redirect URL
 * or form fields; the signature must be made on a server (a small PHP or serverless
 * function), never in this browser code. The order object below already carries everything
 * a gateway needs: reference, amount in cents, line items and the customer's details.
 */
import { zar } from "@/lib/format";
import type { CartRow } from "@/lib/cart";
import { site } from "@/content/site";

export const CURRENCY = "ZAR";

export type DeliveryOption = { id: string; label: string; detail: string; fee: number; needsAddress: boolean };

/** SAMPLE RATES TO CONFIRM with the courier K-SANA uses. */
export const deliveryOptions: DeliveryOption[] = [
  { id: "courier", label: "Courier to your door", detail: "Anywhere in South Africa, 2 to 5 working days", fee: 99, needsAddress: true },
  { id: "pickup-point", label: "Courier to a pick-up point", detail: "Collect from a locker or counter near you, 2 to 5 working days", fee: 60, needsAddress: true },
  { id: "collect", label: "Collect in Gqeberha", detail: "Free. We arrange a time and place with you", fee: 0, needsAddress: false },
];

export const PROVINCES = ["Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", "Limpopo", "Mpumalanga", "Northern Cape", "North West", "Western Cape"] as const;

export type Customer = {
  name: string;
  email: string;
  phone: string;
  address1: string;
  suburb: string;
  city: string;
  province: string;
  postcode: string;
  note: string;
};

export type Order = {
  reference: string;
  createdAt: string;
  currency: typeof CURRENCY;
  lines: { slug: string; name: string; size: string; qty: number; unitPrice: number; lineTotal: number }[];
  subtotal: number;
  delivery: DeliveryOption;
  total: number;
  /** Total in cents, the unit most South African gateways expect. */
  amountInCents: number;
  customer: Customer;
};

export const orderReference = (now = new Date()) => {
  const d = now.toISOString().slice(2, 10).replace(/-/g, "");
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KS-${d}-${r}`;
};

export function buildOrder(rows: CartRow[], delivery: DeliveryOption, customer: Customer): Order {
  const subtotal = rows.reduce((n, r) => n + r.lineTotal, 0);
  const total = subtotal + delivery.fee;
  return {
    reference: orderReference(),
    createdAt: new Date().toISOString(),
    currency: CURRENCY,
    lines: rows.map((r) => ({ slug: r.slug, name: r.product.name, size: r.size, qty: r.qty, unitPrice: r.product.price, lineTotal: r.lineTotal })),
    subtotal,
    delivery,
    total,
    amountInCents: Math.round(total * 100),
    customer,
  };
}

/** The plain-text order K-SANA receives by WhatsApp or email. */
export function orderMessage(o: Order): string {
  const c = o.customer;
  const address = o.delivery.needsAddress ? [c.address1, c.suburb, c.city, c.province, c.postcode].filter(Boolean).join(", ") : "Collecting in Gqeberha";
  return [
    `K-SANA order ${o.reference}`,
    "",
    ...o.lines.map((l) => `${l.qty} x ${l.name}, size ${l.size}: ${zar(l.lineTotal)}`),
    "",
    `Subtotal: ${zar(o.subtotal)}`,
    `Delivery (${o.delivery.label}): ${o.delivery.fee ? zar(o.delivery.fee) : "Free"}`,
    `Total: ${zar(o.total)}`,
    "",
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    `Email: ${c.email}`,
    `Deliver to: ${address}`,
    c.note ? `Note: ${c.note}` : "",
  ]
    .filter((line, i, all) => !(line === "" && all[i - 1] === ""))
    .join("\n")
    .trim();
}

/* ---- Payment gateway seam ------------------------------------------------ */

export type PaymentStart = { kind: "redirect"; url: string } | { kind: "message"; whatsapp: string; mailto: string };

export interface PaymentProvider {
  id: string;
  label: string;
  /** True only when real money can move. The UI words itself from this. */
  live: boolean;
  start(order: Order): Promise<PaymentStart>;
}

/** Today's provider: no gateway. The order is sent as a message and paid for by arrangement. */
export const manualOrder: PaymentProvider = {
  id: "manual",
  label: "Order request",
  live: false,
  async start(order) {
    const text = orderMessage(order);
    return {
      kind: "message",
      whatsapp: `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`,
      mailto: `mailto:${site.email}?subject=${encodeURIComponent(`Order ${order.reference}`)}&body=${encodeURIComponent(text)}`,
    };
  },
};

export const activeProvider: PaymentProvider = manualOrder;
