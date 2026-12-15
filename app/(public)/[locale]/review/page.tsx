import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowRight, MessageSquareQuote, Star } from "lucide-react";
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
    <div className="space-y-8" aria-busy="true">
      <div className="h-11 w-72 animate-pulse rounded-xl bg-surface-muted" />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="flex h-52 flex-col justify-between rounded-2xl border border-surface-border bg-surface p-6"
          >
            <div className="flex items-center justify-between">
              <div className="h-4 w-24 animate-pulse rounded bg-surface-muted" />
              <div className="h-5 w-16 animate-pulse rounded-lg bg-surface-muted" />
            </div>
            <div className="space-y-2">
              <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
              <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="h-4 w-32 animate-pulse rounded bg-surface-muted" />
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
      <div className="rounded-2xl border border-surface-border bg-surface px-6 py-16 text-center">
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
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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

  return (
    <div className="space-y-10">
      {/* Summary Pill */}
      <div className="inline-flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-surface-border bg-surface px-4 py-2.5 text-sm">
        <div className="inline-flex items-center gap-1.5 font-bold text-copy-primary tabular-nums">
          <Star
            className="size-4 fill-accent text-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{averageRating.toFixed(1)}</span>
          <span className="font-normal text-copy-muted">/ 5</span>
        </div>

        <span
          aria-hidden="true"
          className="h-4 w-px bg-surface-border"
        />

        <p className="text-copy-muted tabular-nums">
          <span className="font-semibold text-copy-primary">{count}</span>{" "}
          {copy.totalReviewsLabel}
        </p>
      </div>

      {/* Testimonials Grid */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-surface-border bg-surface p-6"
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div
                  className="flex items-center gap-0.5"
                  aria-label={`${copy.ratingAriaPrefix} ${item.rating} ${copy.ratingAriaOutOf}`}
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

              <p className="text-sm leading-relaxed text-copy-primary sm:text-[0.9375rem]">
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

      {/* Closing CTA Strip */}
      <div className="rounded-2xl border border-surface-border bg-surface-muted/70 p-7 sm:p-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-1.5">
            <h2 className="text-xl font-bold tracking-[-0.02em] text-copy-primary sm:text-2xl">
              {copy.ctaHeading}
            </h2>
            <p className="text-sm leading-relaxed text-copy-muted">
              {copy.ctaDescription}
            </p>
          </div>

          <div className="shrink-0">
            <Link
              href={localePath(locale, "katalog")}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
            >
              <span>{copy.ctaButton}</span>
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
    <section className="bg-base py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <header className="max-w-2xl pb-8 sm:pb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent">
            {reviews.eyebrow}
          </p>
          <h1 className="mt-2.5 text-3xl font-bold tracking-[-0.02em] text-copy-primary sm:text-4xl">
            {reviews.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-base">
            {reviews.subtitle}
          </p>
        </header>

        <Suspense fallback={<ReviewsSkeleton />}>
          <TestimonialsListSection locale={locale} copy={reviews} />
        </Suspense>
      </div>
    </section>
  );
}
