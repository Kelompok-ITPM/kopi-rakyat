import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
} from "lucide-react";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";

interface AboutUsPageProps {
  params: Promise<{ locale: string }>;
}

const PILLAR_ICONS = [Sprout, SlidersHorizontal, ShieldCheck] as const;

export async function generateMetadata({
  params,
}: AboutUsPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.about.metaTitle,
    description: dict.about.metaDescription,
  };
}

export default async function AboutUsPage({ params }: AboutUsPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { about } = dict;

  return (
    <div>
      {/* Editorial Hero & Brand Story */}
      <section className="bg-base py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
                {about.eyebrow}
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-copy-primary sm:text-4xl lg:text-[2.75rem] lg:leading-[1.12]">
                {about.heading}
              </h1>

              <p className="mt-5 max-w-prose text-base font-medium leading-relaxed text-copy-primary sm:text-lg">
                {about.lead}
              </p>

              <div className="mt-5 max-w-prose space-y-4 text-base leading-relaxed text-copy-muted">
                {about.storyParagraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="space-y-3">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface lg:aspect-[4/5]">
                  <Image
                    src="/images/pexels-1500mcoffee-30658823.jpg"
                    alt={about.imageAlt}
                    fill
                    priority
                    sizes="(min-width: 1024px) 40vw, 100vw"
                    className="object-cover object-center"
                  />
                </div>
                <figcaption className="text-xs leading-relaxed text-copy-muted">
                  {about.imageCaption}
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </section>

      {/* Roasting Craft & Principles */}
      <section className="border-y border-surface-border bg-surface-muted py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
              {about.craftEyebrow}
            </p>
            <h2 className="mt-2.5 text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl">
              {about.craftHeading}
            </h2>
            <p className="mt-3 max-w-prose text-base leading-relaxed text-copy-muted">
              {about.craftIntro}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 divide-y divide-surface-border border-t border-surface-border md:grid-cols-3 md:divide-x md:divide-y-0">
            {about.pillars.map((pillar, index) => {
              const Icon = PILLAR_ICONS[index] ?? Sprout;

              return (
                <article
                  key={pillar.number}
                  className="py-7 first:pt-7 last:pb-0 md:px-8 md:py-8 md:first:pl-0 md:last:pr-0"
                >
                  <div className="flex items-center justify-between gap-4">
                    <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand">
                      <Icon
                        className="size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-mono text-xs font-medium tracking-[0.08em] text-copy-muted tabular-nums">
                      {pillar.number}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-semibold text-copy-primary">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-copy-muted">
                    {pillar.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing Catalog & Store Info Band */}
      <section className="bg-base py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-surface-border bg-surface p-7 sm:p-10 lg:p-12">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-prose space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
                  {about.closingEyebrow}
                </p>
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl">
                  {about.closingHeading}
                </h2>
                <p className="text-base leading-relaxed text-copy-muted">
                  {about.closingDescription}
                </p>
              </div>

              <div className="shrink-0">
                <Link
                  href={localePath(locale, "katalog")}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <span>{about.closingCta}</span>
                  <ArrowRight
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
