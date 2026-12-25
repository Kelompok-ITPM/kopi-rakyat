import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Coffee } from "lucide-react";
import { CatalogGrid } from "@/components/storefront/catalog-grid";
import { EditorialReveal } from "@/components/storefront/motion-primitives";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";
import { getActiveCatalogProducts } from "@/lib/queries/products";

interface CatalogPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: CatalogPageProps): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = isValidLocale(locale) ? locale : DEFAULT_LOCALE;
  const dict = getDictionary(resolvedLocale);

  return {
    title: dict.catalog.metaTitle,
    description: dict.catalog.metaDescription,
  };
}

function CatalogGridSkeleton() {
  return (
    <div className="space-y-8" aria-busy="true">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-9 w-24 animate-pulse rounded-xl bg-surface-muted"
            />
          ))}
        </div>
        <div className="h-5 w-36 animate-pulse rounded bg-surface-muted" />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-surface-border bg-surface"
          >
            <div className="aspect-square w-full animate-pulse bg-surface-muted" />
            <div className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <div className="h-5 w-20 animate-pulse rounded-full bg-surface-muted" />
                <div className="h-4 w-24 animate-pulse rounded bg-surface-muted" />
              </div>
              <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
              <div className="h-3.5 w-1/2 animate-pulse rounded bg-surface-muted" />
              <div className="flex gap-1.5">
                <div className="h-5 w-20 animate-pulse rounded-full bg-surface-muted" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-surface-muted" />
              </div>
              <div className="flex items-center justify-between pt-3">
                <div className="h-6 w-28 animate-pulse rounded bg-surface-muted" />
                <div className="size-9 animate-pulse rounded-full bg-surface-muted" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function CatalogContent({
  locale,
  copy,
}: {
  locale: Locale;
  copy: Dictionary["catalog"];
}) {
  await connection();
  const products = await getActiveCatalogProducts();

  if (products.length === 0) {
    return (
      <div className="rounded-2xl border border-surface-border bg-surface px-6 py-16 text-center">
        <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
          <Coffee className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-copy-primary">
          {copy.emptyCatalogTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-copy-muted">
          {copy.emptyCatalogDescription}
        </p>
        <div className="mt-6">
          <Link
            href={localePath(locale)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <ArrowLeft
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{copy.backHomeCta}</span>
          </Link>
        </div>
      </div>
    );
  }

  return <CatalogGrid products={products} locale={locale} copy={copy} />;
}

export default async function CatalogPage({ params }: CatalogPageProps) {
  const { locale } = await params;

  if (!isValidLocale(locale)) {
    notFound();
  }

  const dict = getDictionary(locale);
  const { catalog } = dict;

  return (
    <section className="bg-base py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <EditorialReveal className="max-w-2xl pb-8 sm:pb-10">
          <h1 className="font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {catalog.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {catalog.subtitle}
          </p>
        </EditorialReveal>

        <Suspense fallback={<CatalogGridSkeleton />}>
          <CatalogContent locale={locale} copy={catalog} />
        </Suspense>
      </div>
    </section>
  );
}
