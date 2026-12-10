import Link from "next/link";
import { site, whatsappLink } from "@/content/site";
import { LogoLockup } from "@/components/brand/Logo";
import { FooterPhoto } from "@/components/layout/FooterPhoto";

/**
 * The close: one photograph as a full-width band (cropped through the two woven labels), then
 * the contact and shop details on the centre axis, then a small signature on the bottom bar.
 * No menu here: the header carries it (the large footer menu was removed, Clint 2026-12-10).
 * The photograph is left off the gallery page, which already shows it (FooterPhoto).
 */
export function Footer() {
  const socials = site.socials.filter((s) => s.href);
  return (
    <footer className="on-dark bg-ink text-stone tex-light">
      <FooterPhoto />

      <div
        className="shell flex flex-col items-center gap-y-12 py-16 text-center md:gap-y-14 md:py-20"
        data-reveal
      >
        <div
          className="grid gap-10 sm:grid-cols-2 sm:gap-x-[clamp(3rem,8vw,7rem)]"
          data-r
        >
          <div>
            <p className="t-small t-name">Talk to us</p>
            <ul className="t-small mt-3 space-y-0 text-mist md:space-y-1.5">
              <li>
                <a className="link text-stone" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
              </li>
              <li>
                <a
                  className="link text-stone"
                  href={whatsappLink()}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp {site.phoneDisplay}
                </a>
              </li>
              <li>{site.location}</li>
            </ul>
          </div>
          <div>
            <p className="t-small t-name">Shop</p>
            <ul className="t-small mt-3 space-y-0 md:space-y-1.5">
              <li>
                <Link className="link" href="/shop/">
                  The collection
                </Link>
              </li>
              <li>
                <Link className="link" href="/cart/">
                  Your cart
                </Link>
              </li>
              {socials.map((s) => (
                <li key={s.label}>
                  <a
                    className="link"
                    href={s.href}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* The sign-off: a small signature and the small print, on one bar under a rule. */}
      <div className="shell pb-8 pt-12 md:pb-10 md:pt-16">
        <div className="flex flex-col items-center gap-6 border-t border-white/15 pt-8 text-center md:flex-row md:items-end md:justify-between md:text-left">
          <div data-wipe>
            <LogoLockup
              className="h-auto w-[10.5rem] text-stone md:w-[12.5rem]"
              title="K-SANA"
            />
          </div>
          <div className="t-small flex flex-col gap-1 text-mist md:items-end md:text-right">
            <p>
              © {new Date().getFullYear()} {site.legalName}. {site.tagline}
            </p>
            <p>Artwork and photography are the property of K-SANA.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
