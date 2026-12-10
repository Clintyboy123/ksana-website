# About page, centred — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Re-set `/about/` as one centred column on every screen size, with readable body copy and one rhythm.

**Architecture:** Layout-only change to `src/app/about/page.tsx` (Tailwind classes on the existing sections); copy, data, Split blur and colours untouched. A visitor test in `~/Projects/ksana-tools/aboutcheck.mjs` pins the result.

**Tech Stack:** Next 16 static export, Tailwind 4, puppeteer-core (tests), Clint's site checker.

**Spec:** `docs/superpowers/specs/2026-12-10-about-centred-design.md`

## Global Constraints

- Wording unchanged; no photos; colours/fonts unchanged; Split `mode="blur"` on all text stays.
- Phones (<768px) and desktop both centred on one axis.
- No widows at 390 and 1440 (`text-wrap: pretty`/`balance` already global; add `&nbsp;` only if a widow shows).
- Body copy at the site's `t-body` size (not the small inherited size), measure ~34rem; statement max ~26ch; 1652 paragraphs ~32rem.
- Spacing only from tokens: `--stack-1/2/3`, `--block`, `--section`.

## Review Focus

- Tablet (768–1023): the old `md:` left-align classes must all be gone, or tablet reverts to left. → aboutcheck runs 768×1024 too.
- The facts row at 390: three facts stack centred, not squeezed in three columns. → aboutcheck asserts each fact's centre on the axis at 390.
- The 1652 year at 390: must not overflow (no horizontal scroll). → aboutcheck asserts `scrollWidth <= innerWidth`.
- Long chapter titles ("Appreciation, with respect") wrap balanced, no one-word last line. → widow assertion covers headings and paragraphs.
- Sticky "Our roots" title: drop `md:sticky` (centred title above the list can't stick beside it). → no assertion needed beyond the axis check.

---

### Task 1: Visitor test for the centred About page

**Files:**
- Create: `~/Projects/ksana-tools/aboutcheck.mjs`

**Interfaces:** Produces `node aboutcheck.mjs <base>` printing `PASS/FAIL` lines, exit 1 on any FAIL.

- [ ] **Step 1: Write the test.** For viewports 1440×900, 768×1024, 390×844: load `/about/`, wheel-scroll to the bottom, wait for the blur to settle. Then assert, for every `main h1, main h2, main h3, main p, main dt, main dd` with text:
  - `getComputedStyle(el).textAlign === "center"`;
  - its box centre within ±2px of the container's centre (the `.shell`), so it sits on one axis;
  - no widow: the last line rect (Range over the text) holds 2+ words;
  - `document.documentElement.scrollWidth <= innerWidth`;
  - chapter `p` font-size ≥ 16px at 1440.
- [ ] **Step 2: Run it against the current build** — `node aboutcheck.mjs http://localhost:3500` → expect FAIL on desktop/tablet alignment.

### Task 2: Centre the page

**Files:** Modify `src/app/about/page.tsx` (whole render), header comment updated.

- [ ] **Step 1:** Opening: H1 `text-center`; statement `mx-auto max-w-[26ch] text-center`; facts `dl` centred in 3 columns from `sm`, under a short centred hairline (`mx-auto w-16 border-t`) instead of the full-width rule.
- [ ] **Step 2:** Our roots: title + intro centred (no sticky); `ol` one centred column; each `li`: number label, title, body (`t-body`, `max-w-[34rem] mx-auto`); a short centred rule between chapters (no full-width borders).
- [ ] **Step 3:** 1652: year centred, `clamp(...)` so it doesn't fill the page (≤ ~16rem at 1440, no overflow at 390); paragraphs centred `max-w-[32rem] mx-auto`.
- [ ] **Step 4:** `npx tsc --noEmit -p . && npx eslint src && npm run build` → clean.
- [ ] **Step 5:** `node aboutcheck.mjs http://localhost:3500` → all PASS.

### Task 3: QA gates and delivery

- [ ] Checker `--pages /about/` → 0 FAIL; review WARNs.
- [ ] Fresh creative-director subagent (design-critique) on the checker's review tiles; fix real notes, re-run Task 2 Step 5 and the checker.
- [ ] Other suites still pass (e2e, runway, music, gallery, range).
- [ ] Log the preference, sync Zet (source + upload), send screenshots.
