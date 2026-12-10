"use client";
/**
 * The shopping cart. Lives in localStorage, so it survives refreshes and page changes,
 * and syncs between open tabs. No server needed.
 *
 * Lines are keyed by product + size. Quantities are capped at the stock for that size.
 */
import { useSyncExternalStore } from "react";
import { getProduct, type Product, type Size } from "@/content/products";

export type CartLine = { slug: string; size: Size; qty: number };
export type CartRow = CartLine & { product: Product; lineTotal: number; max: number };

const KEY = "ksana-cart-v1";
const EMPTY: CartLine[] = [];
let cache: CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return EMPTY;
    // Drop anything that no longer matches the catalogue.
    return raw.filter((l) => l && getProduct(l.slug)?.status === "available" && l.qty > 0 && getProduct(l.slug)!.stock[l.size as Size] > 0);
  } catch {
    return EMPTY;
  }
}

function emit() {
  listeners.forEach((fn) => fn());
}

function write(next: CartLine[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode: the cart still works for this page view */
  }
  emit();
}

function subscribe(fn: () => void) {
  if (!loaded) {
    cache = read();
    loaded = true;
  }
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = read();
      emit();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

const snapshot = () => {
  if (!loaded && typeof window !== "undefined") {
    cache = read();
    loaded = true;
  }
  return cache;
};
const serverSnapshot = () => EMPTY;

const maxFor = (slug: string, size: Size) => getProduct(slug)?.stock[size] ?? 0;

export const cart = {
  add(slug: string, size: Size, qty = 1) {
    const lines = snapshot();
    const max = maxFor(slug, size);
    if (max <= 0) return { ok: false as const, reason: "Sold out in this size" };
    const existing = lines.find((l) => l.slug === slug && l.size === size);
    const want = (existing?.qty ?? 0) + qty;
    const final = Math.min(want, max);
    write(existing ? lines.map((l) => (l === existing ? { ...l, qty: final } : l)) : [...lines, { slug, size, qty: final }]);
    return { ok: true as const, capped: final < want, qty: final };
  },
  setQty(slug: string, size: Size, qty: number) {
    const lines = snapshot();
    const q = Math.max(0, Math.min(Math.floor(qty) || 0, maxFor(slug, size)));
    write(q === 0 ? lines.filter((l) => !(l.slug === slug && l.size === size)) : lines.map((l) => (l.slug === slug && l.size === size ? { ...l, qty: q } : l)));
  },
  setSize(slug: string, from: Size, to: Size) {
    if (from === to) return;
    const lines = snapshot();
    const line = lines.find((l) => l.slug === slug && l.size === from);
    if (!line || maxFor(slug, to) <= 0) return;
    const target = lines.find((l) => l.slug === slug && l.size === to);
    const qty = Math.min((target?.qty ?? 0) + line.qty, maxFor(slug, to));
    // Keep the line where it was in the list; merge if that size is already in the cart.
    write(lines.filter((l) => l !== target).map((l) => (l === line ? { slug, size: to, qty } : l)));
  },
  remove(slug: string, size: Size) {
    write(snapshot().filter((l) => !(l.slug === slug && l.size === size)));
  },
  clear() {
    write(EMPTY);
  },
};

export function useCart() {
  const lines = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const rows: CartRow[] = lines.flatMap((l) => {
    const product = getProduct(l.slug);
    return product ? [{ ...l, product, lineTotal: product.price * l.qty, max: product.stock[l.size] }] : [];
  });
  const count = rows.reduce((n, r) => n + r.qty, 0);
  const subtotal = rows.reduce((n, r) => n + r.lineTotal, 0);
  return { rows, count, subtotal };
}
