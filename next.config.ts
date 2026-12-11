import type { NextConfig } from "next";
import sizes from "./image-sizes.json";

/**
 * Static export: `npm run build` writes plain HTML/CSS/JS to /out, which any normal
 * host (cPanel/Apache, Netlify, Vercel) can serve. No server is needed at runtime.
 */
const nextConfig: NextConfig = {
  output: "export",
  // GitHub Pages preview lives under /ksana-website; the real site sits at the domain root.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  trailingSlash: true, // /shop → /shop/index.html, served without rewrite rules
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
  images: {
    // Pictures are pre-built as AVIF by scripts/optimize-images.mjs; this loader points at them.
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    deviceSizes: sizes.deviceSizes,
    imageSizes: sizes.imageSizes,
  },
  poweredByHeader: false,
  // The dev-only Next.js badge would sit on the music button (bottom-left); keep it out of the way.
  devIndicators: { position: "bottom-right" },
};

export default nextConfig;
