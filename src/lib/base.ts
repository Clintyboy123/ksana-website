/**
 * Where the site is served from. Empty for the real site (served at the domain root); set
 * NEXT_PUBLIC_BASE_PATH=/ksana-website for the GitHub Pages preview. Every hard-coded file
 * path goes through asset(), and router calls take paths without it (Next adds it).
 */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => (p.startsWith("/") ? BASE + p : p);
export const stripBase = (p: string) => (BASE && p.startsWith(BASE) ? p.slice(BASE.length) || "/" : p);
