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
import { BrandJourneyGraph } from "@/components/storefront/brand-journey-graph";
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
    <div className="overflow-x-clip">
      {/* Band 1: Editorial Magazine Hero & Brand Story (bg-base #FAF7F2) */}
      <section className="bg-base py-12 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Narrative + Roastery Heritage Proof Strip */}
            <div className="lg:col-span-6">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                {about.eyebrow}
              </p>

              <h1 className="mt-3 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
                {about.heading}
              </h1>

              <p className="mt-5 max-w-prose text-[1rem] font-medium leading-relaxed text-copy-primary sm:text-lg">
                {about.lead}
              </p>

              <div className="mt-5 max-w-prose space-y-4 text-[1rem] leading-[1.7] text-copy-muted">
                {about.storyParagraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              {/* Roastery Heritage Proof Strip (4 factual items, 2x2) */}
              <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-5 border-t border-surface-border pt-6 sm:gap-x-6">
                {about.heritageProof.map((item) => (
                  <li
                    key={item.value}
                    className="border-l border-surface-border pl-3.5"
                  >
                    <p className="font-display text-lg font-semibold leading-snug text-copy-primary tabular-nums sm:text-xl">
                      {item.value}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-copy-muted">
                      {item.label}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Asymmetric 2-Photo Editorial Grid (ZERO text overlaid on photos) */}
            <div className="lg:col-span-6">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-12 sm:items-end">
                <figure className="space-y-2.5 sm:col-span-7">
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface">
                    <Image
                      src="/images/about/about-roastery-interior.jpg"
                      alt={about.roasteryImageAlt}
                      fill
                      priority
                      sizes="(min-width: 1024px) 34vw, (min-width: 640px) 58vw, 94vw"
                      className="object-cover object-center"
                    />
                  </div>
                  <figcaption className="text-xs leading-relaxed text-copy-muted">
                    {about.roasteryImageCaption}
                  </figcaption>
                </figure>

                <figure className="space-y-2.5 sm:col-span-5">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-surface-border bg-surface">
                    <Image
                      src="/images/pexels-1500mcoffee-30658823.jpg"
                      alt={about.imageAlt}
                      fill
                      sizes="(min-width: 1024px) 22vw, (min-width: 640px) 40vw, 94vw"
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
        </div>
      </section>

      {/* Band 2: Upgraded Winding Brand Journey Graph (bg-surface #FFFFFF) */}
      <BrandJourneyGraph journey={about.journey} />

      {/* Band 3: Roasting Craft & Three Pillars (bg-surface-muted #F2EBE1) */}
      <section className="border-y border-surface-border bg-surface-muted py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
              {about.craftEyebrow}
            </p>
            <h2 className="mt-2.5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary">
              {about.craftHeading}
            </h2>
            <p className="mt-3 max-w-prose text-[1rem] leading-relaxed text-copy-muted">
              {about.craftIntro}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Left Sticky Editorial Cupping & 4 Grind Textures Photo */}
            <figure className="space-y-3 lg:sticky lg:top-[calc(7rem+var(--kr-announcement-h,0px))] lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface">
                <Image
                  src="/images/about/about-cupping-grinds.jpg"
                  alt={about.craftImageAlt}
                  fill
                  sizes="(min-width: 1024px) 38vw, 94vw"
                  className="object-cover object-center"
                />
              </div>
              <figcaption className="text-xs leading-relaxed text-copy-muted">
                {about.craftImageCaption}
              </figcaption>
            </figure>

            {/* Right Open Hairline-Divided 01-03 Craft Pillars (Zero Nested Cards) */}
            <ol className="divide-y divide-surface-border border-y border-surface-border lg:col-span-7">
              {about.pillars.map((pillar, index) => {
                const Icon = PILLAR_ICONS[index] ?? Sprout;

                return (
                  <li key={pillar.number} className="py-6 sm:py-7">
                    <div className="flex items-start gap-4">
                      <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-surface-border bg-surface text-brand">
                        <Icon
                          className="size-5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-xs font-semibold tracking-[0.08em] text-brand tabular-nums">
                          {pillar.number}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-copy-primary">
                          {pillar.title}
                        </h3>
                        <p className="mt-2 max-w-prose text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
                          {pillar.description}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Band 4: Inset Dark Espresso Studio Closing CTA (bg-base breathing room before Footer) */}
      <section className="bg-base py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-studio-border bg-studio px-6 py-9 text-studio-foreground sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent"
            />

            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
              <div className="max-w-prose">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim">
                  {about.closingEyebrow}
                </p>
                <h2 className="mt-3 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-studio-foreground">
                  {about.closingHeading}
                </h2>
                <p className="mt-3.5 text-[1rem] leading-relaxed text-studio-muted">
                  {about.closingDescription}
                </p>
              </div>

              <div className="shrink-0">
                <Link
                  href={localePath(locale, "katalog")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-base px-6 py-3 text-sm font-semibold text-copy-primary transition-colors duration-150 ease-out hover:bg-accent-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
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
