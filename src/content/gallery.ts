/**
 * The gallery: K-SANA's own photographs, from the K-SANA 2024 "Website" folder on Zet
 * (studio shoot, the beachfront and the product flat-lays). Resized into assets/photos by
 * tools/gallery/prep-gallery.mjs, which also lists the original file for each card.
 * Landscape pictures take two card widths. Keep portrait cards + 2 × wide cards a multiple of 12
 * (here 34 + 2×7 = 48) so every row is full in 4, 3 and 2 columns. To add one: run it through that script and add a line.
 */
export type GalleryItem = {
  src: string;
  alt: string;
  wide?: boolean;
};

export const gallery: GalleryItem[] = [
  { src: "/photos/gallery-01", alt: "Four people in a row in the Hunter Gatherer, Family at Dusk, Khoi Culture and Khoe-Khoen tees", wide: true },
  { src: "/photos/gallery-02", alt: "Woman in the olive green Khoe-Khoen tee standing against a wall" },
  { src: "/photos/gallery-03", alt: "Woman in the Hunter Gatherer tee sitting on a brick wall by the sea" },
  { src: "/photos/gallery-04", alt: "Woman in the black Hunter Gatherer tee, looking to the side" },
  { src: "/photos/gallery-05", alt: "Man in the Khoi Culture tee and blue shorts, looking up" },
  { src: "/photos/gallery-06", alt: "The Hunter Gatherer tee, folded" },
  { src: "/photos/gallery-07", alt: "A man in the Hunter Gatherer tee leaning on a woman in the Khoe-Khoen tee", wide: true },
  { src: "/photos/gallery-08", alt: "Man in the white Family at Dusk tee, looking down" },
  { src: "/photos/gallery-09", alt: "A woman and a man in K-SANA tees on the beachfront" },
  { src: "/photos/gallery-10", alt: "The woven K-SANA label on a sleeve" },
  { src: "/photos/gallery-11", alt: "Woman in the Hunter Gatherer tee reaching toward the camera" },
  { src: "/photos/gallery-12", alt: "Man in the Khoi Culture tee with his hands crossed" },
  { src: "/photos/gallery-13", alt: "The Family at Dusk tee, folded" },
  { src: "/photos/gallery-14", alt: "Two people in the white Khoi Culture and Family at Dusk tees, looking down", wide: true },
  { src: "/photos/gallery-15", alt: "Woman in the Khoe-Khoen tee seated on a stool" },
  { src: "/photos/gallery-16", alt: "Man in the Family at Dusk tee seated outdoors under palm trees" },
  { src: "/photos/gallery-17", alt: "Man in the Hunter Gatherer tee looking down, hands together" },
  { src: "/photos/gallery-18", alt: "A phone photographing a model in the Hunter Gatherer tee" },
  { src: "/photos/gallery-19", alt: "Man in the Khoi Culture tee photographed from below, mid-step" },
  { src: "/photos/gallery-20", alt: "The four tees laid out in a row", wide: true },
  { src: "/photos/gallery-21", alt: "Woman in the Hunter Gatherer tee seated on a stool" },
  { src: "/photos/gallery-22", alt: "Two people leaning together in the Khoi Culture and Family at Dusk tees" },
  { src: "/photos/gallery-23", alt: "Man in the Family at Dusk tee seated at an outdoor table" },
  { src: "/photos/gallery-24", alt: "Man in the Family at Dusk tee against a studio wall" },
  { src: "/photos/gallery-25", alt: "Close view of the Hunter Gatherer print", wide: true },
  { src: "/photos/gallery-26", alt: "Woman in the Hunter Gatherer tee and jeans, hands on hips" },
  { src: "/photos/gallery-27", alt: "The Khoe-Khoen tee, folded" },
  { src: "/photos/gallery-28", alt: "Man in the Family at Dusk tee seated, hand in his hair" },
  { src: "/photos/gallery-29", alt: "A man and a woman in the Khoi Culture and Family at Dusk tees" },
  { src: "/photos/gallery-30", alt: "Man in the Family at Dusk tee leaning back on an outdoor bench" },
  { src: "/photos/gallery-31", alt: "Photographing the Hunter Gatherer tee laid over a chair" },
  { src: "/photos/gallery-32", alt: "Two women in K-SANA tees sitting outside, in black and white", wide: true },
  { src: "/photos/gallery-33", alt: "Man in the Khoi Culture tee looking down" },
  { src: "/photos/gallery-34", alt: "The Family at Dusk tee hung over a chair" },
  { src: "/photos/gallery-35", alt: "Man in the Family at Dusk tee, full studio frame" },
  { src: "/photos/gallery-36", alt: "The Khoi Culture tee, folded" },
  { src: "/photos/gallery-37", alt: "Straightening the Family at Dusk tee on a chair" },
  { src: "/photos/gallery-38", alt: "Man in the Khoi Culture tee and blue shorts, full length" },
  { src: "/photos/gallery-39", alt: "The Hunter Gatherer tee hung over a chair" },
  { src: "/photos/gallery-40", alt: "Man in sunglasses and the Family at Dusk tee" },
  { src: "/photos/gallery-41", alt: "A man and a woman in the Hunter Gatherer and Khoe-Khoen tees", wide: true },
];
