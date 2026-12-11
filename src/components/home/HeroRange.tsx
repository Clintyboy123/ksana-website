"use client";
/**
 * The 2027 range, under the hero: the pieces on a turning ring, like garments on a table.
 * Six pieces stand on a circle seen at table height (front ones large, back ones smaller,
 * passing behind them), on one shadow. Drag (the ring follows the
 * pointer), swipe, arrow keys or dots turn it; while it turns the pieces lean into the
 * motion and settle upright when it stops (as the reference). Pick one and the others ghost away
 * while it slides aside and its card opens: the line, the colours (a swatch recolours the
 * garment), sizes and Add to cart for colours the shop sells (the piece flies to the bag),
 * or a WhatsApp enquiry for 2027 colours and new pieces.
 *
 * Built to Clint's reference recording (2026-12-09), interaction timings matched to it:
 * others ghost out ~0.3 s, the chosen piece moves ~0.55 s, the card's lines fade up in a
 * ~0.25 s stagger, a colour change ~0.4 s, the fly to the bag ~0.8 s. House curve throughout.
 *
 * Garments: licensed blanks cut out with Magnific, recoloured live (a colour painted through
 * the garment's shape, the fabric's shading multiplied over it and the print).
 * tools/hero_range_assets.py.
 */
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { range, toneFor, printBox, garmentSize, PRICE, type Piece } from "@/content/range";
import { getProduct, SIZES, type Size } from "@/content/products";
import { whatsappLink } from "@/content/site";
import { cart } from "@/lib/cart";
import { cn, zar } from "@/lib/format";
import { gsap, prefersReducedMotion, setupGsap } from "@/lib/gsap";
import "./hero-range.css";
import { asset } from "@/lib/base";

const N = range.length;
const wrap = (d: number) => ((((d + N / 2) % N) + N) % N) - N / 2; // signed distance on the loop
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const STEP = (Math.PI * 2) / N; // one piece = 60° round the ring
const BACK = 0.62; // size of the piece at the very back of the ring
// The ring, in garment widths. The front three stand a small gap apart and never touch; the
// ring opens out towards the back (WIDEN) so the pieces going round behind stay in view,
// peeking out past the front ones, smaller and a little soft (BLUR) — never faded away.
const SIDE = 1.22; // centre of the front piece to its neighbour (≈ 0.3 widths of air between)
const WIDEN = 1.4; // how far the back arc opens out
const R = SIDE / (Math.sin(STEP) * (1 + WIDEN * 0.25)); // so a neighbour sits exactly at SIDE
const BLUR = 3; // px of softness at the very back; none for the front three
const RADIUS_STEP = R * STEP; // garment widths the front piece travels per piece turned
const MAX_TILT = 7; // degrees a piece leans into the motion
// Left alone, the ring drifts round on its own at one steady speed, like the reference
// (measured: the front garment travels ~0.19 of its own width a second).
const AUTO = 0.19 / RADIUS_STEP; // pieces per second (~0.11: the front garment moves 0.19 widths/s)
const AUTO_RAMP = 0.45; // seconds to ease in/out of the drift, so it never starts or stops dead
const AUTO_HOLD = 2500; // ms to wait after a drag, click or key before drifting again
/** After a drag, click or key, wait before drifting again (not before the entrance has run). */
function extendHold(r: { current: number }) {
  if (r.current !== Number.POSITIVE_INFINITY) r.current = Math.max(r.current, performance.now() + AUTO_HOLD);
}

/** Where a piece sits on the ring: x in garment widths, size, depth order, softness. */
function onRing(d: number) {
  const a = d * STEP;
  const front = (1 + Math.cos(a)) / 2; // 1 at the front, 0 at the back
  const b = Math.max(0, (0.75 - front) / 0.75) * BLUR; // the front three stay sharp
  return { x: R * Math.sin(a) * (1 + WIDEN * (1 - front)), s: BACK + (1 - BACK) * front, z: Math.round(front * 100), side: Math.sign(Math.sin(a)) || Math.sign(d), front, b: Math.round(b * 4) / 4 };
}

