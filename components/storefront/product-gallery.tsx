"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import { Coffee } from "lucide-react";
import { isNextOptimizedImageUrl } from "@/components/storefront/product-card";
import type { Locale } from "@/lib/i18n";
import type { PublicProductImage } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: PublicProductImage[];
  productName: string;
  locale: Locale;
}

export function ProductGallery({
  images,
  productName,
  locale,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex] ?? null;

  const handleThumbKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (images.length <= 1) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % images.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + images.length) % images.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = images.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setActiveIndex(nextIndex);
      thumbRefs.current[nextIndex]?.focus();
    }
  };

  const galleryAriaLabel =
    locale === "en" ? "Product photo thumbnails" : "Pilihan foto produk";

  return (
    <div className="space-y-4 lg:sticky lg:top-24">
      <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-surface-border bg-surface">
        {activeImage ? (
          <Image
            key={activeImage.id}
            src={activeImage.url}
            alt={activeImage.altText || productName}
            fill
            priority
            sizes="(min-width: 1024px) 48vw, 100vw"
            unoptimized={!isNextOptimizedImageUrl(activeImage.url)}
            className="object-cover object-center"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-muted text-copy-muted/70">
            <Coffee className="size-12" strokeWidth={1.75} aria-hidden="true" />
            <span className="text-xs font-medium">{productName}</span>
          </div>
        )}
      </div>

      {images.length > 1 ? (
        <div
          role="tablist"
          aria-label={galleryAriaLabel}
          className="flex items-center gap-3 overflow-x-auto pb-1"
        >
          {images.map((image, index) => {
            const selected = index === safeIndex;

            return (
              <button
                key={image.id}
                ref={(el) => {
                  thumbRefs.current[index] = el;
                }}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={`${productName} — ${index + 1}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveIndex(index)}
                onKeyDown={(event) => handleThumbKeyDown(event, index)}
                className={cn(
                  "relative size-20 shrink-0 overflow-hidden rounded-xl border bg-surface transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
                  selected
                    ? "border-brand ring-2 ring-brand/20"
                    : "border-surface-border opacity-80 hover:border-brand/50 hover:opacity-100",
                )}
              >
                <Image
                  src={image.url}
                  alt={image.altText || `${productName} ${index + 1}`}
                  fill
                  sizes="80px"
                  unoptimized={!isNextOptimizedImageUrl(image.url)}
                  className="object-cover object-center"
                />
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
