import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Coffee } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import type { PublicProductCard } from "@/lib/queries/products";
import {
  formatSizeRange,
  normalizeRoastSpectrum,
  parseTastingNotes,
} from "@/lib/roast";

export function isNextOptimizedImageUrl(url: string): boolean {
  if (url.startsWith("/")) {
    return true;
  }
  try {
    const parsed = new URL(url);
    return parsed.hostname.toLowerCase() === "res.cloudinary.com";
  } catch {
    return false;
  }
}

interface ProductCardProps {
  product: PublicProductCard;
  locale: Locale;
  startingFromLabel: string;
  imageSizes?: string;
}

export function ProductCard({
  product,
  locale,
  startingFromLabel,
  imageSizes = "(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 94vw",
}: ProductCardProps) {
  const href = localePath(locale, `produk/${product.slug}`);
  const primaryImage = product.primaryImage;
  const tastingNotes = parseTastingNotes(product.notes, 3);
  const roast = normalizeRoastSpectrum(product.roastLevel);
  const sizeRange = formatSizeRange(product.availableSizes);

  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[5px] hover:border-brand/45 hover:shadow-[0_20px_42px_-20px_color-mix(in_srgb,var(--color-brand)_28%,transparent),0_8px_18px_-10px_color-mix(in_srgb,var(--color-copy-primary)_13%,transparent)] focus-visible:-translate-y-[3px] focus-visible:border-brand/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0"
    >
      {/* Top Copper Accent Hairline Reveal (Roastery Shelf Choreography) */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2.5px] origin-left scale-x-0 bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
      />

      {/* Museum-Mat White Photo Frame (1:1 object-contain, zero crop, zero overlays, zero img zoom) */}
      <div className="relative aspect-square w-full border-b border-surface-border/75 bg-surface p-3 sm:p-4">
        {primaryImage ? (
          <div className="relative h-full w-full">
            <Image
              src={primaryImage.url}
              alt={primaryImage.altText || product.name}
              fill
              sizes={imageSizes}
              unoptimized={!isNextOptimizedImageUrl(primaryImage.url)}
              className="object-contain object-center"
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-xl bg-surface-muted/60 text-copy-muted/60">
            <Coffee className="size-10" strokeWidth={1.75} aria-hidden="true" />
          </div>
        )}
      </div>

      {/* Editorial Roastery Content Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Row 1: Compact Category · Origin & Precision 4-Segment Roast Meter */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1 text-[11px] leading-none">
            <span className="shrink-0 font-semibold uppercase tracking-[0.06em] text-brand">
              {product.category}
            </span>
            <span aria-hidden="true" className="shrink-0 text-copy-muted/60">
              ·
            </span>
            <span
              title={product.origin}
              className="truncate font-medium text-copy-muted"
            >
              {product.origin}
            </span>
          </div>

          <span
            title={roast.rawLabel}
            className="inline-flex shrink-0 items-center gap-1.5 text-[11px] leading-none font-medium text-copy-muted"
          >
            <span
              className="inline-flex items-center gap-0.5"
              aria-hidden="true"
            >
              {[1, 2, 3, 4].map((segment) => {
                const filled = segment <= roast.step;
                return (
                  <span
                    key={segment}
                    className={
                      filled
                        ? `h-1 w-2.5 rounded-full ${roast.segmentFillClass}`
                        : "h-1 w-2.5 rounded-full border border-surface-border/80 bg-surface-muted"
                    }
                  />
                );
              })}
            </span>
            <span aria-hidden="true" className="whitespace-nowrap">
              {roast.shortLabel}
            </span>
            <span className="sr-only">{roast.rawLabel}</span>
          </span>
        </div>

        {/* Row 2: Editorial Display Title (Fraunces) */}
        <h3 className="mt-2.5 line-clamp-2 font-display text-[1.125rem] font-semibold leading-[1.26] tracking-[-0.015em] text-copy-primary transition-colors duration-200 group-hover:text-brand sm:text-[1.1875rem]">
          {product.name}
        </h3>

        {/* Row 3: Quiet Editorial Tasting Notes (Max 3, Copper Middots) */}
        {tastingNotes.length > 0 ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-copy-muted">
            {tastingNotes.map((note, idx) => (
              <span key={note}>
                {idx > 0 ? (
                  <span
                    aria-hidden="true"
                    className="mx-1.5 font-semibold text-accent"
                  >
                    ·
                  </span>
                ) : null}
                {note}
              </span>
            ))}
          </p>
        ) : null}

        {/* Row 4: Bottom-Pinned Size Range, Starting Price & Circular Arrow CTA */}
        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-surface-border/75 pt-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 truncate text-[11px] font-medium text-copy-muted">
                <span>{startingFromLabel}</span>
                {sizeRange ? (
                  <>
                    <span aria-hidden="true" className="text-copy-muted/60">
                      ·
                    </span>
                    <span className="font-mono tabular-nums">{sizeRange}</span>
                  </>
                ) : null}
              </p>
              <p className="mt-0.5 text-[1.0625rem] font-bold leading-tight tracking-[-0.02em] text-copy-primary tabular-nums sm:text-lg">
                {product.startingPrice !== null
                  ? formatRupiah(product.startingPrice)
                  : "—"}
              </p>
            </div>

            <span
              aria-hidden="true"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-surface-border bg-base text-brand transition-[background-color,border-color,color,transform] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:border-brand group-hover:bg-brand group-hover:text-brand-foreground group-focus-visible:border-brand group-focus-visible:bg-brand group-focus-visible:text-brand-foreground"
            >
              <ArrowUpRight
                className="size-4 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:translate-y-0"
                strokeWidth={1.75}
              />
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