function Garment({ piece, hex }: { piece: Piece; hex: string }) {
  const g = garmentSize(piece);
  const tone = toneFor(piece, hex);
  const shade = asset(`/hero/range/${piece.garment}-shade.webp`);
  // Both print versions are drawn (when the piece has a dark one) so a colour change crossfades.
  const tones = toneFor(piece, "#000000") === "dark" ? (["light", "dark"] as const) : (["light"] as const);
  return (
    // site-check: the ring drifts and pieces pass behind each other, so the checker's
    // before/after width can't isolate the hover zoom; rangecheck tests it on the moving ring.
    <span className="rh-g" style={{ aspectRatio: `${g.w} / ${g.h}` }} data-site-check-ignore="hover zoom measured by rangecheck: the ring drifts on its own">
      <span className="rh-g-colour" style={{ backgroundColor: hex, WebkitMaskImage: `url(${shade})`, maskImage: `url(${shade})` }} />
      {tones.map((t) => {
        const b = printBox(piece, t);
        return (
          // eslint-disable-next-line @next/next/no-img-element -- print layer, sized in % of the garment
          <img
            key={t}
            className="rh-g-art"
            src={asset(`/hero/range/${piece.art}-${t}.webp`)}
            alt=""
            draggable={false}
            style={{ left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, opacity: t === tone ? 1 : 0 }}
          />
        );
      })}
      {/* eslint-disable-next-line @next/next/no-img-element -- the fabric's light and folds */}
      <img className="rh-g-shade" src={shade} alt="" draggable={false} />
    </span>
  );
}

