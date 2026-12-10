/**
 * Pre-builds responsive AVIF pictures for the static export.
 *   assets/photos/<name>.jpg   → public/photos/<name>-<width>.avif   (campaign photography)
 *   assets/artwork/<name>.png  → public/art/<name>-<width>.avif      (original artwork, transparent)
 *   assets/renders/<name>.png  → public/renders/<name>-<width>.avif  (product stills, transparent)
 * Widths come from image-sizes.json (the same list next/image uses), so every srcset entry exists.
 * Never upscales. Skips files that are already up to date. Also writes src/content/image-meta.json
 * (intrinsic sizes) so pages can reserve the right space and avoid layout shift.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const { deviceSizes, imageSizes } = JSON.parse(fs.readFileSync(path.join(root, "image-sizes.json"), "utf8"));
const widths = [...imageSizes, ...deviceSizes];
const sets = [
  { src: "assets/photos", out: "public/photos", key: "photos", quality: 56 },
  { src: "assets/artwork", out: "public/art", key: "art", quality: 62 },
  { src: "assets/renders", out: "public/renders", key: "renders", quality: 60 },
];
const meta = {};
let made = 0;
let count = 0;

for (const set of sets) {
  const srcDir = path.join(root, set.src);
  const outDir = path.join(root, set.out);
  if (!fs.existsSync(srcDir)) continue;
  fs.mkdirSync(outDir, { recursive: true });
  const files = fs.readdirSync(srcDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !f.startsWith("."));
  for (const file of files) {
    count++;
    const name = file.replace(/\.[^.]+$/, "");
    const input = path.join(srcDir, file);
    const srcTime = fs.statSync(input).mtimeMs;
    const { width: srcW, height: srcH } = await sharp(input).rotate().metadata();
    meta[`/${set.key}/${name}`] = { w: srcW, h: srcH };
    await Promise.all(
      widths.map(async (w) => {
        const out = path.join(outDir, `${name}-${w}.avif`);
        if (fs.existsSync(out) && fs.statSync(out).mtimeMs > srcTime) return;
        await sharp(input)
          .rotate()
          .resize({ width: Math.min(w, srcW), withoutEnlargement: true })
          .avif({ quality: w <= 384 ? set.quality - 4 : set.quality, effort: 4 })
          .toFile(out);
        made++;
      }),
    );
  }
}
fs.mkdirSync(path.join(root, "src/content"), { recursive: true });
fs.writeFileSync(path.join(root, "src/content/image-meta.json"), JSON.stringify(meta, null, 1));
console.log(`images: ${count} sources, ${made} files written`);
