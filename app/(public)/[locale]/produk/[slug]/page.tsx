import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import {
  ArrowDown,
  ArrowRight,
  ChevronRight,
  MapPin,
  MessageSquareQuote,
  Sparkles,
  Star,
} from "lucide-react";
import { ProductCard } from "@/components/storefront/product-card";
import {
  ProductDetailControls,
  ProductShareButton,
} from "@/components/storefront/product-detail-controls";
import { ProductGallery } from "@/components/storefront/product-gallery";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";
import {
  getPublicProductBySlug,
  getRelatedPublicProducts,
} from "@/lib/queries/products";
import { getPublishedTestimonialsByProductId } from "@/lib/queries/testimonials";
import {
  normalizeRoastSpectrum,
  parseTastingNotes,
  ROAST_SPECTRUM_STEPS,
} from "@/lib/roast";

interface ProductDetailPageProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { locale, slug } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);
  const product = await getPublicProductBySlug(slug);

  if (!product) {
    return {
      title: dict.productDetail.notFoundTitle,
      description: dict.productDetail.notFoundDescription,
    };
  }

  return {
    title: product.name,
    description: `${product.name} (${product.roastLevel}) — ${product.notes}. ${product.origin}.`,
  };
}

function ProductDetailSkeleton() {
  return (
    <div role="status" aria-label="Memuat detail produk">
      {/* Above-the-fold Skeleton */}
      <section className="bg-base pt-6 pb-14 sm:py-10 lg:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6 h-4 w-56 animate-pulse rounded bg-surface-muted sm:mb-8" />

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
            {/* Left Gallery Skeleton (lg:col-span-7) */}
            <div className="flex flex-col gap-3.5 lg:col-span-7 lg:flex-row lg:gap-4">
              <div className="order-2 flex gap-2.5 lg:order-1 lg:w-[76px] lg:shrink-0 lg:flex-col">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="size-16 shrink-0 animate-pulse rounded-xl border border-surface-border bg-surface-muted sm:size-[72px]"
                  />
                ))}
              </div>
              <div className="order-1 flex-1 overflow-hidden rounded-3xl border border-surface-border bg-surface lg:order-2">
                <div className="aspect-square w-full p-4 sm:p-6">
                  <div className="h-full w-full animate-pulse rounded-2xl bg-surface-muted/75" />
                </div>
                <div className="flex items-center justify-between border-t border-surface-border/75 bg-base/60 px-4 py-3">
                  <div className="flex gap-1.5">
                    <div className="size-9 animate-pulse rounded-xl bg-surface-muted" />
                    <div className="size-9 animate-pulse rounded-xl bg-surface-muted" />
                  </div>
                  <div className="h-4 w-12 animate-pulse rounded bg-surface-muted" />
                  <div className="h-9 w-24 animate-pulse rounded-xl bg-surface-muted" />
                </div>
              </div>
            </div>

            {/* Right Controls Skeleton (lg:col-span-5) */}
            <div className="space-y-6 lg:col-span-5">
              <div className="flex items-center justify-between">
                <div className="h-6 w-24 animate-pulse rounded-full bg-surface-muted" />
                <div className="h-9 w-28 animate-pulse rounded-xl bg-surface-muted" />
              </div>
              <div className="space-y-2.5">
                <div className="h-9 w-5/6 animate-pulse rounded-lg bg-surface-muted" />
                <div className="h-4 w-3/4 animate-pulse rounded bg-surface-muted" />
              </div>
              <div className="border-y border-surface-border/75 py-4">
                <div className="h-9 w-40 animate-pulse rounded-lg bg-surface-muted" />
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="h-[3.75rem] animate-pulse rounded-xl bg-surface-muted" />
                <div className="h-[3.75rem] animate-pulse rounded-xl bg-surface-muted" />
                <div className="h-[3.75rem] animate-pulse rounded-xl bg-surface-muted" />
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <div className="h-11 w-24 animate-pulse rounded-xl bg-surface-muted" />
                  <div className="h-11 w-20 animate-pulse rounded-xl bg-surface-muted" />
                  <div className="h-11 w-20 animate-pulse rounded-xl bg-surface-muted" />
                  <div className="h-11 w-20 animate-pulse rounded-xl bg-surface-muted" />
                </div>
                <div className="h-16 w-full animate-pulse rounded-xl bg-surface-muted" />
              </div>
              <div className="h-12 w-full animate-pulse rounded-xl bg-surface-muted" />
            </div>
          </div>
        </div>
      </section>

      {/* Dark Espresso Roastery Profile Band Skeleton */}
      <section className="bg-studio py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-3">
            <div className="h-3.5 w-44 animate-pulse rounded bg-studio-elevated" />
            <div className="h-9 w-80 animate-pulse rounded-lg bg-studio-elevated" />
          </div>
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-48 animate-pulse rounded-2xl border border-studio-border bg-studio-elevated lg:col-span-7" />
            <div className="h-48 animate-pulse rounded-2xl border border-studio-border bg-studio-elevated lg:col-span-5" />
            <div className="h-24 animate-pulse rounded-2xl border border-studio-border bg-studio-elevated lg:col-span-12" />
          </div>
        </div>
      </section>

      <span className="sr-only">Memuat detail produk kopi...</span>
    </div>
  );
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  await connection();
  const { locale, slug } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const product = await getPublicProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [reviews, relatedProducts] = await Promise.all([
    getPublishedTestimonialsByProductId(product.id, 6),
    getRelatedPublicProducts(product.slug, product.category, 3),
  ]);

  const dict = getDictionary(locale);
  const copy = dict.productDetail;
  const roast = normalizeRoastSpectrum(product.roastLevel);
  const tastingNotes = parseTastingNotes(product.notes);

  const descriptionParagraphs = product.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const roastToneInfo = (() => {
    if (roast.key === "light") {
      return {
        tone: copy.roasteryProfile.lightRoastTone,
        description: null,
      };
    }
    if (roast.key === "medium") {
      return dict.landing.spectrum.roastStops.Medium;
    }
    if (roast.key === "mediumDark") {
      return dict.landing.spectrum.roastStops["Medium-Dark"];
    }
    return dict.landing.spectrum.roastStops.Dark;
  })();

  const spectrumFillPercent = ((roast.step - 1) / 3) * 100;

  return (
    <div className="pb-24 sm:pb-0">
      {/* Above the Fold — Gallery & Purchase Controls */}
      <section className="bg-base pt-6 pb-14 sm:py-10 lg:py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-6 sm:mb-8">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-copy-muted sm:text-sm">
              <li>
                <Link
                  href={localePath(locale)}
                  className="rounded-md transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {copy.breadcrumbHome}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight
                  className="size-3.5 text-copy-muted/70"
                  strokeWidth={1.75}
                />
              </li>
              <li>
                <Link
                  href={localePath(locale, "katalog")}
                  className="rounded-md transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  {copy.breadcrumbCatalog}
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight
                  className="size-3.5 text-copy-muted/70"
                  strokeWidth={1.75}
                />
              </li>
              <li
                aria-current="page"
                className="truncate font-semibold text-copy-primary"
              >
                {product.name}
              </li>
            </ol>
          </nav>

          {/* 12-Column Above-the-Fold Grid: lg:col-span-7 Gallery + lg:col-span-5 Controls */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
            {/* Left Column — Sticky Museum-Mat Gallery & Dark Studio Lightbox */}
            <div className="lg:col-span-7">
              <ProductGallery
                images={product.images}
                productName={product.name}
                copy={copy.gallery}
              />
            </div>

            {/* Right Column — Streamlined Header & Interactive Controls */}
            <div className="space-y-6 lg:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center rounded-full bg-accent-dim px-3 py-1 text-xs font-semibold tracking-[0.04em] text-brand">
                    {product.category}
                  </span>

                  <ProductShareButton copy={copy} />
                </div>

                <h1 className="mt-3 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
                  {product.name}
                </h1>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-copy-muted sm:text-sm">
                  <span className="font-medium text-copy-primary/90">
                    {product.roastLevel}
                  </span>
                  <span aria-hidden="true" className="text-copy-muted/60">
                    ·
                  </span>
                  <span>{product.origin}</span>
                  <span aria-hidden="true" className="text-copy-muted/60">
                    ·
                  </span>
                  <a
                    href="#roastery-profile"
                    className="inline-flex items-center gap-1 font-semibold text-brand underline-offset-4 transition-colors hover:text-brand-hover hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span>{copy.jumpToProfileCta}</span>
                    <ArrowDown
                      className="size-3.5 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>

              <ProductDetailControls
                product={product}
                copy={copy}
                grindStops={dict.landing.spectrum.grindStops}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 1 — Dark Espresso Roastery Profile Band (#1C1613) */}
      <section
        id="roastery-profile"
        aria-labelledby="roastery-profile-heading"
        className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] bg-studio py-14 text-studio-foreground sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim">
              {copy.roasteryProfile.eyebrow}
            </p>
            <h2
              id="roastery-profile-heading"
              className="mt-2.5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-studio-foreground"
            >
              {copy.roasteryProfile.heading}
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* A. Visual 4-Step Roast Spectrum Meter */}
            <div className="rounded-2xl border border-studio-border bg-studio-elevated p-5 sm:p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-studio-muted">
                  {copy.roasteryProfile.roastSpectrumLabel}
                </p>
                <span className="inline-flex items-center rounded-full border border-studio-border-strong bg-studio px-3 py-1 text-xs font-semibold text-studio-foreground">
                  {roast.rawLabel}
                </span>
              </div>

              {/* 4-Step Spectrum Track + Nodes */}
              <div
                role="img"
                aria-label={`${copy.roastLabel}: ${roast.rawLabel} (${roast.step} / 4)`}
                className="relative mt-7"
              >
                {/* Continuous Track spanning center of step 1 (12.5%) to center of step 4 (87.5%) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[10px] right-[12.5%] left-[12.5%] h-2 overflow-hidden rounded-full bg-studio-border-strong/45"
                >
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${spectrumFillPercent}%` }}
                  />
                </div>

                <div className="relative grid grid-cols-4 gap-1">
                  {ROAST_SPECTRUM_STEPS.map((item) => {
                    const isActive = item.step === roast.step;
                    const isPassed = item.step < roast.step;
                    const fullLabel = copy.roasteryProfile.steps[item.key];

                    return (
                      <div
                        key={item.key}
                        className="flex flex-col items-center text-center"
                      >
                        <span
                          aria-hidden="true"
                          className="flex h-7 items-center justify-center"
                        >
                          {isActive ? (
                            <span className="size-4 rounded-full bg-accent-dim ring-4 ring-accent" />
                          ) : isPassed ? (
                            <span className="size-3 rounded-full border border-accent-dim/70 bg-accent" />
                          ) : (
                            <span className="size-2.5 rounded-full border border-studio-border-strong bg-studio-border-strong" />
                          )}
                        </span>
                        <span
                          className={
                            isActive
                              ? "mt-2 text-xs font-semibold text-studio-foreground"
                              : "mt-2 text-xs font-medium text-studio-muted"
                          }
                        >
                          <span className="sm:hidden">
                            {item.mobileShortLabel}
                          </span>
                          <span className="hidden sm:inline">{fullLabel}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Active Roast Tone & Description Cue */}
              <div className="mt-6 border-t border-studio-border pt-4">
                <p className="text-sm font-semibold text-accent-dim">
                  {roastToneInfo.tone}
                </p>
                {roastToneInfo.description ? (
                  <p className="mt-1 text-xs leading-relaxed text-studio-muted sm:text-sm">
                    {roastToneInfo.description}
                  </p>
                ) : null}
              </div>
            </div>

            {/* B. Origin & Available Grinds Sub-Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-studio-border bg-studio-elevated p-5 sm:p-6 lg:col-span-5">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-studio-muted">
                  {copy.originLabel}
                </p>
                <p className="mt-2.5 flex items-start gap-2 text-[1rem] font-semibold leading-snug text-studio-foreground">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-accent-dim"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{product.origin}</span>
                </p>
              </div>

              {product.grindOptions.length > 0 ? (
                <div className="mt-5 border-t border-studio-border pt-5">
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-studio-muted">
                    {copy.roasteryProfile.availableGrindsLabel}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {product.grindOptions.map((grind) => (
                      <li
                        key={grind}
                        className="rounded-lg border border-studio-border-strong bg-studio px-2.5 py-1 text-xs font-medium text-studio-foreground"
                      >
                        {grind}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {/* C. Tasting Notes Visual Strip */}
            {tastingNotes.length > 0 ? (
              <div className="rounded-2xl border border-studio-border bg-studio-elevated p-5 sm:p-6 lg:col-span-12">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className="size-4 shrink-0 text-accent-dim"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-studio-muted">
                      {copy.tastingNotesLabel}
                    </p>
                  </div>

                  <ul className="flex flex-wrap items-center gap-2.5">
                    {tastingNotes.map((note) => (
                      <li
                        key={note}
                        className="rounded-xl border border-studio-border-strong bg-studio px-4 py-2 font-display text-sm font-semibold text-studio-foreground sm:text-[1rem]"
                      >
                        {note}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* Section 2 — Cerita & Karakter Kopi */}
      <section
        aria-labelledby="coffee-story-heading"
        className="bg-base py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
            {/* Editorial Product Description */}
            <div className="lg:col-span-7">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                {copy.story.eyebrow}
              </p>
              <h2
                id="coffee-story-heading"
                className="mt-2.5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
              >
                {copy.descriptionHeading}
              </h2>

              <div className="mt-5 max-w-prose space-y-4 text-[1rem] leading-[1.75] text-copy-muted">
                {descriptionParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            {/* 3 Concise Roastery Craft Points */}
            <div className="rounded-2xl border border-surface-border bg-surface p-6 lg:col-span-5">
              <ol className="divide-y divide-surface-border/75">
                {copy.story.highlights.map((highlight, index) => (
                  <li
                    key={highlight.title}
                    className={
                      index === 0
                        ? "pb-5"
                        : index === copy.story.highlights.length - 1
                          ? "pt-5"
                          : "py-5"
                    }
                  >
                    <div className="flex items-start gap-3.5">
                      <span className="mt-0.5 font-mono text-xs font-semibold text-brand tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold text-copy-primary">
                          {highlight.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-copy-muted sm:text-sm">
                          {highlight.description}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3 — Ulasan Pembeli Varian Ini */}
      <section
        aria-labelledby="product-reviews-heading"
        className="border-y border-surface-border bg-surface-muted py-14 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                {copy.productReviews.eyebrow}
              </p>
              <h2
                id="product-reviews-heading"
                className="mt-2.5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
              >
                {copy.productReviews.heading}
              </h2>
            </div>

            {reviews.count > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-surface-border bg-surface px-4 py-2 text-sm tabular-nums">
                  <Star
                    className="size-4 fill-accent text-accent"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span className="font-bold text-copy-primary">
                    {reviews.averageRating.toFixed(1)} / 5
                  </span>
                  <span aria-hidden="true" className="text-copy-muted/60">
                    ·
                  </span>
                  <span className="text-xs font-medium text-copy-muted">
                    ({reviews.count} {copy.productReviews.countSuffix})
                  </span>
                </div>

                <Link
                  href={localePath(locale, "review")}
                  className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-9"
                >
                  <span>{copy.productReviews.viewAllCta}</span>
                  <ArrowRight
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            ) : null}
          </div>

          {reviews.count > 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {reviews.items.map((review) => (
                <article
                  key={review.id}
                  className="flex h-full flex-col justify-between rounded-2xl border border-surface-border bg-surface p-5"
                >
                  <div>
                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`${dict.reviews.ratingAriaPrefix} ${review.rating} ${dict.reviews.ratingAriaOutOf}`}
                    >
                      {Array.from({ length: 5 }).map((_, starIndex) => (
                        <Star
                          key={starIndex}
                          className={
                            starIndex < review.rating
                              ? "size-4 fill-accent text-accent"
                              : "size-4 text-surface-border"
                          }
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      ))}
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-copy-primary">
                      &ldquo;{review.content}&rdquo;
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-surface-border/75 pt-3.5">
                    <p className="truncate text-sm font-semibold text-copy-primary">
                      {review.authorName}
                    </p>
                    <span className="shrink-0 rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-copy-muted">
                      {dict.reviews.sourceViaPrefix}{" "}
                      {dict.reviews.sourceLabels[review.source]}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="mx-auto mt-8 max-w-2xl rounded-2xl border border-surface-border bg-surface px-6 py-10 text-center">
              <div className="mx-auto inline-flex size-11 items-center justify-center rounded-full bg-surface-muted text-brand">
                <MessageSquareQuote
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-copy-primary">
                {copy.productReviews.emptyTitle}
              </h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-copy-muted">
                {copy.productReviews.emptyDescription}
              </p>
              <div className="mt-6">
                <Link
                  href={localePath(locale, "review")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-surface-border bg-base px-5 py-2.5 text-sm font-semibold text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <span>{copy.productReviews.emptyCta}</span>
                  <ArrowRight
                    className="size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Section 4 — Eksplorasi Varian Lainnya (Related Products) */}
      {relatedProducts.length > 0 ? (
        <section
          aria-labelledby="related-products-heading"
          className="bg-base py-14 sm:py-16 lg:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
                  {copy.relatedProducts.eyebrow}
                </p>
                <h2
                  id="related-products-heading"
                  className="mt-2.5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
                >
                  {copy.relatedProducts.heading}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
                  {copy.relatedProducts.subtitle}
                </p>
              </div>

              <Link
                href={localePath(locale, "katalog")}
                className="hidden min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:inline-flex"
              >
                <span>{copy.relatedProducts.viewCatalogCta}</span>
                <ArrowRight
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((related) => (
                <ProductCard
                  key={related.id}
                  product={related}
                  locale={locale}
                  startingFromLabel={dict.catalog.startingFrom}
                  imageSizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw"
                />
              ))}
            </div>

            <div className="mt-8 flex justify-center sm:hidden">
              <Link
                href={localePath(locale, "katalog")}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
              >
                <span>{copy.relatedProducts.viewCatalogCta}</span>
                <ArrowRight
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
