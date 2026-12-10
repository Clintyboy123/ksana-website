# K-SANA website

Rooted in history, elevated in style. A shop and an exhibition for K-SANA apparel.

Next.js 16 (static export), React 19, Tailwind 4, GSAP + ScrollTrigger.
`npm run build` writes a plain HTML/CSS/JS site to `out/` that any ordinary host can serve.

## Run it

```bash
npm install
npm run dev        # http://localhost:3400
npm run build      # → out/   (also pre-builds every picture as AVIF)
npm start          # serves out/ on http://localhost:3400
```

## Pages

| Page | What it does |
| --- | --- |
| `/` | The hero ("Rooted in history, elevated in style."), **the 2027 range** on the table, the statement, the story, the shop band |
| `/about/` | The K-SANA story in five chapters, the 1652 note, the brand-book quote |
| `/gallery/` | Curated wall (each piece at its own size), filters, full-screen viewer (arrows, swipe, Esc) |
| `/shop/` and `/shop/<slug>/` | The four tees, then **Try the Look** under them (moved off home 2026-12-09): six K-SANA looks on a turning runway (ported from the MotionSites "Outfit Carousel" design: 3D ring with depth blur, light sweep, 5s autoplay, Drag/View cursor, "View look" popup with a pin, "In this look" panel with size pills and add-all). Then the brand line, intro, artwork list, story, projects, gallery wall, shop band |
| | Product pages: photographs, size + quantity, stock, the story, related pieces |
| `/cart/`, `/checkout/` | Working cart (saved in the browser), delivery options, order sent by WhatsApp or email |
| `/contact/` | Enquiry form (brand, collaboration, orders, hoodies), email, WhatsApp |

## Design system

MotionSites "Outfit Carousel" across every page: white ground with a faint stipple, ink #151413,
muted #66625c, 1px #c8c8c8 rules, black square buttons. Type from the brand book: Montserrat for everything, Bolognaise (the hand-drawn script, `src/fonts/Bolognaise.woff2`) for each page's H1, painted on word by word with a dry brush (masks from `python tools/brush_masks.py` in `public/texture/brush-*.webp`, edge filter `#brush-edge` in the layout). The home hero is the painted line alone, no photograph.
Colour comes from the photographs. Motion: one ease-out, `cubic-bezier(0.16, 1, 0.3, 1)`,
set as the global default; prominent reveals run 4s, interface feedback 0.6–1.2s, the page curtain under 1s.

## The runway (Try the Look)

- Looks: `src/content/looks.ts` (which photo, which tee, the two pairings, where the pin sits).
- Figures: `python tools/runway_assets.py <cut-out folder>` writes `public/runway/look-*-640/1080.webp` and the tee thumbnails.
- Cut-outs are made on-device with macOS Vision: `swiftc -O tools/cutout.swift -o cutout && ./cutout photo.jpg out.png` (nothing is uploaded).
- Behaviour: `src/components/runway/runway-controller.ts`; styles: `runway.css`.
- Three figures (Family at Dusk, Khoe-Khoen standing, Khoi Culture denim) come from 720px exports of the 2024 shoot, upscaled 4x with Magnific Precision (sublime, portraits preset); the upscaled sources are in `assets/runway-src/`.

## Where things live

- **Products**: `src/content/products.ts` (prices in rand, stock per size, story, pictures). The shop, product pages, runway panel and cart all read from here.
- **Brand facts**: `src/content/site.ts` (email, WhatsApp, socials, form endpoint).
- **Gallery** `src/content/gallery.ts`.
- **Pictures**: drop originals in `assets/photos` and reference them as `/photos/<name>`. `npm run images` (runs before dev and build) makes the responsive AVIFs.
- **Texture**: the stipple ground is `public/texture/stipple-*.webp`, made from `assets/texture/stipple-source.jpg` (seamless 2x2 mirror tile). The page ground uses `stipple-ground`; coloured bands add `.tex` (dark specks) or `.tex-light` (pale specks).
- **Motion**: `src/components/motion/` (Split: letters, words or scroll-inked statements; MotionRoot: reveals, image wipes, drift, the signature wipe) and `src/lib/text-motion.ts`.
- **Logos** in `src/components/brand/Logo.tsx` are the original vectors from `K-SANA LOGO NEW.ai` (the KS mark and lockup).

### Add a T-shirt

1. Add its photographs to `assets/photos`.
2. Add the product to `src/content/products.ts` (images point at `/photos/<name>`).
3. To put it on the runway, add a look to `src/content/looks.ts` with a full-length cut-out (see "The runway" above).

### Removed on 2026-11-23

The T-shirt and hoodie artwork files were taken out of the website folder, so everything made
from them was taken off the site: the illustration artwork, the tee renders and 3D textures, the
3D tee lineup, and the designs that existed only as artwork (Hunter Gatherer: Sunrise, Rooted in
History, Khoi Culture: Earth Brush, both hoodies). They are archived, not deleted, in
`~/Projects/ksana-website-archive/2026-11-23-removed-artwork/`. The old pipeline scripts remain in
`tools/` for reference.

## Shop: what works and what does not (yet)

Works now: product data layer, categories, sizes XS–XXL with stock per size, quantity, cart that survives refreshes and syncs across tabs, size changes in the cart, totals in ZAR, delivery choice (courier, pick-up point, collect in Gqeberha), address form with SA provinces and postcode check.

