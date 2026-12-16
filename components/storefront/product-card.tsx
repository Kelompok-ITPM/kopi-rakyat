import Image from "next/image";
import Link from "next/link";
import { Coffee } from "lucide-react";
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

  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-brand/50 hover:shadow-[0_12px_28px_-16px_color-mix(in_srgb,var(--color-copy-primary)_22%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface-muted">
        {primaryImage ? (
          <Image
            src={primaryImage.url}
            alt={primaryImage.altText || product.name}
            fill
            sizes={imageSizes}
            unoptimized={!isNextOptimizedImageUrl(primaryImage.url)}
            className="object-cover object-center transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-copy-muted/60">
            <Coffee className="size-10" strokeWidth={1.75} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex max-w-full items-center truncate rounded-lg bg-accent-dim px-2.5 py-0.5 text-xs font-semibold text-brand">
            {product.roastLevel}
          </span>
          <span className="truncate text-xs font-medium text-copy-muted">
            {product.origin}
          </span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-[1rem] font-semibold leading-snug text-copy-primary transition-colors duration-150 group-hover:text-brand">
          {product.name}
        </h3>

        <p className="mt-1.5 line-clamp-1 text-sm text-copy-muted">
          {product.notes}
        </p>

        <div className="mt-auto pt-4">
          <p className="border-t border-surface-border/70 pt-3 text-sm font-bold text-copy-primary tabular-nums">
            {product.startingPrice !== null
              ? `${startingFromLabel} ${formatRupiah(product.startingPrice)}`
              : "—"}
          </p>
        </div>
      </div>
    </Link>
  );
}
