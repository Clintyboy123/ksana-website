"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { LogoLockup } from "@/components/brand/Logo";
import { useCart } from "@/lib/cart";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";
import { cn } from "@/lib/format";

/** Pages that open on a dark picture: the bar starts clear with light type. */
const DARK_TOP: string[] = []; // none at present (Projects was the one; removed 2026-11-23)

export function Nav() {
  const pathname = usePathname();
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  // The menu belongs to the page it was opened on, so changing page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (v: boolean | ((o: boolean) => boolean)) => setOpenOn((typeof v === "function" ? v(open) : v) ? pathname : null);
  const [bump, setBump] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);
  const prevCount = useRef(count);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Step out of the way going down, come back going up.
      setHidden(y > 480 && y > lastY.current + 4 ? true : y < lastY.current - 4 ? false : (h) => h);
      lastY.current = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The counter gives a small kick when something lands in the cart.
  useEffect(() => {
    if (count > prevCount.current) {
      setBump(true);
      const t = setTimeout(() => setBump(false), 500);
      prevCount.current = count;
      return () => clearTimeout(t);
    }
    prevCount.current = count;
  }, [count]);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    if (!open || !panel.current) return;
    setupGsap();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    if (!prefersReducedMotion()) {
      gsap.fromTo(panel.current, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.8, ease: "glide" }); // site-check: allow (UI: menu open)
      gsap.fromTo(panel.current.querySelectorAll("[data-m]"), { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: "rise", stagger: 0.06, delay: 0.25 }); // site-check: allow (UI: menu open)
    }
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const clear = DARK_TOP.includes(pathname) && !scrolled && !open;
  const tone = open || clear ? "text-white" : "text-ink";

  return (
    <>
      <header
        data-site-header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color,border-color] duration-700",
          tone,
          clear || open ? "border-b border-transparent" : "nav-ground border-b border-[#e4e4e4]",
          hidden && !open && "-translate-y-full",
        )}
      >
        {/* As in the reference: brand on the left, then the navigation and the bag on the right. */}
        <div className="flex h-[var(--nav-h)] items-center gap-8 px-5 md:px-10">
          <Link href="/" aria-label="K-SANA, home" className="mr-auto flex min-h-11 shrink-0 items-center">
            <LogoLockup className="h-7 w-auto md:h-8" />
          </Link>

          <nav aria-label="Main" className="hidden lg:block">
            <ul className="flex items-center gap-7 font-[family-name:var(--font-nav)] text-[14px] font-semibold">
              {site.nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="block py-3 underline-offset-4 hover:underline aria-[current=page]:underline"
                    aria-current={pathname === item.href ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            {/* Phones and tablets: the music control lives here, beside the bag, so it never covers the page. */}
            <div id="nav-music" className="contents lg:hidden" />
            <Link href="/cart/" aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`} className="flex min-h-11 min-w-11 items-center justify-center gap-[5px]">
              <svg width="22" height="24" viewBox="0 0 24 26" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
                <path d="M4 8h16l1 16H3L4 8zM8 8V6a4 4 0 0 1 8 0v2" />
              </svg>
              <span className={cn("tnum text-[10px] transition-transform duration-700", bump && "scale-150")}>{count}</span>
            </Link>
            <button type="button" className="flex h-11 w-11 flex-col items-center justify-center gap-[7px] lg:hidden" aria-expanded={open} aria-controls="menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)}>
              <span className={cn("h-px w-6 bg-current transition-transform duration-700", open && "translate-y-[4px] rotate-45")} />
              <span className={cn("h-px w-6 bg-current transition-transform duration-700", open && "-translate-y-[4px] -rotate-45")} />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div ref={panel} id="menu" role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-40 flex flex-col bg-ink text-stone lg:hidden">
          <nav aria-label="Main" className="shell flex flex-1 flex-col items-center justify-center pt-[var(--nav-h)]">
            <ul className="flex flex-col items-center gap-3 text-center">
              {site.nav.map((item) => (
                <li key={item.href} className="overflow-hidden">
                  <Link href={item.href} data-m className="t-title block py-1" aria-current={pathname === item.href ? "page" : undefined} onClick={() => setOpen(false)}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="shell pb-8 text-center">
            <p className="t-small text-mist">{site.tagline}</p>
          </div>
        </div>
      )}
    </>
  );
}
