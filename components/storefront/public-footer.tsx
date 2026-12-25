import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
import { FooterBackToTopButton } from "@/components/storefront/footer-back-to-top";
import { getFooterContactLinks } from "@/lib/format";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";

interface PublicFooterProps {
  locale: Locale;
  nav: Dictionary["nav"];
  footer: Dictionary["footer"];
}

export function PublicFooter({ locale, nav, footer }: PublicFooterProps) {
  const { emailHref, whatsappHref } = getFooterContactLinks();

  const exploreLinks = [
    { label: nav.home, href: localePath(locale) },
    { label: nav.catalog, href: localePath(locale, "katalog") },
    { label: nav.about, href: localePath(locale, "about-us") },
    { label: nav.reviews, href: localePath(locale, "review") },
  ];

  const policyLinks = [
    { label: footer.policyLinks.overview, href: localePath(locale, "policy") },
    {
      label: footer.policyLinks.refund,
      href: localePath(locale, "policy/refund"),
    },
    {
      label: footer.policyLinks.shipping,
      href: localePath(locale, "policy/shipping"),
    },
  ];

  const footerLinkClass =
    "inline-flex min-h-11 items-center rounded-md text-sm text-studio-muted underline-offset-4 decoration-accent transition-colors duration-150 ease-out hover:text-studio-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:min-h-8";

  const footerIconBtnClass =
    "inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 ease-out hover:border-accent-dim hover:bg-accent-dim hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio";

  return (
    <footer
      id="public-footer"
      className="relative bg-studio text-studio-foreground"
    >
      {/* Top 2px Warm Copper Accent Hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-gradient-to-r from-studio-border via-accent to-studio-border"
      />

      {/* Independent SVG Luminance-to-Alpha White Knockout Filter (Decoupled from PublicNavbar) */}
      <svg
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="kr-footer-logo-white"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.15 0 0 1.10 0"
            />
          </filter>
        </defs>
      </svg>

      <div className="w-full px-4 py-12 sm:px-6 lg:px-10 lg:py-14 xl:px-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:flex lg:items-start lg:justify-between lg:gap-12">
          {/* Column 1: Brand Identity */}
          <div className="space-y-3.5 lg:max-w-[260px] xl:max-w-xs">
            <Link
              href={localePath(locale)}
              aria-label={nav.logoAriaLabel}
              className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
            >
              <Image
                src="/images/logo.png"
                alt="Kopi Rakyat"
                width={185}
                height={108}
                style={{ filter: "url(#kr-footer-logo-white)" }}
                className="h-11 w-auto object-contain mix-blend-screen"
              />
            </Link>
            <p className="font-display text-[1rem] font-semibold leading-snug text-studio-foreground">
              {footer.tagline}
            </p>
            <p className="text-sm leading-relaxed text-studio-muted">
              {footer.description}
            </p>
          </div>

          {/* Column 2: Explore */}
          <div className="space-y-3.5 lg:shrink-0">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-accent-dim">
              {footer.columns.explore}
            </h2>
            <ul className="space-y-1 sm:space-y-1.5">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Information & Policies */}
          <div className="space-y-3.5 lg:shrink-0">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-accent-dim">
              {footer.columns.information}
            </h2>
            <ul className="space-y-1 sm:space-y-1.5">
              {policyLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={footerLinkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact, Location & Hours */}
          <div className="space-y-4 lg:max-w-[260px] xl:max-w-xs">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-accent-dim">
              {footer.columns.contact}
            </h2>

            <div className="flex items-center gap-2.5">
              <a
                href={emailHref}
                aria-label={footer.contact.emailAriaLabel}
                title={footer.contact.emailAriaLabel}
                className={footerIconBtnClass}
              >
                <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={footer.contact.whatsappAriaLabel}
                title={footer.contact.whatsappAriaLabel}
                className={footerIconBtnClass}
              >
                <MessageCircle
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
            </div>

            <div className="space-y-2.5 text-sm text-studio-muted">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-accent-dim"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-studio-foreground">
                    {footer.contact.locationLabel}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-studio-muted">
                    {footer.contact.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-accent-dim"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-studio-foreground">
                    {footer.contact.hoursLabel}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-studio-muted">
                    {footer.contact.hours}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar: Visually Centered Copyright + Right-Aligned Back-to-Top Leaf */}
        <div className="mt-10 border-t border-studio-border pt-6">
          <div className="grid grid-cols-1 items-center gap-4 text-center sm:grid-cols-[1fr_auto_1fr]">
            <div aria-hidden="true" className="hidden sm:block" />

            <p className="order-2 text-xs text-studio-muted sm:order-none">
              {footer.copyright}
            </p>

            <div className="order-1 flex justify-center sm:order-none sm:justify-end">
              <FooterBackToTopButton
                label={footer.backToTop}
                ariaLabel={footer.backToTopAriaLabel}
              />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
