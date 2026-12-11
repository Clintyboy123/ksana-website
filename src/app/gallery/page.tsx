import type { Metadata } from "next";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { Split } from "@/components/motion/Split";

export const metadata: Metadata = {
  title: "Gallery",
  description: "K-SANA photographs: the range in the studio, by the sea and laid out flat.",
};

/**
 * The gallery: the title, then image cards, nothing else (Clint, 2026-12-11). Title left on tablets
 * and up, centred on phones.
 */
export default function Gallery() {
  return (
    <section className="shell pb-[var(--section)] pt-[calc(var(--nav-h)+var(--stack-3))]" aria-labelledby="gallery-h">
      <div className="mb-[var(--stack-3)] flex flex-col items-center text-center md:items-start md:text-left">
        {/* Still, no write-on (Clint, 2026-12-10): `hold` keeps the dry-brush texture at rest. */}
        <Split as="h1" mode="write" hold id="gallery-h" className="t-display" text="The gallery" />
      </div>
      <GalleryGrid />
    </section>
  );
}
