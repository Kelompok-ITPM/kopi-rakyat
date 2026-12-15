import Image from "next/image";
import Link from "next/link";
import { Clock, Mail, MapPin, MessageCircle } from "lucide-react";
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

  return (
    <footer className="border-t border-surface-border bg-surface-muted text-copy-primary">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Identity */}
          <div className="space-y-3">
            <Link
              href={localePath(locale)}
              aria-label={nav.logoAriaLabel}
              className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <Image
                src="/images/logo.png"
                alt="Kopi Rakyat"
                width={185}
                height={108}
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="text-sm font-semibold text-copy-primary">
              {footer.tagline}
            </p>
            <p className="text-sm leading-relaxed text-copy-muted">
              {footer.description}
            </p>
          </div>

          {/* Column 2: Explore */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-primary">
              {footer.columns.explore}
            </h2>
            <ul className="space-y-2.5">
              {exploreLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block rounded-md text-sm text-copy-muted transition-colors duration-150 ease-out hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Information & Policies */}
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-primary">
              {footer.columns.information}
            </h2>
            <p className="text-xs leading-relaxed text-copy-muted">
              {footer.informationNote}
            </p>
            <ul className="space-y-2.5 pt-1">
              {policyLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-block rounded-md text-sm text-copy-muted transition-colors duration-150 ease-out hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 4: Contact, Location & Hours */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-primary">
              {footer.columns.contact}
            </h2>

            <div className="flex items-center gap-2.5">
              <a
                href={emailHref}
                aria-label={footer.contact.emailAriaLabel}
                title={footer.contact.emailAriaLabel}
                className="inline-flex size-10 items-center justify-center rounded-xl border border-surface-border bg-surface text-brand transition-colors duration-150 ease-out hover:border-brand hover:bg-brand hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={footer.contact.whatsappAriaLabel}
                title={footer.contact.whatsappAriaLabel}
                className="inline-flex size-10 items-center justify-center rounded-xl border border-surface-border bg-surface text-success transition-colors duration-150 ease-out hover:border-success hover:bg-success hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <MessageCircle
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </a>
            </div>

            <div className="space-y-2.5 text-sm text-copy-muted">
              <div className="flex items-start gap-2.5">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-copy-primary">
                    {footer.contact.locationLabel}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-copy-muted">
                    {footer.contact.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-xs font-semibold text-copy-primary">
                    {footer.contact.hoursLabel}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-copy-muted">
                    {footer.contact.hours}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Copyright Bar */}
        <div className="mt-10 border-t border-surface-border pt-6 text-center">
          <p className="text-xs text-copy-muted">{footer.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
