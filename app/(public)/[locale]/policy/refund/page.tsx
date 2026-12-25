import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PolicyNav } from "@/components/storefront/policy-nav";
import { DEFAULT_LOCALE, getDictionary, isValidLocale } from "@/lib/i18n";

interface PolicyRefundPageProps {
  params: Promise<{ locale: string }>;
}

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

  return (
    <div className="bg-base py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
            {policy.eyebrow}
          </p>
          <h1 className="mt-2.5 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {refund.title}
          </h1>
          <p className="mt-3 text-[1rem] leading-relaxed text-copy-muted">
            {refund.subtitle}
          </p>

          <PolicyNav locale={locale} activeTab="refund" policy={policy} />
        </header>

        <ol className="mt-10 space-y-6">
          {refund.sections.map((section, index) => (
            <li
              key={section.title}
              className="rounded-2xl border border-surface-border bg-surface p-6 sm:p-8"
            >
              <div className="flex items-start gap-4">
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent-dim font-mono text-xs font-bold text-brand tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-semibold tracking-[-0.015em] text-copy-primary sm:text-xl">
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
                </div>
              </div>
            </li>
          ))}
        </ol>

        <aside className="mt-10 rounded-2xl border border-surface-border bg-surface-muted/70 p-5 text-sm leading-relaxed text-copy-muted">
          {policy.footerContactHint}
        </aside>
      </div>
    </div>
  );
}
