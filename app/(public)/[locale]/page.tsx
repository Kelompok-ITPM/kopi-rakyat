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
} from "lucide-react";
import {
  HeroShowcase,
  type HeroShowcaseLabels,
  type HeroShowcaseSlide,
} from "@/components/storefront/hero-showcase";
import {
  AnimatedStarRating,
  EditorialCurtainFrame,
  EditorialReveal,
  JourneyFlowGrid,
  JourneyStageCard,
  LatestDropGrid,
  LatestDropItem,
  PillarStaggerGrid,
  PillarStaggerItem,
  TestimonialRevealCard,
  TestimonialsStaggerGrid,
} from "@/components/storefront/motion-primitives";
import { ProductCard } from "@/components/storefront/product-card";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";
import {
  getActiveCatalogProducts,
  getFeaturedProducts,
  type PublicProductCard,
} from "@/lib/queries/products";
import { getPublishedTestimonials } from "@/lib/queries/testimonials";

interface LandingPageProps {
  params: Promise<{ locale: string }>;
}

const HERO_PRODUCT_ASSETS = [
  {
    slug: "robusta-premium-dampit",
    tabLabel: "Robusta Premium",
    fallbackName: "Robusta Premium Dampit",
    fallbackRoast: "Medium Dark Roast",
    fallbackNotes: "Dark Chocolate, Roasted Nut, Caramel",
    desktopSrc: "/images/hero-products/robusta-premium-dampit-desktop.png",
    mobileSrc: "/images/hero-products/robusta-premium-dampit-mobile.png",
  },
  {
    slug: "robusta-dampit-fine",
    tabLabel: "Robusta Fine",
    fallbackName: "Robusta Dampit Fine",
    fallbackRoast: "Dark Roast",
    fallbackNotes: "Cocoa, Bold Spice, Brown Sugar",
    desktopSrc: "/images/hero-products/robusta-dampit-fine-desktop.png",
    mobileSrc: "/images/hero-products/robusta-dampit-fine-mobile.png",
  },
  {
    slug: "arabica-dampit",
    tabLabel: "Arabica Dampit",
    fallbackName: "Arabica Dampit",
    fallbackRoast: "Medium Roast",
    fallbackNotes: "Citrus, Palm Sugar, Floral",
    desktopSrc: "/images/hero-products/arabica-dampit-desktop.png",
    mobileSrc: "/images/hero-products/arabica-dampit-mobile.png",
  },
  {
    slug: "robusta-lanang",
    tabLabel: "Robusta Lanang",
    fallbackName: "Robusta Lanang",
    fallbackRoast: "Medium Dark Roast",
    fallbackNotes: "Toasted Almond, Molasses, Earthy",
    desktopSrc: "/images/hero-products/robusta-lanang-desktop.png",
    mobileSrc: "/images/hero-products/robusta-lanang-mobile.png",
  },
  {
    slug: "robusta-exselsa",
    tabLabel: "Robusta Exselsa",
    fallbackName: "Robusta Exselsa",
    fallbackRoast: "Medium Roast",
    fallbackNotes: "Jackfruit, Roasted Cocoa, Sweet Spice",
    desktopSrc: "/images/hero-products/robusta-exselsa-desktop.png",
    mobileSrc: "/images/hero-products/robusta-exselsa-mobile.png",
  },
] as const;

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

