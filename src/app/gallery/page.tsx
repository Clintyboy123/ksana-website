import type { Metadata } from "next";
import Link from "next/link";
import { GalleryWall } from "@/components/gallery/GalleryWall";
import { Split } from "@/components/motion/Split";
import { gallery } from "@/content/gallery";

export const metadata: Metadata = {
  title: "Gallery",
  description: "K-SANA campaign photography from our studio shoots, hung like an exhibition.",
};

/**
 * The gallery: one screen. On the left, the title and a line; on the right, the wall of
 * photographs running in columns from the top of the screen to the bottom. On phones the
 * title sits above and the wall fills the rest of the screen.
 */
export default function Gallery() {
  return (
    <section className="shell grid h-svh min-h-[38rem] grid-rows-[auto_1fr] gap-y-[var(--stack-3)] pb-0 pt-[calc(var(--nav-h)+var(--stack-3))] md:grid-cols-12 md:grid-rows-1 md:gap-x-[var(--gap)] md:pt-[var(--nav-h)]" aria-labelledby="gallery-h">
      <div className="flex flex-col items-center text-center md:col-span-5 md:items-start md:justify-center md:pb-[var(--nav-h)] md:text-left">
        {/* Still, no write-on (Clint, 2026-12-10): `hold` keeps the dry-brush texture at rest. */}
        <Split as="h1" mode="write" hold id="gallery-h" className="t-display" text="The gallery" />
        <p className="t-body mx-auto mt-[var(--stack-2)] max-w-[24rem] text-muted md:mx-0" data-reveal>
          <span data-r className="block">
            {gallery.length} photographs from our studio shoots. Open any piece to see it full screen, or pause the wall to look closer.
          </span>
        </p>
        <div className="mt-[var(--stack-3)] hidden md:block" data-reveal>
          {/* data-r on a wrapper, so the reveal never fights the button's own hover transition */}
          <div data-r>
          <Link href="/shop/" className="btn">
            Shop the collection
            <span className="arrow" aria-hidden="true">
              →
            </span>
          </Link>
          </div>
        </div>
      </div>
      <div className="relative min-h-0 md:col-span-7 md:col-start-6">
        <GalleryWall />
      </div>
    </section>
  );
}
