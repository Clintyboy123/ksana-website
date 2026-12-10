"use client";
/**
 * The footer's photograph: the woven label as a full-width band. Left off the gallery page,
 * whose wall already shows the same photograph ("The label"), so it never appears twice
 * (Clint, 2026-12-10).
 */
import { usePathname } from "next/navigation";
import { Pic } from "@/components/ui/Pic";

export function FooterPhoto() {
  const path = usePathname();
  if (path?.startsWith("/gallery")) return null;
  return (
    <div className="frame relative h-[50svh] md:h-[clamp(20rem,46svh,32rem)]">
      <Pic
        src="/photos/detail-label"
        alt="The woven K-SANA label on a T-shirt sleeve"
        fill
        sizes="100vw"
        className="object-cover object-[70%_60%] md:object-[50%_54%]"
      />
    </div>
  );
}
