import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, RotateCcw, Truck } from "lucide-react";
import { PolicyNav } from "@/components/storefront/policy-nav";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";

interface PolicyOverviewPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: PolicyOverviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.policy.overview.metaTitle,
    description: dict.policy.overview.metaDescription,
  };
}

export default async function PolicyOverviewPage({
  params,
}: PolicyOverviewPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { policy } = dict;
  const { overview } = policy;

  return (
    <div className="bg-base py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
            {policy.eyebrow}
          </p>
          <h1 className="mt-2.5 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {overview.title}
          </h1>
          <p className="mt-3 text-[1rem] leading-relaxed text-copy-muted">
            {overview.subtitle}
          </p>

          <PolicyNav locale={locale} activeTab="overview" policy={policy} />
        </header>

        <div className="mt-10 space-y-6">
          {overview.sections.map((section) => (
            <section
              key={section.title}
              className="rounded-2xl border border-surface-border bg-surface p-6 sm:p-8"
            >
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-copy-primary sm:text-2xl">
                {section.title}
              </h2>

              <div className="mt-3 space-y-3 text-[1rem] leading-relaxed text-copy-muted">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2.5 border-t border-surface-border pt-4 text-sm leading-relaxed text-copy-primary">
                  {section.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                      />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Summary Cards Linking to Refund & Shipping */}
        <section className="mt-10">
          <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-muted">
            {overview.quickLinksHeading}
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href={localePath(locale, "policy/refund")}
              className="group flex flex-col justify-between rounded-2xl border border-surface-border bg-surface p-6 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-dim text-brand">
                  <RotateCcw
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="mt-4 text-[1rem] font-semibold text-copy-primary">
                  {overview.refundCard.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                  {overview.refundCard.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                <span>{overview.refundCard.cta}</span>
                <ArrowRight
                  className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            </Link>

            <Link
              href={localePath(locale, "policy/shipping")}
              className="group flex flex-col justify-between rounded-2xl border border-surface-border bg-surface p-6 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <div>
                <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-dim text-brand">
                  <Truck
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="mt-4 text-[1rem] font-semibold text-copy-primary">
                  {overview.shippingCard.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                  {overview.shippingCard.description}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                <span>{overview.shippingCard.cta}</span>
                <ArrowRight
                  className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            </Link>
          </div>
        </section>

        <aside className="mt-10 rounded-2xl border border-surface-border bg-surface-muted/70 p-5 text-sm leading-relaxed text-copy-muted">
          {policy.footerContactHint}
        </aside>
      </div>
    </div>
  );
}
