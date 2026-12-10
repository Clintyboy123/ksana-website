/** Rands, the way South African shops print them: R 380 or R 1 140. */
export const zar = (rands: number) =>
  "R " + Math.round(rands).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** No widows: tie the last two words with a non-breaking space. */
export const nw = (text: string) => text.replace(/ (\S+)\s*$/, "\u00a0$1");

export const cn = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
