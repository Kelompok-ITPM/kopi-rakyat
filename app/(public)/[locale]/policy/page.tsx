import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, RotateCcw, Truck } from "lucide-react";
import {
  PolicyShell,
  type PolicyHighlightItem,
  type PolicyIconKey,
} from "@/components/storefront/policy-shell";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";

interface PolicyOverviewPageProps {
  params: Promise<{ locale: string }>;
}

const OVERVIEW_HIGHLIGHT_ICONS: readonly PolicyIconKey[] = [
  "book",
  "bag",
  "shield",
];

const OVERVIEW_SECTION_ICONS: readonly PolicyIconKey[] = ["book", "bag"];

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

  const highlights: PolicyHighlightItem[] = overview.highlights.map(
    (item, index) => ({
      ...item,
      icon: OVERVIEW_HIGHLIGHT_ICONS[index] ?? "book",
    }),
  );

  const quickLinks = (
    <section aria-labelledby="policy-quick-links-heading">
      <h2
        id="policy-quick-links-heading"
        className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-copy-muted"
      >
        {overview.quickLinksHeading}
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href={localePath(locale, "policy/refund")}
          className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-surface-border bg-surface p-6 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
          />

          <div>
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-dim text-brand">
              <RotateCcw
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-copy-primary">
              {overview.refundCard.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-copy-muted">
              {overview.refundCard.description}
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
            <span>{overview.refundCard.cta}</span>
            <ArrowRight
              className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
        </Link>

        <Link
          href={localePath(locale, "policy/shipping")}
          className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-surface-border bg-surface p-6 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-accent transition-transform duration-200 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
          />

          <div>
            <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-dim text-brand">
              <Truck
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
            <h3 className="mt-4 font-display text-lg font-semibold leading-snug text-copy-primary">
              {overview.shippingCard.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-copy-muted">
              {overview.shippingCard.description}
            </p>
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
            <span>{overview.shippingCard.cta}</span>
            <ArrowRight
              className="size-4 transition-transform duration-150 ease-out group-hover:translate-x-0.5 motion-reduce:transition-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </span>
        </Link>
      </div>
    </section>
  );

  return (
    <PolicyShell
      locale={locale}
      activeTab="overview"
      policy={policy}
      title={overview.title}
      subtitle={overview.subtitle}
      highlights={highlights}
      sections={overview.sections}
      sectionIcons={OVERVIEW_SECTION_ICONS}
      afterSections={quickLinks}
    />
  );
}
