import type { Metadata } from "next";
import { ContactForm } from "@/components/ContactForm";
import { Split } from "@/components/motion/Split";
import { site, whatsappLink } from "@/content/site";

export const metadata: Metadata = {
  title: "Contact",
  description: "Talk to K-SANA: brand enquiries, collaborations and help with orders. Email, WhatsApp, Gqeberha.",
};

export default function Contact() {
  const socials = site.socials.filter((s) => s.href);
  return (
    <section className="pb-[var(--section)] pt-[calc(var(--nav-h)+var(--block))]">
      <div className="shell grid-12 items-start gap-y-[var(--block)]">
        <div className="col-span-12 text-center md:col-span-5 md:text-left">
          {/* Still, no write-on (Clint, 2026-12-10): `hold` keeps the dry-brush texture at rest. */}
          <Split as="h1" mode="write" hold className="t-display" text="Say hello." />
          <div data-reveal>
            <p data-r className="t-statement mx-auto mt-[var(--block)] max-w-[22ch] md:mx-0">
              Questions, brand enquiries, collaborations. We read everything.
            </p>
            <dl data-r className="mt-[var(--stack-3)] grid grid-cols-1 gap-y-6">
              <div>
                <dt className="t-small text-muted">Email</dt>
                <dd>
                  <a className="link break-all" href={`mailto:${site.email}`}>
                    {site.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="t-small text-muted">WhatsApp</dt>
                <dd>
                  <a className="link" href={whatsappLink()} target="_blank" rel="noreferrer">
                    {site.phoneDisplay}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="t-small text-muted">Based in</dt>
                <dd>{site.location}</dd>
              </div>
              {socials.length > 0 && (
                <div>
                  <dt className="t-small text-muted">Follow</dt>
                  <dd className="flex flex-col items-center gap-1 md:flex-row md:justify-start md:gap-5">
                    {socials.map((s) => (
                      <a key={s.label} className="link" href={s.href} target="_blank" rel="noreferrer">
                        {s.label}
                      </a>
                    ))}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
        <div className="col-span-12 md:col-span-6 md:col-start-7 md:pt-[1.2vw]" data-reveal>
          {/* No panel (Clint 2026-12-11): the form sits straight on the page. */}
          <div data-r>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
