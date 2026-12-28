import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight } from "lucide-react";
import { HomeChapter01Hero } from "@/components/storefront/home-chapter-01-hero";
import {
  HomeChapter02Variants,
  type HomeVariantItem,
} from "@/components/storefront/home-chapter-02-variants";
import { HomeChapter03Story } from "@/components/storefront/home-chapter-03-story";
import { HomeChapter04Spectrum } from "@/components/storefront/home-chapter-04-spectrum";
import { HomeScrollShell } from "@/components/storefront/home-scroll-shell";
import { LandingTestimonialsWall } from "@/components/storefront/landing-testimonials-wall";
import {
  EditorialReveal,
  LatestDropGrid,
  LatestDropItem,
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

const STUDIO_VARIANT_ASSETS = [
  {
    number: "01",
    slug: "robusta-premium-dampit",
    ambient: "caramel",
    tabLabel: "Robusta Premium",
    fallbackName: "Robusta Premium Dampit",
    fallbackRoast: "Medium Dark Roast",
    fallbackNotes: "Dark Chocolate, Roasted Nut, Caramel",
    desktopSrc: "/images/hero-products/robusta-premium-dampit-desktop.png",
    mobileSrc: "/images/hero-products/robusta-premium-dampit-mobile.png",
  },
  {
    number: "02",
    slug: "robusta-dampit-fine",
    ambient: "ember",
    tabLabel: "Robusta Fine",
    fallbackName: "Robusta Dampit Fine",
    fallbackRoast: "Dark Roast",
    fallbackNotes: "Cocoa, Bold Spice, Brown Sugar",
    desktopSrc: "/images/hero-products/robusta-dampit-fine-desktop.png",
    mobileSrc: "/images/hero-products/robusta-dampit-fine-mobile.png",
  },
  {
    number: "03",
    slug: "arabica-dampit",
    ambient: "citrus",
    tabLabel: "Arabica Dampit",
    fallbackName: "Arabica Dampit",
    fallbackRoast: "Medium Roast",
    fallbackNotes: "Citrus, Palm Sugar, Floral",
    desktopSrc: "/images/hero-products/arabica-dampit-desktop.png",
    mobileSrc: "/images/hero-products/arabica-dampit-mobile.png",
  },
  {
    number: "04",
    slug: "robusta-lanang",
    ambient: "molasses",
    tabLabel: "Robusta Lanang",
    fallbackName: "Robusta Lanang",
    fallbackRoast: "Medium Dark Roast",
    fallbackNotes: "Toasted Almond, Molasses, Earthy",
    desktopSrc: "/images/hero-products/robusta-lanang-desktop.png",
    mobileSrc: "/images/hero-products/robusta-lanang-mobile.png",
  },
  {
    number: "05",
    slug: "robusta-exselsa",
    ambient: "honey",
    tabLabel: "Robusta Exselsa",
    fallbackName: "Robusta Exselsa",
    fallbackRoast: "Medium Roast",
    fallbackNotes: "Jackfruit, Roasted Cocoa, Sweet Spice",
    desktopSrc: "/images/hero-products/robusta-exselsa-desktop.png",
    mobileSrc: "/images/hero-products/robusta-exselsa-mobile.png",
  },
] as const;

function buildHomeVariants(
  locale: Locale,
  landingCopy: Dictionary["landing"],
  activeProducts: PublicProductCard[],
): HomeVariantItem[] {
  const activeBySlug = new Map(
    activeProducts.map((product) => [product.slug, product]),
  );

  return STUDIO_VARIANT_ASSETS.map((item) => {
    const liveProduct = activeBySlug.get(item.slug);
    const name = liveProduct?.name ?? item.fallbackName;
    const roastLevel = liveProduct?.roastLevel ?? item.fallbackRoast;
    const notes = liveProduct?.notes ?? item.fallbackNotes;
    const ctaHref = liveProduct
      ? localePath(locale, `produk/${liveProduct.slug}`)
      : localePath(locale, "katalog");
    const ctaLabel = liveProduct
      ? landingCopy.variantsStage.viewProduct
      : landingCopy.variantsStage.exploreCatalog;

    return {
      slug: item.slug,
      number: item.number,
      tabLabel: item.tabLabel,
      ambient: item.ambient,
      name,
      roastLevel,
      notes,
      startingPrice: liveProduct?.startingPrice ?? null,
      availableSizes: liveProduct?.availableSizes ?? ["100gr", "500gr", "1000gr"],
      ctaHref,
      ctaLabel,
      desktopSrc: item.desktopSrc,
      mobileSrc: item.mobileSrc,
      alt: `${landingCopy.hero.productImageAltPrefix} ${name} Kopi Rakyat`,
    };
  });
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

async function Chapter02VariantsSection({
  locale,
  landingCopy,
}: {
  locale: Locale;
  landingCopy: Dictionary["landing"];
}) {
  await connection();
  const activeProducts = await getActiveCatalogProducts();
  const variants = buildHomeVariants(locale, landingCopy, activeProducts);

  return (
    <HomeChapter02Variants
      variants={variants}
      catalogHref={localePath(locale, "katalog")}
      copy={landingCopy.variantsStage}
    />
  );
}

function Chapter04SpectrumSkeleton() {
  return (
    <section id="chapter-04" className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] bg-base py-16 sm:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl space-y-3 text-center">
          <div className="mx-auto h-4 w-40 animate-pulse rounded bg-surface-muted" />
          <div className="mx-auto h-9 w-72 animate-pulse rounded-lg bg-surface-muted" />
          <div className="mx-auto h-4 w-full max-w-md animate-pulse rounded bg-surface-muted" />
        </div>
        <div className="mt-10 h-56 animate-pulse rounded-3xl border border-surface-border bg-surface" />
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-2xl border border-surface-border bg-surface"
            />
          ))}
        </div>
      </div>
    </section>
  );
}

