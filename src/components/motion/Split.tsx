import { createElement } from "react";

type Mode = "words" | "chars" | "fill" | "write" | "blur";

/**
 * Splits text on the server (no layout shift, no client splitting). MotionRoot animates it:
 *
 *   words  each word rises out of its own mask
 *   chars  each letter rises, tilts upright and comes into focus, staggered
 *   fill   words ink in one by one as the sentence scrolls through the screen
 *   write  each word is painted on left to right by a dry brush (for the script H1s,
 *          whose joined letters must not be split apart; masks and filter in globals.css)
 *   blur   each word comes into focus from a blur, in a random order, quickly
 *          (add the class "brush" for the dry-brush texture of the script headings)
 *
 * Add `hold` when a component runs its own timeline. Screen readers get the plain text
 * (a visually hidden copy).
 */
export function Split({
  text,
  as = "span",
  className = "",
  hold = false,
  id,
  mode = "chars",
}: {
  text: string;
  as?: "span" | "h1" | "h2" | "h3" | "p" | "div";
  className?: string;
  hold?: boolean;
  id?: string;
  mode?: Mode;
}) {
  // No widows: the last two words travel as one (a non-breaking space), so a line never
  // ends with one word alone. Short labels (two words or fewer) are left as they are.
  const raw = text.split(" ");
  const words = raw.length > 2 ? [...raw.slice(0, -2), `${raw[raw.length - 2]}\u00a0${raw[raw.length - 1]}`] : raw;
  const props = { id, className: `split split-${mode} ${className}`, "data-split": mode, ...(hold ? { "data-hold": "" } : {}) };
  // Screen readers get the sentence once, from a visually hidden copy (an aria-label on a
  // plain paragraph or span is not reliably read); the animated words are hidden from them.
  return createElement(
    as,
    props,
    <span key="sr" className="sr-only">
      {text}
    </span>,
    words.map((w, i) => (
      <span key={i} aria-hidden="true">
        {mode === "chars" ? (
          // The letters of one word never break across lines.
          <span className="w">
            {[...w].map((c, k) => (
              <span key={k} className="c">
                {c}
              </span>
            ))}
          </span>
        ) : (
          <span className="w">
            <span>{w}</span>
          </span>
        )}
        {i < words.length - 1 ? " " : ""}
      </span>
    )),
  );
}
