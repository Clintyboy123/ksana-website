/**
 * next/image loader for the static export.
 * "/photos/<name>" maps to the AVIF pre-built for the
 * requested width (scripts/optimize-images.mjs). Anything else is served as-is.
 */
import { BASE } from "./base";

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  if (/^\/(photos|art|renders)\//.test(src)) return `${BASE}${src}-${width}.avif`;
  return `${src.startsWith("/") ? BASE : ""}${src}?w=${width}`;
}
