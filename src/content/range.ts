/**
 * The 2027 range in the home hero: the six pieces from the WEBSITE ARTWORK folder on Zet
 * (KSANA WEBSITE 27), on the licensed blank garments, in the K-SANA 2027 colour palette
 * (46483e, 353c4a, a8a676, c1cacc, d2c6be, bba59b).
 *
 * Prices by garment, VAT inclusive (Clint, 2026-12-10): T-shirts R380, hoodies R680,
 * sweaters R600.
 *
 * Colours: only White, Black, Grey, Olive Green, Stone and Mist (Clint, 2026-12-11); the
 * 2027 palette's Charcoal Olive, Slate and Clay are gone.
 * TO CONFIRM before launch: the names of the three new pieces (hoodie, sweater, elder tee)
 * and the Grey hex. Pieces linked to the shop (`shop`) sell only in
 * the colour marked `inShop`; every other colour is a 2027 preview, offered as an enquiry.
 */
import assets from "./range-assets.json";

export type Garment = keyof typeof assets.garments;
export type ArtKey = keyof typeof assets.art;
export type Swatch = { name: string; hex: string; inShop?: boolean };
export type Kind = "Hoodie" | "Sweater" | "Tee";

/** Price in rands per garment type, VAT inclusive (Clint, 2026-12-10). */
export const PRICE: Record<Kind, number> = { Tee: 380, Hoodie: 680, Sweater: 600 };
export type Piece = {
  id: string;
  name: string;
  kind: Kind;
  garment: Garment;
  art: ArtKey;
  line: string;
  /** Shop product slug, when this design is sold in the shop. */
  shop?: string;
  swatches: Swatch[];
};

/** The garment colours: only these six (Clint, 2026-12-11). Grey is not in the 2027 hex
 *  palette; #5e5e5b is a neutral charcoal grey, TO CONFIRM. */
const C = {
  white: { name: "White", hex: "#f4f2ee" },
  black: { name: "Black", hex: "#262523" },
  grey: { name: "Grey", hex: "#5e5e5b" },
  olive: { name: "Olive Green", hex: "#a8a676" },
  stone: { name: "Stone", hex: "#d2c6be" },
  mist: { name: "Mist", hex: "#c1cacc" },
} satisfies Record<string, Swatch>;

export const range: Piece[] = [
  {
    id: "khoe-khoen-hoodie",
    name: "Khoe-Khoen Hoodie",
    kind: "Hoodie",
    garment: "hoodie",
    art: "hoodie-1",
    line: "“The people”, in letters cut by hand, with the archer beside them.",
    swatches: [C.grey, C.black, C.olive, C.mist, C.stone],
  },
  {
    id: "family-at-dusk",
    name: "Family at Dusk",
    kind: "Tee",
    garment: "tee",
    art: "tee-1",
    line: "A family walks the ridge as the sky turns.",
    shop: "family-at-dusk",
    swatches: [{ ...C.white, inShop: true }, C.mist, C.stone, C.olive],
  },
  {
    id: "k-sana-sweater",
    name: "K-SANA Sweater",
    kind: "Sweater",
    garment: "sweater",
    art: "sweater-1",
    line: "The K-SANA signature, written across the chest.",
    swatches: [C.mist, C.grey, C.black, C.olive, C.stone, C.white],
  },
  {
    id: "hunter-gatherer",
    name: "Hunter Gatherer",
    kind: "Tee",
    garment: "tee",
    art: "tee-4",
    line: "Brush lettering, a drawn bow, and the year 1652.",
    shop: "hunter-gatherer",
    swatches: [{ ...C.black, inShop: true }, C.grey, C.olive, C.mist, C.stone],
  },
  {
    id: "khoi-culture",
    name: "Khoi Culture",
    kind: "Tee",
    garment: "tee",
    art: "tee-2",
    line: "Three walkers, three standing stones of colour.",
    shop: "khoi-culture",
    swatches: [{ ...C.white, inShop: true }, C.mist, C.stone, C.olive],
  },
  {
    id: "khoe-khoen-elder-tee",
    name: "Khoe-Khoen Elder Tee",
    kind: "Tee",
    garment: "tee",
    art: "tee-3",
    line: "An elder of the Khoe-Khoen, drawn by hand, over the words “the people”.",
    swatches: [C.stone, C.white, C.mist, C.olive],
  },
];

/** Light garments carry the artwork's own colours; dark garments its pale "Dark" version. */
export function toneFor(piece: Piece, hex: string): "light" | "dark" {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const hasDark = "dark" in assets.art[piece.art];
  return lum < 0.42 && hasDark ? "dark" : "light";
}

/** Where the print sits on a garment, in % of the garment image (tall prints fit the height). */
export function printBox(piece: Piece, tone: "light" | "dark") {
  const g = assets.garments[piece.garment];
  const a = (assets.art[piece.art] as Record<string, { w: number; h: number }>)[tone];
  let w = g.print.w * g.w;
  let h = (w * a.h) / a.w;
  if (h > g.print.maxH * g.h) {
    h = g.print.maxH * g.h;
    w = (h * a.w) / a.h;
  }
  return { left: ((g.print.cx * g.w - w / 2) / g.w) * 100, top: g.print.top * 100, width: (w / g.w) * 100 };
}

export const garmentSize = (piece: Piece) => assets.garments[piece.garment];