function buildHeroSlides(
  locale: Locale,
  heroCopy: Dictionary["landing"]["hero"],
  activeProducts: PublicProductCard[],
): HeroShowcaseSlide[] {
  const activeBySlug = new Map(
    activeProducts.map((product) => [product.slug, product]),
  );

  const collectionSlide: HeroShowcaseSlide = {
    id: "collection",
    kind: "collection",
    tabLabel: heroCopy.collectionTab,
    title: heroCopy.title,
    subtitle: heroCopy.subtitle,
    ctaLabel: heroCopy.cta,
    ctaHref: localePath(locale, "katalog"),
    desktopSrc: "/images/hero-products/hero-desktop.png",
    mobileSrc: "/images/hero-products/hero-mobile.png",
    alt: heroCopy.imageAlt,
  };

  const productSlides: HeroShowcaseSlide[] = HERO_PRODUCT_ASSETS.map((item) => {
    const liveProduct = activeBySlug.get(item.slug);
    const title = liveProduct?.name ?? item.fallbackName;
    const roast = liveProduct?.roastLevel ?? item.fallbackRoast;
    const notes = liveProduct?.notes ?? item.fallbackNotes;
    const ctaHref = liveProduct
      ? localePath(locale, `produk/${liveProduct.slug}`)
      : localePath(locale, "katalog");
    const ctaLabel = liveProduct ? heroCopy.productCta : heroCopy.cta;

    return {
      id: item.slug,
      kind: "product",
      tabLabel: item.tabLabel,
      title,
      subtitle: `${roast} · ${notes}`,
      ctaLabel,
      ctaHref,
      desktopSrc: item.desktopSrc,
      mobileSrc: item.mobileSrc,
      alt: `${heroCopy.productImageAltPrefix} ${title} Kopi Rakyat`,
    };
  });

  return [collectionSlide, ...productSlides];
}

function getHeroLabels(
  heroCopy: Dictionary["landing"]["hero"],
): HeroShowcaseLabels {
  return {
    showcaseAriaLabel: heroCopy.showcaseAriaLabel,
    variantListAriaLabel: heroCopy.variantListAriaLabel,
    prevSlideAriaLabel: heroCopy.prevSlideAriaLabel,
    nextSlideAriaLabel: heroCopy.nextSlideAriaLabel,
    pauseAriaLabel: heroCopy.pauseAriaLabel,
    playAriaLabel: heroCopy.playAriaLabel,
  };
}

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