async function Chapter04SpectrumSection({
  locale,
  copy,
}: {
  locale: Locale;
  copy: Dictionary["landing"]["spectrum"];
}) {
  await connection();
  const activeProducts = await getActiveCatalogProducts();

  return (
    <HomeChapter04Spectrum
      products={activeProducts}
      locale={locale}
      copy={copy}
    />
  );
}

function LatestDropSkeleton() {
  return (
    <section
      id="chapter-05"
      className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] border-t border-surface-border bg-base py-14 sm:py-16 lg:py-20"
    >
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
              <div className="aspect-square w-full animate-pulse bg-surface-muted" />
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <div className="h-5 w-20 animate-pulse rounded-full bg-surface-muted" />
                  <div className="h-4 w-20 animate-pulse rounded bg-surface-muted" />
                </div>
                <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-surface-muted" />
                <div className="flex items-center justify-between pt-3">
                  <div className="h-6 w-24 animate-pulse rounded bg-surface-muted" />
                  <div className="size-9 animate-pulse rounded-full bg-surface-muted" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

async function Chapter05LatestDropSection({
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
      id="chapter-05"
      aria-labelledby="latest-drop-heading"
      className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] border-t border-surface-border bg-base py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <EditorialReveal className="mx-auto max-w-xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand tabular-nums">
            {copy.eyebrow}
          </p>
          <h2
            id="latest-drop-heading"
            className="mt-2.5 text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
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
            className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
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

async function Chapter06TestimonialsSection({
  locale,
  previewCopy,
  reviewsCopy,
}: {
  locale: Locale;
  previewCopy: Dictionary["landing"]["testimonialsPreview"];
  reviewsCopy: Dictionary["reviews"];
}) {
  await connection();
  const { items } = await getPublishedTestimonials();

  if (items.length === 0) {
    return null;
  }

  return (
    <LandingTestimonialsWall
      items={items.map((item) => ({
        id: item.id,
        authorName: item.authorName,
        rating: item.rating,
        content: item.content,
      }))}
      reviewPageHref={localePath(locale, "review")}
      copy={{
        pillBadge: previewCopy.pillBadge,
        heading: previewCopy.heading,
        subtitle: previewCopy.subtitle,
        viewAllCta: previewCopy.viewAllCta,
        marqueeAriaLabel: previewCopy.marqueeAriaLabel,
        ratingAriaPrefix: reviewsCopy.ratingAriaPrefix,
        ratingAriaOutOf: reviewsCopy.ratingAriaOutOf,
      }}
    />
  );
}

export default async function LandingPage({ params }: LandingPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { landing } = dict;
  const fallbackVariants = buildHomeVariants(locale, landing, []);

  return (
    <HomeScrollShell locale={locale} chaptersCopy={landing.chapters}>
      {/* Chapter 01 — Hero Opening Sinematik (#1C1613) */}
      <HomeChapter01Hero
        catalogHref={localePath(locale, "katalog")}
        copy={landing.hero}
      />

      {/* Chapter 02 — Pinned 5-Varian Stage (#1C1613) */}
      <Suspense
        fallback={
          <HomeChapter02Variants
            variants={fallbackVariants}
            catalogHref={localePath(locale, "katalog")}
            copy={landing.variantsStage}
          />
        }
      >
        <Chapter02VariantsSection locale={locale} landingCopy={landing} />
      </Suspense>

      {/* Chapter 03 — Living Craft Curtain "Dari Dampit ke Cangkir" + 4 Pillars Split Showcase */}
      <HomeChapter03Story
        aboutHref={localePath(locale, "about-us")}
        storyCurtainCopy={landing.storyCurtain}
        handsCopy={landing.hands}
        specialCopy={landing.special}
      />

      {/* Chapter 04 — Interactive Roast & Taste Spectrum (#FAF7F2) */}
      <Suspense fallback={<Chapter04SpectrumSkeleton />}>
        <Chapter04SpectrumSection locale={locale} copy={landing.spectrum} />
      </Suspense>

      {/* Chapter 05 — Latest Drop (#FAF7F2) */}
      <Suspense fallback={<LatestDropSkeleton />}>
        <Chapter05LatestDropSection
          locale={locale}
          copy={landing.latestDrop}
          startingFromLabel={dict.catalog.startingFrom}
        />
      </Suspense>

      {/* Chapter 06 — Curated Testimonials Finale (#FFFFFF) */}
      <Suspense fallback={null}>
        <Chapter06TestimonialsSection
          locale={locale}
          previewCopy={landing.testimonialsPreview}
          reviewsCopy={dict.reviews}
        />
      </Suspense>
    </HomeScrollShell>
  );
}
