import Image from "next/image";
import meta from "@/content/image-meta.json";

type Meta = Record<string, { w: number; h: number }>;

/**
 * Every picture on the site. Knows each image's real size (image-meta.json, written by
 * the image build), so space is reserved and nothing jumps while loading.
 */
export function Pic({
  src,
  alt,
  sizes,
  className,
  priority = false,
  eager = false,
  fill = false,
  style,
}: {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Load at once without a preload hint (for pictures moved by animation, not by scrolling). */
  eager?: boolean;
  fill?: boolean;
  style?: React.CSSProperties;
}) {
  const m = (meta as Meta)[src] ?? { w: 1600, h: 2000 };
  if (fill) return <Image src={src} alt={alt} fill sizes={sizes} className={className} preload={priority} loading={priority || eager ? "eager" : "lazy"} style={style} />;
  return <Image src={src} alt={alt} width={m.w} height={m.h} sizes={sizes} className={className} preload={priority} loading={priority || eager ? "eager" : "lazy"} style={style} />;
}

export const picRatio = (src: string) => {
  const m = (meta as Meta)[src];
  return m ? m.w / m.h : 0.8;
};
