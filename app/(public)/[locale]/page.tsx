import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowRight,
  Flame,
  PackageCheck,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  Star,
} from "lucide-react";
import { ProductCard } from "@/components/storefront/product-card";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";
import { getFeaturedProducts } from "@/lib/queries/products";
import { getPublishedTestimonials } from "@/lib/queries/testimonials";

interface LandingPageProps {
  params: Promise<{ locale: string }>;
}

const SPECIAL_PILLAR_ICONS = [
  Sprout,
  Flame,
  SlidersHorizontal,
  ShieldCheck,
] as const;

const HANDS_ROLE_META = [
  {
    number: "01",
    icon: Sprout,
    stage: { id: "Hulu · Dampit", en: "Origin · Dampit" },
  },
  {
    number: "02",
    icon: Flame,
    stage: { id: "Sangrai · Malang", en: "Roastery · Malang" },
  },
  {
    number: "03",
    icon: PackageCheck,
    stage: { id: "Giling & Kemas", en: "Grind & Seal" },
  },
] as const;

export async function generateMetadata({
  params,
}: LandingPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: {
      absolute: dict.landing.metaTitle,
    },
    description: dict.landing.metaDescription,
  };
}

function LatestDropSkeleton() {
  return (
    <section className="bg-base py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl space-y-3 text-center">
          <div className="mx-auto h-8 w-48 animate-pulse rounded-lg bg-surface-muted" />
          <div className="mx-auto h-4 w-full max-w-md animate-pulse rounded-lg bg-surface-muted" />
        </div>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-2xl border border-surface-border bg-surface"
            >
              <div className="aspect-[4/5] w-full animate-pulse bg-surface-muted" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-24 animate-pulse rounded bg-surface-muted" />
                <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                <div className="h-5 w-28 animate-pulse rounded bg-surface-muted pt-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

async function LatestDropSection({
  locale,
  copy,
  startingFromLabel,
}: {
  locale: Locale;
  copy: Dictionary["landing"]["latestDrop"];
  startingFromLabel: string;
}) {
  await connection();
  const products = await getFeaturedProducts(4);

  if (products.length === 0) {
    return null;
  }

  const desktopColsClass =
    products.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3";
  const imageSizes =
    products.length >= 4
      ? "(min-width: 1024px) 23vw, (min-width: 640px) 46vw, 94vw"
      : "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw";

  return (
    <section
      aria-labelledby="latest-drop-heading"
      className="bg-base py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <h2
            id="latest-drop-heading"
            className="text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
          >
            {copy.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-base">
            {copy.subtitle}
          </p>
        </div>

        <div
          className={`mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 ${desktopColsClass}`}
        >
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              locale={locale}
              startingFromLabel={startingFromLabel}
              imageSizes={imageSizes}
            />
          ))}
        </div>

        <div className="mt-10 flex justify-center">
          <Link
            href={localePath(locale, "katalog")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
          >
            <span>{copy.viewAllCta}</span>
            <ArrowRight
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

async function TestimonialsPreviewSection({
  locale,
  previewCopy,
  reviewsCopy,
}: {
  locale: Locale;
  previewCopy: Dictionary["landing"]["testimonialsPreview"];
  reviewsCopy: Dictionary["reviews"];
}) {
  await connection();
  const { items } = await getPublishedTestimonials(3);

  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="testimonials-preview-heading"
      className="border-t border-surface-border bg-surface-muted/60 py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
              {previewCopy.eyebrow}
            </p>
            <h2
              id="testimonials-preview-heading"
              className="mt-2 text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
            >
              {previewCopy.heading}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-copy-muted sm:text-base">
              {previewCopy.subtitle}
            </p>
          </div>

          <Link
            href={localePath(locale, "review")}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span>{previewCopy.viewAllCta}</span>
            <ArrowRight
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-surface-border bg-surface p-6"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`${reviewsCopy.ratingAriaPrefix} ${item.rating} ${reviewsCopy.ratingAriaOutOf}`}
                  >
                    {Array.from({ length: 5 }).map((_, starIndex) => {
                      const filled = starIndex < item.rating;
                      return (
                        <Star
                          key={starIndex}
                          className={
                            filled
                              ? "size-4 fill-accent text-accent"
                              : "size-4 text-surface-border"
                          }
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      );
                    })}
                  </div>

                  <span className="rounded-lg bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-copy-muted">
                    {item.source}
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-copy-primary">
                  &ldquo;{item.content}&rdquo;
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border/70 pt-3">
                <p className="text-sm font-semibold text-copy-primary">
                  {item.authorName}
                </p>

                {item.product ? (
                  <Link
                    href={localePath(locale, `produk/${item.product.slug}`)}
                    className="inline-flex max-w-full items-center truncate rounded-lg bg-accent-dim px-2.5 py-1 text-xs font-medium text-brand transition-colors duration-150 hover:bg-brand hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    {item.product.name}
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function LandingPage({ params }: LandingPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { landing } = dict;

  return (
    <div>
      {/* Section 1: Full-Bleed Art-Directed Hero Banner */}
      <section className="relative w-full overflow-hidden bg-copy-primary min-h-[580px] sm:min-h-[640px] md:aspect-[16/9] md:min-h-[560px] md:max-h-[780px]">
        <Image
          src="/images/hero-desktop.png"
          alt={landing.hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className="hidden object-cover object-bottom md:block"
        />
        <Image
          src="/images/hero-mobile.png"
          alt={landing.hero.imageAlt}
          fill
          priority
          sizes="100vw"
          className="block object-cover object-bottom md:hidden"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-3/5 bg-gradient-to-b from-copy-primary/50 via-copy-primary/20 to-transparent"
        />

        <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pt-10 pb-[54%] text-center sm:px-6 sm:pt-14 sm:pb-[46%] md:pb-[32%] lg:pt-16 lg:pb-[28%]">
          <h1 className="text-3xl font-bold tracking-[-0.02em] text-brand-foreground sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            {landing.hero.title}
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-brand-foreground/85 sm:text-base">
            {landing.hero.subtitle}
          </p>

          <div className="mt-7">
            <Link
              href={localePath(locale, "katalog")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-base px-6 py-3 text-sm font-semibold text-copy-primary transition-colors duration-150 ease-out hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-copy-primary"
            >
              <span>{landing.hero.cta}</span>
              <ArrowRight
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 2: Latest Drop */}
      <Suspense fallback={<LatestDropSkeleton />}>
        <LatestDropSection
          locale={locale}
          copy={landing.latestDrop}
          startingFromLabel={dict.catalog.startingFrom}
        />
      </Suspense>

      {/* Section 3: About Us Singkat — What Makes Kopi Rakyat So Special */}
      <section
        aria-labelledby="special-heading"
        className="border-y border-surface-border bg-surface-muted py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface lg:aspect-[4/5]">
                <Image
                  src="/images/pexels-1500mcoffee-30658823.jpg"
                  alt={landing.special.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-center"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2
                id="special-heading"
                className="text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
              >
                {landing.special.heading}
              </h2>

              <p className="mt-3 max-w-prose text-sm leading-relaxed text-copy-muted sm:text-base">
                {landing.special.intro}
              </p>

              <div className="mt-8 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
                {landing.special.pillars.map((pillar, index) => {
                  const Icon = SPECIAL_PILLAR_ICONS[index] ?? Sprout;

                  return (
                    <div key={pillar.title}>
                      <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand">
                        <Icon
                          className="size-5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                      <h3 className="mt-3 text-base font-semibold text-copy-primary">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-copy-muted">
                        {pillar.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8">
                <Link
                  href={localePath(locale, "about-us")}
                  className="inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span>{landing.special.readStoryCta}</span>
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

      {/* Section 4: Tangan yang Membantu Kopi Rakyat */}
      <section
        aria-labelledby="hands-heading"
        className="bg-base py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="hands-heading"
              className="text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
            >
              {landing.hands.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-base">
              {landing.hands.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {landing.hands.roles.map((role, index) => {
              const meta = HANDS_ROLE_META[index] ?? HANDS_ROLE_META[0];
              const Icon = meta.icon;

              return (
                <article
                  key={role.title}
                  className="flex flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface"
                >
                  <div className="flex items-center justify-between border-b border-surface-border bg-surface-muted/70 px-6 py-5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand">
                        <Icon
                          className="size-5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="rounded-lg bg-accent-dim px-2.5 py-1 text-xs font-semibold text-brand">
                        {meta.stage[locale]}
                      </span>
                    </div>

                    <span className="font-mono text-xs font-semibold tracking-[0.08em] text-copy-muted tabular-nums">
                      {meta.number}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="text-lg font-semibold text-copy-primary">
                      {role.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-copy-muted">
                      {role.description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Curated Testimonials Preview */}
      <Suspense fallback={null}>
        <TestimonialsPreviewSection
          locale={locale}
          previewCopy={landing.testimonialsPreview}
          reviewsCopy={dict.reviews}
        />
      </Suspense>
    </div>
  );
}
