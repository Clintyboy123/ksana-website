/**
 * Brand facts in one place. Everything here comes from K-SANA's own material
 * (brand book, business card, labels). Items marked TO CONFIRM are the best reading
 * of that material and should be checked before launch.
 */
export const site = {
  name: "K-SANA",
  legalName: "K-SANA Apparel",
  url: "https://ksana.co.za", // domain printed on the brand's story artwork
  headline: "Rooted in history, elevated in style.",
  tagline: "Unearth the past, adorn the\u00a0present.", // the non-breaking space keeps the last two words together (no widows) // from the K-SANA crest artwork
  description:
    "K-SANA is contemporary apparel from the Eastern Cape, inspired by Khoi-San heritage. Original illustration, printed on cotton, made to be worn.",
  founded: 2023,
  location: "Gqeberha (Port Elizabeth), South\u00a0Africa",
  email: "ksana2023apparel@gmail.com",
  phoneDisplay: "073\u00a0995\u00a09797", // non-breaking: a phone number never splits // TO CONFIRM: from the K-SANA email signature card
  whatsapp: "27739959797", // TO CONFIRM: same number, international format, for wa.me links
  // Social links: add the full profile URLs when available. Empty entries are not shown.
  socials: [
    { label: "Instagram", href: "https://www.instagram.com/ksana_2023_/" },
    { label: "Facebook", href: "https://www.facebook.com/profile.php?id=100091919060633" },
  ],
  nav: [
    { label: "Home", href: "/" },
    { label: "About", href: "/about/" },
    { label: "Gallery", href: "/gallery/" },
    { label: "Shop", href: "/shop/" },
    { label: "Contact", href: "/contact/" },
  ],
  /** Optional form backend (Formspree, a PHP mailer, etc). When empty, forms open the visitor's email app. */
  formEndpoint: process.env.NEXT_PUBLIC_FORM_ENDPOINT ?? "",
} as const;

export const whatsappLink = (text?: string) =>
  `https://wa.me/${site.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const mailtoLink = (subject: string, body: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
