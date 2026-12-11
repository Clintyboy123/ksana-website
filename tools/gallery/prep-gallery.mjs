import sharp from "sharp";
import path from "node:path";
const SRC = "/Volumes/Zet/Work/K-SANA 2024/Website";
const OUT = "/Users/clintflemmer/Projects/ksana-website/assets/photos";
// Dropped: IMG_3857.web.jpg (duplicate), WEB-FOOTER.jpg (second crop of WEB-FOOTER2), IMG_3862.jpg
// (near-identical to IMG_3857), the 2025-02-14 office lift selfie (no K-SANA garment).
const W = (t) => `WhatsApp Image 2025-02-19 at ${t}.jpeg`;
const order = ["IMG_3857.jpg","IMG_3665.jpg",W("11.20.14 AM"),"IMG_3714.jpg","IMG_3762.jpg",W("11.22.38 AM"),"IMG_3817.jpg","IMG_3586.jpg",W("11.20.03 AM"),"IMG_3874.jpg","IMG_3722.jpg","IMG_3746.jpg",W("11.22.39 AM"),"IMG_3828.jpg","IMG_3679.jpg",W("11.20.46 AM"),"IMG_3803.jpg","IMG_3729.jpg","IMG_3758.jpg",W("11.22.47 AM"),"IMG_3737.jpg","IMG_3832.jpg",W("11.20.23 AM"),"IMG_3599.jpg","IMG_3708.jpg","IMG_3699.jpg",W("11.22.42 AM"),"IMG_3622.jpg","IMG_3842.jpg",W("11.20.49 AM"),"IMG_3889.jpg","WEB-FOOTER2.jpg","IMG_3763.jpg",W("11.22.24 AM"),"IMG_3580.jpg",W("11.22.45 AM"),"IMG_3892.jpg","IMG_3769.jpg",W("11.22.30 AM"),"IMG_3638.jpg","IMG_3819.jpg"];
let i = 0;
for (const f of order) {
  i++;
  const name = `gallery-${String(i).padStart(2, "0")}`;
  // The four-tee flat-lay was shot with the tees in a column: a quarter turn lays them in a row.
  const turn = f === W("11.22.47 AM") ? 270 : 0;
  const info = await sharp(path.join(SRC, f)).rotate().rotate(turn).resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(OUT, `${name}.jpg`));
  console.log(name, f, info.width, info.height, Math.round(info.size / 1024) + "KB");
}