async function HeroShowcaseSection({
  locale,
  heroCopy,
}: {
  locale: Locale;
  heroCopy: Dictionary["landing"]["hero"];
}) {
  await connection();
  const activeProducts = await getActiveCatalogProducts();
  const slides = buildHeroSlides(locale, heroCopy, activeProducts);

  return <HeroShowcase slides={slides} labels={getHeroLabels(heroCopy)} />;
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
        <EditorialReveal className="mx-auto max-w-xl text-center">
          <h2
            id="latest-drop-heading"
            className="text-balance text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
          >
            {copy.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {copy.subtitle}
          </p>
        </EditorialReveal>

        <LatestDropGrid
          className={`mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 ${desktopColsClass}`}
        >
          {products.map((product) => (
            <LatestDropItem key={product.id} className="h-full">
              <ProductCard
                product={product}
                locale={locale}
                startingFromLabel={startingFromLabel}
                imageSizes={imageSizes}
              />
            </LatestDropItem>
          ))}
        </LatestDropGrid>

        <EditorialReveal delay={0.12} className="mt-10 flex justify-center">
          <Link
            href={localePath(locale, "katalog")}
            className="group inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
          >
            <span>{copy.viewAllCta}</span>
            <ArrowRight
              className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </EditorialReveal>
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
        <EditorialReveal className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <h2
              id="testimonials-preview-heading"
              className="text-balance text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
            >
              {previewCopy.heading}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
              {previewCopy.subtitle}
            </p>
          </div>

          <Link
            href={localePath(locale, "review")}
            className="group inline-flex shrink-0 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span>{previewCopy.viewAllCta}</span>
            <ArrowRight
              className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </EditorialReveal>

        <TestimonialsStaggerGrid className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          {items.map((item, cardIndex) => (
            <TestimonialRevealCard
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-surface-border bg-surface p-6 transition-[border-color,box-shadow] duration-200 ease-out hover:border-brand/40 hover:shadow-[0_10px_24px_-16px_color-mix(in_srgb,var(--color-copy-primary)_18%,transparent)]"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <AnimatedStarRating
                    rating={item.rating}
                    cardIndex={cardIndex}
                    ariaLabel={`${reviewsCopy.ratingAriaPrefix} ${item.rating} ${reviewsCopy.ratingAriaOutOf}`}
                  />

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
            </TestimonialRevealCard>
          ))}
        </TestimonialsStaggerGrid>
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
  const fallbackHeroSlides = buildHeroSlides(locale, landing.hero, []);
  const heroLabels = getHeroLabels(landing.hero);

  return (
    <div>
      {/* Section 1: Full-Bleed Art-Directed Hero Showcase + Roast Bar */}
      <Suspense
        fallback={
          <HeroShowcase slides={fallbackHeroSlides} labels={heroLabels} />
        }
      >
        <HeroShowcaseSection locale={locale} heroCopy={landing.hero} />
      </Suspense>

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
              <EditorialCurtainFrame className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface lg:aspect-[4/5]">
                <Image
                  src="/images/pexels-1500mcoffee-30658823.jpg"
                  alt={landing.special.imageAlt}
                  fill
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  className="object-cover object-center"
                />
              </EditorialCurtainFrame>
            </div>

            <div className="lg:col-span-7">
              <EditorialReveal>
                <h2
                  id="special-heading"
                  className="text-balance text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
                >
                  {landing.special.heading}
                </h2>

                <p className="mt-3 max-w-prose text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
                  {landing.special.intro}
                </p>
              </EditorialReveal>

              <PillarStaggerGrid className="mt-8 grid grid-cols-1 gap-x-8 gap-y-7 sm:grid-cols-2">
                {landing.special.pillars.map((pillar, index) => {
                  const Icon = SPECIAL_PILLAR_ICONS[index] ?? Sprout;

                  return (
                    <PillarStaggerItem key={pillar.title} className="group">
                      <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand transition-colors duration-200 ease-out group-hover:border-accent/60 group-hover:bg-accent-dim">
                        <Icon
                          className="size-5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </span>
                      <h3 className="mt-3 text-[1rem] font-semibold text-copy-primary">
                        {pillar.title}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-copy-muted">
                        {pillar.description}
                      </p>
                    </PillarStaggerItem>
                  );
                })}
              </PillarStaggerGrid>

              <EditorialReveal delay={0.14} className="mt-8">
                <Link
                  href={localePath(locale, "about-us")}
                  className="group inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span>{landing.special.readStoryCta}</span>
                  <ArrowRight
                    className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </EditorialReveal>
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
          <EditorialReveal className="mx-auto max-w-2xl text-center">
            <h2
              id="hands-heading"
              className="text-balance text-2xl font-bold tracking-[-0.02em] text-copy-primary sm:text-3xl"
            >
              {landing.hands.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
              {landing.hands.subtitle}
            </p>
          </EditorialReveal>

          <JourneyFlowGrid className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-3 lg:gap-8">
            {landing.hands.roles.map((role, index) => {
              const meta = HANDS_ROLE_META[index] ?? HANDS_ROLE_META[0];
              const Icon = meta.icon;

              return (
                <JourneyStageCard
                  key={role.title}
                  stageIndex={index}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-brand/45 hover:shadow-[0_10px_24px_-16px_color-mix(in_srgb,var(--color-copy-primary)_18%,transparent)]"
                >
                  <div className="flex items-center justify-between border-b border-surface-border bg-surface-muted/70 px-6 py-5">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand transition-colors duration-200 ease-out group-hover:border-accent/55 group-hover:bg-accent-dim">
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

                    <span className="font-mono text-xs font-semibold tracking-[0.08em] text-copy-muted tabular-nums transition-colors duration-200 ease-out group-hover:text-accent">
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
                </JourneyStageCard>
              );
            })}
          </JourneyFlowGrid>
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
