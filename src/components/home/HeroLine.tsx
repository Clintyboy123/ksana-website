/**
 * The hero line, "Rooted in history, / elevated in style.", as one centred lockup: the
 * Bolognaise letterforms as SVG outlines (shaped like the browser would, two lines set
 * tight), in the dry-brush texture of the other script headings: grain mask + rough edge.
 * Static; the hero blurs it into focus. Outlines and leading (0.75em, as tight as the two
 * lines go without touching) from tools/hero_line.py.
 */
import data from "@/content/hero-line.json";
import { asset } from "@/lib/base";

const [vx, vy, vw, vh] = data.viewBox;
const em = data.upm; // font units per em
// The grain tile matches the CSS 3.2em; the edge noise matches the 3.5px displacement at ~140px type.
const GRAIN = 3.2 * em;

export function HeroLine({ className = "" }: { className?: string }) {
  return (
    <svg
      data-heroline
      className={`block h-auto max-w-full ${className}`}
      style={{ width: `${(vw / em).toFixed(3)}em` }}
      viewBox={data.viewBox.join(" ")}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <filter id="hl-edge" x="-2%" y="-5%" width="104%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0024 0.041" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="50" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <pattern id="hl-grain" patternUnits="userSpaceOnUse" width={GRAIN} height={GRAIN}>
          <image href={asset("/texture/brush-grain.webp")} width={GRAIN} height={GRAIN} preserveAspectRatio="none" />
        </pattern>
        <mask id="hl-tex" maskUnits="userSpaceOnUse" x={vx} y={vy} width={vw} height={vh}>
          <rect x={vx} y={vy} width={vw} height={vh} fill="url(#hl-grain)" />
        </mask>
      </defs>
      <g mask="url(#hl-tex)" filter="url(#hl-edge)">
        <path d={data.outline} fill="currentColor" />
      </g>
    </svg>
  );
}
