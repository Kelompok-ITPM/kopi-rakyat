import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, MapPin, Package, Truck } from "lucide-react";
import { PolicyNav } from "@/components/storefront/policy-nav";
import { DEFAULT_LOCALE, getDictionary, isValidLocale } from "@/lib/i18n";

interface PolicyShippingPageProps {
  params: Promise<{ locale: string }>;
}

const SHIPPING_ICONS = [Clock, Package, Truck, MapPin] as const;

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

  return (
    <div className="bg-base py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
            {policy.eyebrow}
          </p>
          <h1 className="mt-2.5 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {shipping.title}
          </h1>
          <p className="mt-3 text-[1rem] leading-relaxed text-copy-muted">
            {shipping.subtitle}
          </p>

          <PolicyNav locale={locale} activeTab="shipping" policy={policy} />
        </header>

        <div className="mt-10 space-y-6">
          {shipping.sections.map((section, index) => {
            const Icon = SHIPPING_ICONS[index] ?? Truck;

            return (
              <section
                key={section.title}
                className="rounded-2xl border border-surface-border bg-surface p-6 sm:p-8"
              >
                <div className="flex items-start gap-4">
                  <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-brand">
                    <Icon
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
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
              </section>
            );
          })}
        </div>

        <aside className="mt-10 rounded-2xl border border-surface-border bg-surface-muted/70 p-5 text-sm leading-relaxed text-copy-muted">
          {policy.footerContactHint}
        </aside>
      </div>
    </div>
  );
}
