import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import {
  PolicyShell,
  type PolicyHighlightItem,
  type PolicyIconKey,
} from "@/components/storefront/policy-shell";
import { DEFAULT_LOCALE, getDictionary, isValidLocale } from "@/lib/i18n";

interface PolicyRefundPageProps {
  params: Promise<{ locale: string }>;
}

const REFUND_HIGHLIGHT_ICONS: readonly PolicyIconKey[] = [
  "video",
  "camera",
  "clock",
];

const REFUND_SECTION_ICONS: readonly PolicyIconKey[] = [
  "rotate",
  "video",
  "shield",
  "file",
];

export async function generateMetadata({
  params,
}: PolicyRefundPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.policy.refund.metaTitle,
    description: dict.policy.refund.metaDescription,
  };
}

export default async function PolicyRefundPage({
  params,
}: PolicyRefundPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { policy } = dict;
  const { refund } = policy;

  const highlights: PolicyHighlightItem[] = refund.highlights.map(
    (item, index) => ({
      ...item,
      icon: REFUND_HIGHLIGHT_ICONS[index] ?? "video",
    }),
  );

  const resolutionFlow = (
    <section
      aria-labelledby="refund-flow-heading"
      className="rounded-2xl border border-surface-border bg-surface-muted/65 p-5 sm:p-6"
    >
      <h2
        id="refund-flow-heading"
        className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand"
      >
        {refund.flowHeading}
      </h2>

      <ol className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {refund.flowSteps.map((step) => (
          <li
            key={step.step}
            className="rounded-xl border border-surface-border bg-surface p-4"
          >
            <span className="inline-flex rounded-lg bg-accent-dim px-2 py-0.5 font-mono text-xs font-bold text-brand tabular-nums">
              {step.step}
            </span>
            <h3 className="mt-2.5 font-display text-[1rem] font-semibold leading-snug text-copy-primary">
              {step.title}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-copy-muted">
              {step.detail}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );

  const unboxingChecklist = (
    <div className="mt-5 rounded-xl border border-surface-border bg-base p-4 sm:p-5">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand">
        {refund.checklistHeading}
      </p>

      <ul className="mt-3 space-y-2.5">
        {refund.checklistItems.map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="text-sm leading-relaxed text-copy-primary">
              {item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <PolicyShell
      locale={locale}
      activeTab="refund"
      policy={policy}
      title={refund.title}
      subtitle={refund.subtitle}
      highlights={highlights}
      sections={refund.sections}
      sectionIcons={REFUND_SECTION_ICONS}
      beforeSections={resolutionFlow}
      sectionFooters={{ 1: unboxingChecklist }}
    />
  );
}
