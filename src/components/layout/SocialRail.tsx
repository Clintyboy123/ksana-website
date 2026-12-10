import { site, whatsappLink } from "@/content/site";

/**
 * The social rail: K-SANA's profiles as a column of icons on the left edge, centred
 * vertically, on every page (large screens; on phones they live in the footer and menu).
 * A slim white pill, so it reads on any section. Instagram and Facebook appear once
 * their profile URLs are filled in, in src/content/site.ts.
 */
const ICONS: Record<string, React.ReactNode> = {
  Instagram: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  Facebook: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.6h2.6l.4-3h-3V8.5c0-.9.3-1.5 1.5-1.5h1.6V4.3c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z" />
    </svg>
  ),
  TikTok: (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M16.2 3c.3 2.2 1.6 3.6 3.8 3.8v3c-1.4.1-2.7-.3-3.8-1v6.1c0 3.4-2.6 5.6-5.6 5.6S5 18 5 15.2c0-3.3 3-5.6 6.2-5.1v3.1c-1.5-.4-3.1.6-3.1 2.1 0 1.3 1 2.3 2.4 2.3 1.5 0 2.5-1 2.5-2.7V3z" />
    </svg>
  ),
  WhatsApp: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20l1.2-4.1A8.3 8.3 0 1 1 8.4 19z" />
      <path
        d="M9.1 8.3c.2-.4.4-.4.6-.4h.5c.2 0 .4 0 .5.4l.7 1.6c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.6 1 1.4 1.8 2.5 2.4.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.3.2.3.4 0 .5-.2 1.2-.8 1.5-.6.4-1.5.5-2.5.1-2-.8-3.6-2.4-4.4-4.2-.4-.9-.3-1.9.1-2.5z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  ),
};

export function SocialRail() {
  const links = [
    ...site.socials.filter((s) => s.href).map((s) => ({ label: s.label, href: s.href })),
    { label: "WhatsApp", href: whatsappLink() },
  ].filter((l) => ICONS[l.label]);
  if (!links.length) return null;
  return (
    <nav aria-label="K-SANA on social media" className="social-rail fixed left-3 top-1/2 z-30 hidden -translate-y-1/2 lg:block">
      <ul className="flex flex-col items-center gap-1.5">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target="_blank" rel="noreferrer" aria-label={`K-SANA on ${l.label}`} title={l.label} className="social-rail__a">
              {ICONS[l.label]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