export function HeroRange() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // How far the ring has turned, in pieces (a float). Every move animates this number, so
  // pieces always travel round the circle, never straight across.
  const [pos, setPosState] = useState(0);
  const posRef = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [turning, setTurning] = useState(false);
  const tween = useRef<gsap.core.Tween | null>(null);
  const tilt = useRef<((v: number) => void) | null>(null);
  const last = useRef({ p: 0, t: 0 });
  // The drift: on unless the visitor pauses it (or prefers reduced motion).
  const [playing, setPlaying] = useState(true);
  const [drifting, setDrifting] = useState(false);
  const holdUntil = useRef(Number.POSITIVE_INFINITY); // set when the entrance starts
  const hovering = useRef(false);
  const focused = useRef(false);
  const inView = useRef(false);

  // Lean into the motion: the speed of the turn (pieces per second) becomes a small tilt that
  // eases back to upright when the ring stops.
  const track = useCallback((p: number) => {
    const now = performance.now();
    const dt = Math.max(16, now - last.current.t);
    const v = ((p - last.current.p) / dt) * 1000;
    last.current = { p, t: now };
    tilt.current?.(Math.max(-MAX_TILT, Math.min(MAX_TILT, -v * 4)));
  }, []);
  const setPos = useCallback(
    (p: number) => {
      posRef.current = p;
      track(p);
      setPosState(p);
    },
    [track],
  );
  // Turn the ring to a position (round the circle, house curve).
  const turnTo = useCallback(
    (to: number, duration = 0.8) => {
      tween.current?.kill();
      extendHold(holdUntil);
      if (prefersReducedMotion()) return setPos(to);
      const o = { p: posRef.current };
      setTurning(true);
      last.current = { p: o.p, t: performance.now() };
      tween.current = gsap.to(o, {
        p: to,
        duration,
        ease: "rise",
        onUpdate: () => setPos(o.p),
        onComplete: () => {
          setTurning(false);
          tilt.current?.(0);
        },
      });
    },
    [setPos],
  );
  const [open, setOpen] = useState<number | null>(null);
  const [colour, setColour] = useState<number[]>(() => range.map(() => 0));
  const [size, setSize] = useState<Size | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const drag = useRef({ x: 0, pos: 0, moved: false, id: -1 });
  const opener = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const active = ((Math.round(pos) % N) + N) % N;
  const go = useCallback((to: number) => turnTo(to), [turnTo]);

  // The lean: a quickTo on a proxy that writes --tilt on the stage (no re-render).
  useEffect(() => {
    setupGsap();
    const st = stage.current;
    if (!st) return;
    const proxy = { t: 0 };
    const to = gsap.quickTo(proxy, "t", { duration: 0.6, ease: "rise", onUpdate: () => st.style.setProperty("--tilt", `${proxy.t.toFixed(2)}deg`) });
    tilt.current = (v: number) => to(v);
    return () => {
      tilt.current = null;
      tween.current?.kill();
    };
  }, []);

  // Entrance as the section scrolls in (4 s, house curve): the
  // garments float up from the centre outwards, the small type follows.
  useLayoutEffect(() => {
    setupGsap();
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      gsap.set(q(".rh-in"), { autoAlpha: 0, y: 56, filter: "blur(12px)" });
      gsap.set(q("[data-rh-small]"), { autoAlpha: 0, y: 14 });
      const tl = gsap.timeline({ paused: true });
      tl.to(q(".rh-in"), { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 4, ease: "rise", clearProps: "filter", stagger: (i) => Math.abs(wrap(i)) * 0.14 }, 0.15)
        .to(q("[data-rh-small]"), { autoAlpha: 1, y: 0, duration: 4, ease: "rise", stagger: 0.08 }, 0.5);
      gsap.timeline({
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          once: true,
          onEnter: () => {
            tl.play();
            holdUntil.current = performance.now(); // the ring starts turning the moment it scrolls in
          },
        },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // The drift loop. Pauses (easing down) on hover, keyboard focus, an open card, a drag or
  // tween, off screen, or the pause button; never runs for reduced motion.
  const openRef = useRef<number | null>(null);
  const playingRef = useRef(true);
  useEffect(() => {
    openRef.current = open;
    playingRef.current = playing;
  }, [open, playing]);
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) {
      setPlaying(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => (inView.current = e.isIntersecting), { threshold: 0 });
    io.observe(el);
    let raf = 0;
    let prev = performance.now();
    let speed = 0;
    let on = false;
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const busy = drag.current.id !== -1 || !!tween.current?.isActive();
      const run = playingRef.current && inView.current && !hovering.current && !focused.current && openRef.current === null && !busy && now > holdUntil.current && !document.hidden;
      if (busy) speed = 0;
      else speed += ((run ? AUTO : 0) - speed) * (1 - Math.exp(-dt / (AUTO_RAMP / 2.5)));
      const moving = speed > 0.0005;
      if (moving) setPos(posRef.current + speed * dt);
      if (moving !== on) {
        on = moving;
        setDrifting(moving);
        if (!moving && !busy) tilt.current?.(0);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [setPos]);

  // Drag / swipe: the row follows the pointer one to one, then settles on the nearest piece.
  const spacing = () => {
    const s = stage.current;
    if (!s) return 300;
    return (s.querySelector<HTMLElement>(".rh-item")?.offsetWidth ?? 400) * RADIUS_STEP; // the front piece follows the pointer
  };
  const onDown = (e: React.PointerEvent) => {
    if (open !== null) return;
    tween.current?.kill();
    drag.current = { x: e.clientX, pos: posRef.current, moved: false, id: e.pointerId };
    last.current = { p: posRef.current, t: performance.now() };
  };
  const onMove = (e: React.PointerEvent) => {
    // Hover pauses the drift only when the mouse really moves over the ring, not when the page
    // scrolls the ring under a resting cursor (so it turns straight away as you scroll in).
    if (e.pointerType === "mouse" && (e.movementX || e.movementY)) hovering.current = true;
    if (open !== null || drag.current.id !== e.pointerId) return;
    const dx = e.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(dx) > 6) {
      drag.current.moved = true;
      setDragging(true);
      setTurning(true);
      stage.current?.setPointerCapture(e.pointerId);
    }
    if (drag.current.moved) setPos(drag.current.pos - dx / spacing());
  };
  const onUp = (e: React.PointerEvent) => {
    if (drag.current.id !== e.pointerId) return;
    drag.current.id = -1;
    if (drag.current.moved) {
      setDragging(false);
      turnTo(Math.round(posRef.current), 0.6); // settle on the nearest piece
    }
  };

  const openPiece = (i: number, el: HTMLButtonElement) => {
    if (drag.current.moved) {
      drag.current.moved = false;
      return;
    }
    opener.current = el;
    turnTo(posRef.current + wrap(i - posRef.current), 0.55); // round to the front, the rest either side
    setSize(null);
    setAdded(null);
    setOpen(i);
  };
  const close = useCallback(() => {
    extendHold(holdUntil);
    setOpen(null);
    setAdded(null);
    requestAnimationFrame(() => opener.current?.focus());
  }, []);

  useEffect(() => {
    if (open === null) return;
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>("h3")?.focus({ preventScroll: true }), 600);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, close]);

  const onKeys = (e: React.KeyboardEvent) => {
    if (open !== null) return;
    if (e.key === "ArrowRight") go(Math.round(posRef.current) + 1);
    if (e.key === "ArrowLeft") go(Math.round(posRef.current) - 1);
  };

  const piece = open !== null ? range[open] : null;
  const sw = piece ? piece.swatches[colour[open!]] : null;
  const product = piece?.shop ? getProduct(piece.shop) : undefined;
  const sellable = !!(product && sw?.inShop);

  // Add to cart: a copy of the garment lifts off, then arcs and shrinks into the bag (~0.8 s).
  const addToBag = () => {
    if (!product || !size) return;
    const res = cart.add(product.slug, size, 1);
    if (!res.ok) return setAdded(res.reason);
    setAdded("Added to cart");
    const from = stage.current?.querySelector<HTMLElement>(".rh-item.is-open .rh-g");
    const bag = document.querySelector<HTMLElement>('[data-site-header] a[href$="/cart/"]');
    if (!from || !bag || prefersReducedMotion()) return;
    const a = from.getBoundingClientRect();
    const b = bag.getBoundingClientRect();
    const ghost = from.cloneNode(true) as HTMLElement;
    Object.assign(ghost.style, { position: "fixed", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, zIndex: "60", pointerEvents: "none", margin: "0", transformOrigin: "50% 50%", filter: "drop-shadow(0 18px 24px rgb(21 20 19 / 0.18))" });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    ghost
      .animate(
        [
          { transform: "translate(0, 0) scale(1)", opacity: 1, offset: 0 },
          { transform: `translate(${a.width * 0.22}px, ${-a.height * 0.06}px) scale(1.04)`, opacity: 1, offset: 0.2 },
          { transform: `translate(${dx * 0.55}px, ${dy * 0.85}px) scale(0.42)`, opacity: 1, offset: 0.6 },
          { transform: `translate(${dx}px, ${dy}px) scale(0.06)`, opacity: 0.85, offset: 1 },
        ],
        { duration: 800, easing: EASE },
      )
      .finished.finally(() => ghost.remove());
  };

  const enquiry = piece && sw ? whatsappLink(`Hi K-SANA, I'd like to ask about the ${piece.name} in ${sw.name}.`) : "#";
  const footLabel = open !== null ? "Choose a colour" : `${range[active].kind} collection · ${zar(PRICE[range[active].kind])}`;

  return (
    <section ref={root} id="collection" className={cn("rh", open !== null && "is-open", dragging && "is-dragging", (turning || drifting) && "is-turning")} aria-labelledby="rh-h">
      <h2 id="rh-h" className="sr-only">
        The 2027 range
      </h2>
      <div className="rh-labels shell" aria-hidden="true">
        <span data-rh-small className="t-label rh-label-side">
          The 2027 range — {N}&nbsp;pieces
        </span>
        <span data-rh-small className="t-label rh-label-tag">
          Khoi-San heritage
          <br />
          drawn by hand
        </span>
        <span data-rh-small className="t-label rh-label-side rh-label-right">
          Printed on
          <br />
          cotton
        </span>
      </div>

      <div
        ref={stage}
        className="rh-stage"
        role="region"
        aria-roledescription="carousel"
        aria-label="The 2027 range. Drag, or use the arrow keys, to move along; choose a piece to see it close."
        tabIndex={0}
        onKeyDown={onKeys}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onPointerLeave={() => {
          hovering.current = false;
        }}
        onFocus={(e) => {
          if (e.target.matches(":focus-visible")) focused.current = true;
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) focused.current = false;
        }}
      >
        <span className="rh-floor" aria-hidden="true" />
        {range.map((p, i) => {
          const d = wrap(i - pos);
          const r = onRing(d);
          const isOpen = open === i;
          return (
            <button
              key={p.id}
              type="button"
              className={cn("rh-item", isOpen && "is-open", open !== null && !isOpen && "is-away")}
              style={{ ["--x" as string]: r.x.toFixed(4), ["--s" as string]: r.s.toFixed(4), ["--sd" as string]: r.side, ["--b" as string]: `${r.b}px`, zIndex: isOpen ? 200 : 10 + r.z }}
              onClick={(e) => openPiece(i, e.currentTarget)}
              aria-label={`${p.name}, ${p.kind.toLowerCase()}, ${zar(PRICE[p.kind])}. See it close`}
              tabIndex={open !== null || r.front < 0.6 ? -1 : 0}
              aria-hidden={open !== null && !isOpen ? true : undefined}
            >
              <span className="rh-in">
                <Garment piece={p} hex={p.swatches[colour[i]].hex} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="rh-dots" aria-hidden={open !== null}>
        <div className="rh-dots-set" role="group" aria-label="Choose a piece">
          {range.map((p, i) => (
            <button key={p.id} type="button" data-rh-small className={cn("rh-dot", i === active && "is-on")} onClick={() => go(pos + wrap(i - pos))} aria-label={p.name} aria-current={i === active ? "true" : undefined} tabIndex={open !== null ? -1 : 0}>
              <span />
            </button>
          ))}
        </div>
        <button
          type="button"
          data-rh-small
          className="rh-play"
          onClick={() => setPlaying((v) => !v)}
          aria-label={playing ? "Pause the turning range" : "Turn the range on its own"}
          aria-pressed={!playing}
          tabIndex={open !== null ? -1 : 0}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            {playing ? <path d="M3.5 2.5v7M8.5 2.5v7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /> : <path d="M4 2.6v6.8L9.6 6z" fill="currentColor" />}
          </svg>
        </button>
      </div>

      <div className="rh-foot shell">
        <span data-rh-small className="t-label rh-foot-kind" aria-live={drifting ? "off" : "polite"}>
          <span key={footLabel} className="rh-foot-swap">
            {footLabel}
          </span>
        </span>
        <a data-rh-small href="#intro" className="t-label rh-foot-cue">
          <span aria-hidden="true">↓</span> Scroll to explore
        </a>
        <span />
      </div>

      {piece && (
        <button type="button" className="rh-close" onClick={close} aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" />
          </svg>
        </button>
      )}

      {/* The card for the chosen piece; its lines fade up one after another. */}
      <div ref={panel} className="rh-panel" role="dialog" aria-modal="false" aria-labelledby="rh-name" hidden={piece === null}>
        {piece && sw && (
          <div key={open} className="rh-panel-in">
            <p className="t-label rh-p-eyebrow">
              {piece.kind} · {product ? "In the shop" : "2027 range"}
            </p>
            <h3 id="rh-name" className="rh-p-name" tabIndex={-1}>
              {piece.name}
            </h3>
            <p className="t-small rh-p-line">{piece.line}</p>
            <p className="t-small rh-p-price tnum">{zar(product?.price ?? PRICE[piece.kind])}</p>

            <div className="rh-swatches" role="radiogroup" aria-label={`Colour: ${sw.name}`}>
              {piece.swatches.map((s, k) => (
                <button
                  key={s.hex}
                  type="button"
                  role="radio"
                  aria-checked={colour[open!] === k}
                  aria-label={`${s.name}${s.inShop ? ", in the shop" : ", 2027 colour"}`}
                  className={cn("rh-swatch", colour[open!] === k && "is-on")}
                  onClick={() => {
                    setColour((c) => c.map((v, j) => (j === open ? k : v)));
                    setAdded(null);
                  }}
                >
                  <span style={{ backgroundColor: s.hex }} />
                </button>
              ))}
              <span className="t-small rh-p-colour">{sw.name}</span>
            </div>

            {sellable && product && (
              <div className="rh-sizes" role="radiogroup" aria-label="Size">
                {SIZES.map((s) => {
                  const out = product.stock[s] <= 0;
                  return (
                    <button key={s} type="button" role="radio" aria-checked={size === s} disabled={out} className={cn("rh-size", size === s && "is-on")} onClick={() => setSize(s)}>
                      {s}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="rh-actions">
              {sellable && product ? (
                <button type="button" className={cn("rh-cta", added === "Added to cart" && "is-done")} onClick={addToBag} aria-disabled={!size} aria-describedby="rh-note">
                  {added === "Added to cart" ? "Added to cart ✓" : "Add to cart →"}
                </button>
              ) : (
                <a className="rh-cta" href={enquiry} target="_blank" rel="noreferrer">
                  {product ? "Ask about this colour →" : "Ask about this piece →"}
                </a>
              )}
              {product && (
                <Link href={`/shop/${product.slug}/`} className="link t-small rh-p-shop">
                  View in the shop
                </Link>
              )}
            </div>
            {sellable && (
              <p id="rh-note" className="t-small rh-note" aria-live="polite">
                {added && added !== "Added to cart" ? added : !size ? "Choose a size first" : ""}
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
