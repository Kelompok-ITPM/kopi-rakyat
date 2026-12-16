import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Coffee, MapPin } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import type { PublicProductCard } from "@/lib/queries/products";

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

function parseTastingNotes(rawNotes: string, maxItems = 3): string[] {
  return rawNotes
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

function getShortRoastLabel(roastLevel: string): string {
  const trimmed = roastLevel.trim();
  const withoutSuffix = trimmed.replace(/\s+roast$/i, "");
  return withoutSuffix || trimmed;
}

function getRoastDotClasses(roastLevel: string): [string, string, string] {
  const normalized = roastLevel.toLowerCase();

  if (normalized.includes("dark") && !normalized.includes("medium")) {
    return ["bg-copy-primary", "bg-copy-primary", "bg-copy-primary"];
  }
  if (normalized.includes("medium") && normalized.includes("dark")) {
    return ["bg-brand", "bg-brand", "bg-accent"];
  }
  if (normalized.includes("light")) {
    return ["bg-accent", "bg-surface-border", "bg-surface-border"];
  }
  return ["bg-accent", "bg-accent", "bg-surface-border"];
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
  const shortRoastLabel = getShortRoastLabel(product.roastLevel);
  const roastDots = getRoastDotClasses(product.roastLevel);

  return (
    <Link
      href={href}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[5px] hover:border-brand/45 hover:shadow-[0_20px_42px_-20px_color-mix(in_srgb,var(--color-brand)_28%,transparent),0_8px_18px_-10px_color-mix(in_srgb,var(--color-copy-primary)_13%,transparent)] focus-visible:-translate-y-[3px] focus-visible:border-brand/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base motion-reduce:hover:translate-y-0 motion-reduce:focus-visible:translate-y-0"
    >
      {/* Top Copper Accent Hairline Reveal */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2.5px] origin-left scale-x-0 bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
      />

      {/* Universal-Fit Studio Image Frame (1:1 object-contain, zero crop, zero overlays) */}
      <div className="relative aspect-square w-full border-b border-surface-border/75 bg-surface p-2.5 sm:p-3">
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

      {/* Roastery Spec Content Body */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Category Pill & Roast Depth Indicator */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-full bg-accent-dim px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-brand">
            {product.category}
          </span>

          <span
            title={product.roastLevel}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-copy-muted"
          >
            <span className="inline-flex items-center gap-0.5" aria-hidden="true">
              {roastDots.map((dotClass, dotIndex) => (
                <span
                  key={dotIndex}
                  className={`size-1.5 rounded-full ${dotClass}`}
                />
              ))}
            </span>
            <span className="truncate">{shortRoastLabel}</span>
          </span>
        </div>

        {/* Product Title & Origin */}
        <h3 className="mt-3 line-clamp-2 text-[1.0625rem] font-bold leading-snug tracking-[-0.015em] text-copy-primary transition-colors duration-200 group-hover:text-brand">
          {product.name}
        </h3>

        <p className="mt-1 flex items-center gap-1.5 text-xs text-copy-muted">
          <MapPin
            className="size-3.5 shrink-0 text-accent"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span className="truncate">{product.origin}</span>
        </p>

        {/* Scannable Tasting Notes Chips (max 3) */}
        {tastingNotes.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {tastingNotes.map((note) => (
              <span
                key={note}
                className="inline-flex items-center rounded-full border border-surface-border/75 bg-surface-muted/80 px-2.5 py-0.5 text-[11px] font-medium text-copy-primary/85 transition-colors duration-200 group-hover:border-accent/35 group-hover:bg-accent-dim/45"
              >
                {note}
              </span>
            ))}
          </div>
        ) : null}

        {/* Bottom-Pinned Sizes, Starting Price & Circular Arrow CTA */}
        <div className="mt-auto pt-4">
          {product.availableSizes.length > 0 ? (
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              {product.availableSizes.map((size) => (
                <span
                  key={size}
                  className="rounded-md border border-surface-border/70 bg-base px-2 py-0.5 font-mono text-[11px] font-medium text-copy-muted tabular-nums"
                >
                  {size}
                </span>
              ))}
            </div>
          ) : null}

          <div className="flex items-end justify-between gap-3 border-t border-surface-border/75 pt-3">
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-copy-muted">
                {startingFromLabel}
              </span>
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
