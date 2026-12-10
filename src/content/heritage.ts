/**
 * About page gallery: the people and the art the brand is inspired by.
 * Licensed Freepik premium stock, 2026-12-10, approved by Clint (see assets/licences/about-heritage-stock.md).
 * The stock titles say "Bushmen"; the site says "San".
 * `layout` places each photo in the gallery grid (see Heritage.tsx).
 */
export type HeritagePhoto = {
  src: string;
  alt: string;
  /** Focal point for object-position when the frame crops the photo. */
  focus: string;
  layout: "wide" | "tall" | "small-a" | "small-b";
};

export const heritage: HeritagePhoto[] = [
  { src: "/photos/san-kalahari-01", alt: "A line of San people in hide clothing walking into the Kalahari bush at golden hour", focus: "50% 55%", layout: "wide" },
  { src: "/photos/san-kalahari-02", alt: "San men with bows and quivers walking away through tall dry grass in the Kalahari", focus: "50% 45%", layout: "tall" },
  { src: "/photos/san-kalahari-03", alt: "A small group of San walking through green bush in the Kalahari, carrying spears and bags", focus: "52% 60%", layout: "small-a" },
  { src: "/photos/san-rock-art-cederberg", alt: "San rock painting in the Cederberg: a row of red-ochre elephants and figures on a sandstone overhang", focus: "72% 45%", layout: "small-b" },
];
