import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, MessageSquareQuote } from "lucide-react";
import { EditorialReveal } from "@/components/storefront/motion-primitives";
import {
  TestimonialsSpotlightGrid,
  type SpotlightTestimonialItem,
} from "@/components/storefront/testimonials-spotlight-grid";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";
import { getPublishedTestimonials } from "@/lib/queries/testimonials";

interface ReviewPageProps {
  params: Promise<{ locale: string }>;
}

function formatReviewMonthYear(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export async function generateMetadata({
  params,
}: ReviewPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.reviews.metaTitle,
    description: dict.reviews.metaDescription,
  };
}

function ReviewsSkeleton() {
  return (
    <div className="space-y-10" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <div className="h-10 w-64 animate-pulse rounded-full bg-surface-muted" />
        <div className="h-11 w-80 max-w-full animate-pulse rounded-full bg-surface-muted" />
      </div>

      <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex h-60 flex-col justify-between rounded-3xl border border-surface-border bg-surface p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-11 animate-pulse rounded-full bg-surface-muted" />
                <div className="space-y-2">
                  <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
                  <div className="h-3 w-20 animate-pulse rounded bg-surface-muted" />
                </div>
              </div>
              <div className="h-4 w-20 animate-pulse rounded bg-surface-muted" />
            </div>

            <div className="space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="h-6 w-24 animate-pulse rounded-full bg-surface-muted" />
              <div className="h-6 w-32 animate-pulse rounded-full bg-surface-muted" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function TestimonialsListSection({
  locale,
  copy,
}: {
  locale: Locale;
  copy: Dictionary["reviews"];
}) {
  await connection();
  const { items, count, averageRating } = await getPublishedTestimonials();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-surface-border bg-surface px-6 py-16 text-center">
        <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
          <MessageSquareQuote
            className="size-6"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-copy-primary">
          {copy.emptyTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-copy-muted">
          {copy.emptyDescription}
        </p>
        <div className="mt-6">
          <Link
            href={localePath(locale, "katalog")}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <span>{copy.emptyCta}</span>
            <ArrowRight
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    );
  }

  const spotlightItems: SpotlightTestimonialItem[] = items.map((item) => ({
    id: item.id,
    authorName: item.authorName,
    source: item.source,
    rating: item.rating,
    content: item.content,
    formattedDate: formatReviewMonthYear(item.createdAt, locale),
    product: item.product
      ? {
          name: item.product.name,
          href: localePath(locale, `produk/${item.product.slug}`),
        }
      : null,
  }));

  return (
    <TestimonialsSpotlightGrid
      items={spotlightItems}
      count={count}
      averageRating={averageRating}
      catalogHref={localePath(locale, "katalog")}
      copy={{
        totalReviewsLabel: copy.totalReviewsLabel,
        ratingAriaPrefix: copy.ratingAriaPrefix,
        ratingAriaOutOf: copy.ratingAriaOutOf,
        filterAll: copy.filterAll,
        filterAriaLabel: copy.filterAriaLabel,
        sourceViaPrefix: copy.sourceViaPrefix,
        sourceLabels: copy.sourceLabels,
        emptyFilterTitle: copy.emptyFilterTitle,
        emptyFilterDescription: copy.emptyFilterDescription,
        resetFilterCta: copy.resetFilterCta,
        ctaHeading: copy.ctaHeading,
        ctaDescription: copy.ctaDescription,
        ctaButton: copy.ctaButton,
      }}
    />
  );
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { reviews } = dict;

  return (
    <section className="overflow-x-clip bg-base py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <EditorialReveal className="mx-auto max-w-2xl pb-8 text-center sm:pb-10">
          <h1 className="text-balance font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {reviews.title}
          </h1>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {reviews.subtitle}
          </p>
        </EditorialReveal>

        <Suspense fallback={<ReviewsSkeleton />}>
          <TestimonialsListSection locale={locale} copy={reviews} />
        </Suspense>
      </div>
    </section>
  );
}
