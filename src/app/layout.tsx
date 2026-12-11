import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import localFont from "next/font/local";
import { site } from "@/content/site";
import { Nav } from "@/components/layout/Nav";
import { SocialRail } from "@/components/layout/SocialRail";
import { MusicButton } from "@/components/layout/MusicButton";
import { Footer } from "@/components/layout/Footer";
import { Transition } from "@/components/layout/Transition";
import "./globals.css";

// The brand book's two typefaces: Montserrat for everything, Bolognaise (the hand-drawn
// script) for the H1 on each page. Bolognaise is the demo build: licence before launch.
const montserrat = Montserrat({
  subsets: ["latin"],
  variable: "--font-montserrat",
  display: "swap",
});
const bolognaise = localFont({
  src: "../fonts/Bolognaise.woff2",
  variable: "--font-bolognaise",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} | ${site.headline}`, template: `%s | ${site.name}` },
  description: site.description,
  openGraph: { type: "website", siteName: site.name, title: `${site.name}: ${site.headline}`, description: site.description, locale: "en_ZA" },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  formatDetection: { telephone: false },
  // The GitHub Pages preview stays out of search results.
  ...(process.env.NEXT_PUBLIC_BASE_PATH ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-ZA" className={`${montserrat.variable} ${bolognaise.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:bg-ink focus:px-4 focus:py-3 focus:text-paper">
          Skip to content
        </a>
        {/* Roughens the edges of the painted script headings, like paint dragged by a brush. */}
        <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
          <filter id="brush-edge" x="-5%" y="-20%" width="110%" height="140%">
            <feTurbulence type="fractalNoise" baseFrequency="0.035 0.6" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="3.5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <Transition />
        <Nav />
        <SocialRail />
        <MusicButton />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
