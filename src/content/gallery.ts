/**
 * The gallery, in hanging order: photographs from K-SANA's studio shoots.
 * To add a piece: put the file in assets/photos and add a line here.
 */
export type GalleryItem = {
  src: string;
  title: string;
  kind: "photograph" | "artwork";
  alt: string;
  /** Columns the piece spans on the 12-column wall (desktop). */
  span: 3 | 4 | 5 | 6 | 7 | 8;
};

export const gallery: GalleryItem[] = [
  { src: "/photos/group-01", title: "Four designs, one wall", kind: "photograph", alt: "Four people in four K-SANA tees standing in a row", span: 8 },
  { src: "/photos/hunter-02", title: "Hand to the lens", kind: "photograph", alt: "Woman in the Hunter Gatherer tee reaching toward the camera", span: 4 },
  { src: "/photos/culture-02", title: "Step", kind: "photograph", alt: "Man in the Khoi Culture tee photographed from below, mid-step", span: 4 },
  { src: "/photos/duo-04", title: "Lean", kind: "photograph", alt: "Two people leaning together in the Khoi Culture and Family at Dusk tees", span: 4 },
  { src: "/photos/people-01", title: "Against the wall", kind: "photograph", alt: "Woman in the olive Khoe-Khoen tee standing against a wall", span: 4 },
  { src: "/photos/duo-01", title: "Hunter Gatherer and Khoe-Khoen", kind: "photograph", alt: "A man and a woman in the Hunter Gatherer and Khoe-Khoen tees", span: 7 },
  { src: "/photos/hunter-01", title: "1652", kind: "photograph", alt: "Close view of the Hunter Gatherer print", span: 5 },
  { src: "/photos/dusk-03", title: "Seated", kind: "photograph", alt: "Man seated on the floor in the Family at Dusk tee", span: 5 },
  { src: "/photos/duo-03", title: "Two whites", kind: "photograph", alt: "Two people in white K-SANA tees looking down", span: 7 },
  { src: "/photos/behind-01", title: "Behind the shoot", kind: "photograph", alt: "A phone photographing a model in the Hunter Gatherer tee", span: 4 },
  { src: "/photos/culture-05", title: "Full length", kind: "photograph", alt: "Man in the Khoi Culture tee and blue shorts, full length", span: 4 },
  { src: "/photos/hunter-04", title: "Head down", kind: "photograph", alt: "Man in the Hunter Gatherer tee looking down, hands together", span: 4 },
  { src: "/photos/detail-label", title: "The label", kind: "photograph", alt: "The woven K-SANA label on a sleeve", span: 4 },
  { src: "/photos/group-02", title: "Line-up", kind: "photograph", alt: "Four people in K-SANA tees, close together", span: 8 },
];
