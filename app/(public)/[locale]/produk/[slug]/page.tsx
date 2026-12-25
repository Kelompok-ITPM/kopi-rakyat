import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ChevronRight, Flame, MapPin, Sparkles } from "lucide-react";
import { ProductDetailControls } from "@/components/storefront/product-detail-controls";
import { ProductGallery } from "@/components/storefront/product-gallery";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";
import { getPublicProductBySlug } from "@/lib/queries/products";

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
    <section
      role="status"
      aria-label="Memuat detail produk"
      className="bg-base py-10 sm:py-14"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 h-4 w-56 animate-pulse rounded bg-surface-muted" />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <div className="aspect-square w-full animate-pulse rounded-3xl border border-surface-border bg-surface-muted" />
          </div>
          <div className="space-y-6 lg:col-span-6">
            <div className="h-6 w-44 animate-pulse rounded-lg bg-surface-muted" />
            <div className="h-10 w-3/4 animate-pulse rounded-lg bg-surface-muted" />
            <div className="h-20 w-full animate-pulse rounded-2xl bg-surface-muted" />
            <div className="h-10 w-40 animate-pulse rounded-lg bg-surface-muted" />
            <div className="flex gap-2.5">
              <div className="h-11 w-24 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-11 w-24 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-11 w-24 animate-pulse rounded-xl bg-surface-muted" />
            </div>
            <div className="h-12 w-full animate-pulse rounded-xl bg-surface-muted" />
          </div>
        </div>
      </div>
      <span className="sr-only">Memuat detail produk kopi...</span>
    </section>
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

  const dict = getDictionary(locale);
  const copy = dict.productDetail;

  const descriptionParagraphs = product.description
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <section className="bg-base pt-8 pb-28 sm:py-12 lg:py-16">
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
              <ChevronRight className="size-3.5 text-copy-muted/70" strokeWidth={1.75} />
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
              <ChevronRight className="size-3.5 text-copy-muted/70" strokeWidth={1.75} />
            </li>
            <li
              aria-current="page"
              className="truncate font-semibold text-copy-primary"
            >
              {product.name}
            </li>
          </ol>
        </nav>

        {/* Two-Column Desktop Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Left Column — Sticky Photo Gallery */}
          <div className="lg:col-span-6">
            <ProductGallery
              images={product.images}
              productName={product.name}
              locale={locale}
            />
          </div>

          {/* Right Column — Product Info & Variant Controls */}
          <div className="space-y-6 lg:col-span-6">
            {/* Metadata Badges */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-lg bg-accent-dim px-3 py-1 text-xs font-semibold text-brand">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent-dim px-3 py-1 text-xs font-semibold text-brand">
                <Flame
                  className="size-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{product.roastLevel}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-surface-muted px-3 py-1 text-xs font-medium text-copy-muted">
                <MapPin
                  className="size-3.5 shrink-0 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{product.origin}</span>
              </span>
            </div>

            {/* Product Title */}
            <div>
              <h1 className="font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
                {product.name}
              </h1>
            </div>

            {/* Tasting Notes Highlight Strip */}
            <div className="rounded-2xl border border-surface-border bg-surface-muted/70 px-4 py-3.5">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface text-accent">
                  <Sparkles
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.06em] text-copy-muted">
                    {copy.tastingNotesLabel}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-copy-primary">
                    {product.notes}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Size, Grind & Marketplace Controls */}
            <ProductDetailControls product={product} copy={copy} />

            {/* Product Description */}
            <div className="border-t border-surface-border pt-6">
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-copy-primary">
                {copy.descriptionHeading}
              </h2>

              <dl className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-surface-border bg-surface p-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-copy-muted">
                    {copy.originLabel}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-copy-primary">
                    {product.origin}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-copy-muted">
                    {copy.roastLabel}
                  </dt>
                  <dd className="mt-0.5 font-semibold text-copy-primary">
                    {product.roastLevel}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 space-y-3 text-sm leading-relaxed text-copy-muted sm:text-[0.9375rem]">
                {descriptionParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
