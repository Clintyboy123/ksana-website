import type { NextConfig } from "next";
import sizes from "./image-sizes.json";

/**
 * Static export: `npm run build` writes plain HTML/CSS/JS to /out, which any normal
 * host (cPanel/Apache, Netlify, Vercel) can serve. No server is needed at runtime.
 */
const nextConfig: NextConfig = {
  output: "export",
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
