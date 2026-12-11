/**
 * The product data layer. One entry per garment; the shop, product pages, the runway
 * panel and the cart all read from here.
 *
 * The shop shows each tee through real photography only (assets/photos, referenced as
 * "/photos/<name>"). The illustration files were withdrawn from the website folder on
 * 2026-11-23, so no artwork, renders or art-only designs appear on the site.
 *
 * Prices: T-shirts R380, confirmed by Clint 2026-12-10 (the range's PRICE.Tee).
 * SAMPLE DATA TO CONFIRM BEFORE LAUNCH: stock counts, fabric details.
 */
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = (typeof SIZES)[number];

export type Category = "tees";
export const categories: { id: Category; label: string; blurb: string }[] = [{ id: "tees", label: "T-shirts", blurb: "Original illustration on heavyweight cotton." }];

export type Picture = { src: string; alt: string; fit?: "contain" | "cover" };

export type Product = {
  slug: string;
  name: string;
  category: Category;
  /** Price in rands (ZAR), VAT inclusive. */
  price: number;
  colour: string;
  /** Ground the piece is shown on (one neutral across the shop, so the garment carries the colour). */
  field: string;
  ink: "light" | "dark";
  /** One line for lists and the showcase. */
  line: string;
  /** Editorial description: what is on the garment and why. */
  story: string[];
  details: string[];
  /** Product photographs, the first is the cover. */
  images: Picture[];
  /** Units in stock per size. 0 = sold out. */
  stock: Record<Size, number>;
  status: "available" | "coming-soon";
  featured?: boolean;
};

const teeDetails = [
  "100% combed cotton jersey, regular unisex fit",
  "Printed in South Africa",
  "Woven K-SANA label on the sleeve",
  "Cold wash inside out, do not iron the print",
];

export const products: Product[] = [
  {
    slug: "hunter-gatherer",
    name: "Hunter Gatherer",
    category: "tees",
    price: 380,
    colour: "Black",
    field: "#f3f2ef",
    ink: "dark",
    line: "Brush lettering, a drawn bow, and the year 1652.",
    story: [
      "Two words in dry brush, pulled across the chest the way pigment is pulled across rock. An archer stands on the last letter with his bow at full draw.",
      "Under it, small, is 1652: the year the ships anchored in Table Bay. The people on this shirt were here long before that date, and the shirt says so.",
    ],
    details: teeDetails,
    images: [
      { src: "/photos/hunter-04", alt: "Man in the black Hunter Gatherer tee, looking down" },
      { src: "/photos/hunter-01", alt: "Close view of the Hunter Gatherer print on a black tee" },
      { src: "/photos/hunter-03", alt: "Woman seated on a stool in the Hunter Gatherer tee" },
      { src: "/photos/hunter-02", alt: "Woman in the Hunter Gatherer tee reaching toward the camera" },
    ],
    stock: { XS: 4, S: 9, M: 14, L: 12, XL: 6, XXL: 3 },
    status: "available",
    featured: true,
  },
  {
    slug: "khoi-culture",
    name: "Khoi Culture",
    category: "tees",
    price: 380,
    colour: "White",
    field: "#f3f2ef",
    ink: "dark",
    line: "Three walkers, three standing stones of colour.",
    story: [
      "Three figures cross three upright stones: sky, ochre and red earth. Each stone is cracked the way sandstone cracks, and each carries a spiral above it.",
      "The walkers are drawn as silhouettes, the oldest way people have drawn themselves. One carries a spear. All three are going somewhere together.",
    ],
    details: teeDetails,
    images: [
      { src: "/photos/culture-03", alt: "Man in the white Khoi Culture tee and blue shorts" },
      { src: "/photos/culture-04", alt: "Man in the Khoi Culture tee looking down, hands in pockets" },
      { src: "/photos/culture-01", alt: "Man in the Khoi Culture tee, hands clasped" },
      { src: "/photos/culture-05", alt: "Man in the Khoi Culture tee and blue shorts, full length" },
    ],
    stock: { XS: 2, S: 8, M: 12, L: 10, XL: 5, XXL: 0 },
    status: "available",
    featured: true,
  },
  {
    slug: "khoe-khoen",
    name: "Khoe-Khoen",
    category: "tees",
    price: 380,
    colour: "Olive Green",
    field: "#f3f2ef",
    ink: "dark",
    line: "“The people”, in letters cut by hand.",
    story: [
      "Khoe-Khoen is the name the people gave themselves. On this shirt it is cut in thick, uneven letters, like something pressed into clay, with the translation set underneath in quotation marks.",
      "Water lines run below the words and an archer stands at the edge, bow raised. It is printed in white on olive, the colour of the veld after rain.",
    ],
    details: teeDetails,
    images: [
      { src: "/photos/people-01", alt: "Woman in the olive Khoe-Khoen tee standing against a wall" },
      { src: "/photos/people-02", alt: "Woman seated in the olive Khoe-Khoen tee" },
    ],
    stock: { XS: 3, S: 7, M: 10, L: 9, XL: 4, XXL: 2 },
    status: "available",
    featured: true,
  },
  {
    slug: "family-at-dusk",
    name: "Family at Dusk",
    category: "tees",
    price: 380,
    colour: "White",
    field: "#f3f2ef",
    ink: "dark",
    line: "A family walks the ridge as the sky turns.",
    story: [
      "A father with a digging stick over his shoulder, a mother, a child reaching for her hand. They walk a ridge at sunset with a flat-topped mountain behind them.",
      "The whole scene sits inside one loose brushstroke, signed K-SANA across the top. It is the warmest piece in the collection: nobody in it is alone.",
    ],
    details: teeDetails,
    images: [
      { src: "/photos/dusk-01", alt: "Man in the white Family at Dusk tee, looking down" },
      { src: "/photos/dusk-03", alt: "Man seated on the floor in the Family at Dusk tee" },
      { src: "/photos/dusk-02", alt: "Man in the Family at Dusk tee in profile" },
    ],
    stock: { XS: 5, S: 10, M: 15, L: 12, XL: 7, XXL: 3 },
    status: "available",
    featured: true,
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
export const featured = products.filter((p) => p.featured);
export const totalStock = (p: Product) => SIZES.reduce((n, s) => n + p.stock[s], 0);

export function stockLabel(p: Product, size?: Size): { text: string; tone: "ok" | "low" | "out" | "soon" } {
  if (p.status === "coming-soon") return { text: "Coming soon", tone: "soon" };
  const n = size ? p.stock[size] : totalStock(p);
  if (n <= 0) return { text: size ? "Sold out in this size" : "Sold out", tone: "out" };
  if (size && n <= 3) return { text: `Only ${n} left`, tone: "low" };
  return { text: "In stock", tone: "ok" };
}

export const related = (p: Product, count = 3) =>
  products.filter((o) => o.slug !== p.slug && o.status === "available").sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, count);