**Not live: payment.** Checkout builds a complete order (reference, lines, delivery, totals, customer details) and sends it to K-SANA by WhatsApp or email. The site says plainly that no payment is taken. To add PayFast, Yoco, Ozow or Peach, implement `PaymentProvider` in `src/lib/checkout.ts` and switch `activeProvider`. The order already carries `amountInCents` and everything a gateway needs. Gateway signatures must be made on a server (a small PHP or serverless function), never in the browser.

Stock counts are in the code, so they do not go down when someone orders. Real stock and order management arrive with the gateway or a shop backend.

## To confirm before launch

- **Bolognaise licence**: the font file is the *demo* version ("Bolognaise Demo Version © Balpirick Studio"). Buy the commercial licence from Balpirick Studio before the site goes live, or swap the H1 font.

- **Prices** (R 380 tees, R 420 Sunrise, R 780 hoodies) and **stock counts**: samples.
- **Delivery fees** (R 99 courier, R 60 pick-up point): samples.
- **WhatsApp number** 073 995 9797: taken from the K-SANA email signature card.
- **Domain** ksana.co.za: printed on the brand's story graphics.
- **Instagram / Facebook links**: empty in `site.ts`, so they are hidden until added.
- **Fabric details** ("100% combed cotton jersey", "Printed in South Africa").
- **Contact form**: with no `NEXT_PUBLIC_FORM_ENDPOINT` set, it opens the visitor's email app. Set it to a Formspree (or similar) URL to receive messages directly.
- **Hoodies** are shown as "coming soon" from the mock-ups. They cannot be ordered.

## Accessibility and performance

- Keyboard: skip link, visible focus, menu and gallery viewer close on Esc, focus returns.
- `prefers-reduced-motion`: no curtain, no reveals, no runway springs; all content still shows.
- Every picture is AVIF at the size it is shown, with its space reserved.

The Projects page and the home "Selected projects" section were removed on 2026-11-23; the files are in
`~/Projects/ksana-website-archive/2026-11-23-removed-projects/` (see its README.txt to restore).

### Hero
"Rooted in history, / elevated in style." (`Hero.tsx` + `HeroLine.tsx`: Bolognaise outlines in
`src/content/hero-line.json`) blurring into focus over the Khoe-Khoen elder artwork as a live dot-matrix at 10%
(`HeroDots.tsx`, source `public/hero/khoe-art.webp` from `tools/hero_dots_sources.py`), with parallax. Restored
2026-12-09 at Clint's request; "Explore the collection" leads to the range below.

### The 2027 range (under the hero)
`HeroRange.tsx` (+ `hero-range.css`), built to Clint's reference recording (2026-12-09): the six 2027 pieces from
Zet `KSANA WEBSITE 27/WEBSITE ARTWORK` overlap in one row on one shadow in front of a pale, heavy K-SANA. Drag (the
row follows the pointer), swipe, arrow keys or dots. Choose a piece: the others ghost away (~0.3 s), it slides aside
(~0.55 s), the card's lines fade up; swatches recolour it (~0.4 s); "Add to cart →" for shop colours flies it to the
bag (~0.8 s); 2027 colours and new pieces are WhatsApp enquiries. Data: `src/content/range.ts`.
- Garments: licensed Freepik premium blanks (`assets/hero/stock/LICENCE.txt`, 450 Magnific credits), cut out with
  Magnific background removal (`assets/hero/cutout-magnific/`, 9 credits, 2026-12-09), turned into shading layers
  + prints by `tools/hero_range_assets.py assets/hero/cutout-magnific` -> `public/hero/range/`, `src/content/range-assets.json`.
- TO CONFIRM: names of the three new pieces (Khoe-Khoen Hoodie, K-SANA Sweater, Khoe-Khoen Elder Tee), the names of
  the 2027 palette colours (Charcoal Olive, Slate, Olive, Mist, Stone, Clay), prices/sizes for the new pieces.

### Web standard
The site is checked with Clint's web checker (`~/.claude/skills/web-design/checker`); named exceptions are
marked `data-site-check-ignore` (runway look-change panel, tick names and light sweep; ring figures; gallery
tile hover; shop tile hover swap) or `// site-check: allow` (UI and page-cover timings). The house curve and
0.6 s are Tailwind's default transition; no widows (`nw()` in `src/lib/format.ts`, Split ties its last two words).

### Left edge: social rail + music
`SocialRail.tsx`: K-SANA's profiles as icons in a slim white pill, fixed centre-left (large screens). It shows
Instagram, Facebook and WhatsApp (links in `site.socials`, `src/content/site.ts`; an empty link is hidden). `MusicButton.tsx`: a black circle at the bottom-left on the same centre line that opens
into a pill with skip, mute and a volume slider (hover or keyboard focus on desktop; a tap on phones,
tucking away after 3.5 s); off until pressed, fades in/out (skip crossfades), plays `public/music/lofi-chill-vibe.mp3` and `lofi-hip-hop-chill.mp3` in turn
(128k, loudness matched; WAV sources in `assets/music/`), keeps playing across pages, remembers the choice.
Licences for both tracks must cover use on this website before launch.
The home "From the wall" gallery teaser was removed on 2026-11-23 (archived in
`~/Projects/ksana-website-archive/2026-11-23-removed-wall-teaser/`).

### Gallery wall
`/gallery/` is one screen: title and line on the left, and on the right (below, on phones) `GalleryWall.tsx`,
columns of 3:4 photo tiles mixed with ink and sand tiles that scroll forever, alternating up and down at
about a third of a tile a second (motion after the "ATRIUM" archive brief). Hover eases it to a stop;
focus and the open viewer pause it; any photo opens full screen. Reduced motion shows every piece, still.
On large screens the page margin (`--gutter`) widens to clear the social rail.
