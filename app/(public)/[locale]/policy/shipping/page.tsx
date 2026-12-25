import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  PolicyShell,
  type PolicyHighlightItem,
  type PolicyIconKey,
} from "@/components/storefront/policy-shell";
import { DEFAULT_LOCALE, getDictionary, isValidLocale } from "@/lib/i18n";

interface PolicyShippingPageProps {
  params: Promise<{ locale: string }>;
}

const SHIPPING_HIGHLIGHT_ICONS: readonly PolicyIconKey[] = [
  "clock",
  "coffee",
  "truck",
];

const SHIPPING_SECTION_ICONS: readonly PolicyIconKey[] = [
  "clock",
  "package",
  "truck",
  "mappin",
];

export async function generateMetadata({
  params,
}: PolicyShippingPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.policy.shipping.metaTitle,
    description: dict.policy.shipping.metaDescription,
  };
}

export default async function PolicyShippingPage({
  params,
}: PolicyShippingPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { policy } = dict;
  const { shipping } = policy;

  const highlights: PolicyHighlightItem[] = shipping.highlights.map(
    (item, index) => ({
      ...item,
      icon: SHIPPING_HIGHLIGHT_ICONS[index] ?? "clock",
    }),
  );

  const processingFlow = (
    <section
      aria-labelledby="shipping-flow-heading"
      className="rounded-2xl border border-surface-border bg-surface-muted/65 p-5 sm:p-6"
    >
      <h2
        id="shipping-flow-heading"
        className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand"
      >
        {shipping.flowHeading}
      </h2>

      <ol className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        {shipping.flowSteps.map((stage) => (
          <li
            key={stage.step}
            className="rounded-xl border border-surface-border bg-surface p-4"
          >
            <span className="inline-flex rounded-lg bg-accent-dim px-2 py-0.5 font-mono text-xs font-bold text-brand tabular-nums">
              {stage.step}
            </span>
            <h3 className="mt-2.5 font-display text-[1rem] font-semibold leading-snug text-copy-primary">
              {stage.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-copy-muted">
              {stage.detail}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );

  return (
    <PolicyShell
      locale={locale}
      activeTab="shipping"
      policy={policy}
      title={shipping.title}
      subtitle={shipping.subtitle}
      highlights={highlights}
      sections={shipping.sections}
      sectionIcons={SHIPPING_SECTION_ICONS}
      beforeSections={processingFlow}
    />
  );
}
