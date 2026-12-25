"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ExternalLink } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import type { PublicProductDetail } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface ProductDetailControlsProps {
  product: PublicProductDetail;
  copy: Dictionary["productDetail"];
}

export function ProductDetailControls({
  product,
  copy,
}: ProductDetailControlsProps) {
  const [selectedSizeId, setSelectedSizeId] = useState<string>(
    product.sizes[0]?.id ?? "",
  );
  const [selectedGrind, setSelectedGrind] = useState<string>(
    product.grindOptions[0] ?? "",
  );

  const sizeLabelId = useId();
  const grindLabelId = useId();
  const sizeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const grindRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const selectedSize =
    product.sizes.find((item) => item.id === selectedSizeId) ??
    product.sizes[0] ??
    null;

  const hasShopeeUrl = product.shopeeUrl.trim().length > 0;
  const hasTokopediaUrl = Boolean(
    product.tokopediaUrl && product.tokopediaUrl.trim().length > 0,
  );

  const handleSizeKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const count = product.sizes.length;
    if (count <= 1) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % count;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setSelectedSizeId(product.sizes[nextIndex].id);
      sizeRefs.current[nextIndex]?.focus();
    }
  };

  const handleGrindKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const count = product.grindOptions.length;
    if (count <= 1) {
      return;
    }

    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % count;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + count) % count;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = count - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      setSelectedGrind(product.grindOptions[nextIndex]);
      grindRefs.current[nextIndex]?.focus();
    }
  };

  const formattedPrice = selectedSize ? formatRupiah(selectedSize.price) : "—";

  return (
    <>
      <div className="space-y-6">
        {/* Dynamic Price Readout */}
        <div className="flex items-baseline gap-3">
          <p
            aria-live="polite"
            className="text-3xl font-bold tracking-tight text-copy-primary tabular-nums sm:text-[2rem]"
          >
            {formattedPrice}
          </p>
          {selectedSize ? (
            <span className="rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-copy-muted tabular-nums">
              {selectedSize.label}
            </span>
          ) : null}
        </div>

        {/* Size Selector */}
        {product.sizes.length > 0 ? (
          <div className="space-y-2.5">
            <p
              id={sizeLabelId}
              className="text-sm font-semibold text-copy-primary"
            >
              {copy.sizeLabel}
            </p>
            <div
              role="radiogroup"
              aria-labelledby={sizeLabelId}
              className="flex flex-wrap gap-2.5"
            >
              {product.sizes.map((sizeOption, index) => {
                const selected = selectedSize?.id === sizeOption.id;

                return (
                  <button
                    key={sizeOption.id}
                    ref={(el) => {
                      sizeRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSelectedSizeId(sizeOption.id)}
                    onKeyDown={(event) => handleSizeKeyDown(event, index)}
                    className={cn(
                      "min-w-[5.5rem] rounded-xl border px-4 py-2.5 text-sm font-semibold tabular-nums transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
                      selected
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-surface-border bg-surface text-copy-primary hover:border-brand/50 hover:bg-surface-muted/70",
                    )}
                  >
                    {sizeOption.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Grind Selector (does not change price) */}
        {product.grindOptions.length > 0 ? (
          <div className="space-y-2.5">
            <p
              id={grindLabelId}
              className="text-sm font-semibold text-copy-primary"
            >
              {copy.grindLabel}
            </p>
            <div
              role="radiogroup"
              aria-labelledby={grindLabelId}
              className="flex flex-wrap gap-2.5"
            >
              {product.grindOptions.map((grindOption, index) => {
                const selected = selectedGrind === grindOption;

                return (
                  <button
                    key={grindOption}
                    ref={(el) => {
                      grindRefs.current[index] = el;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setSelectedGrind(grindOption)}
                    onKeyDown={(event) => handleGrindKeyDown(event, index)}
                    className={cn(
                      "rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
                      selected
                        ? "border-brand bg-brand font-semibold text-brand-foreground"
                        : "border-surface-border bg-surface text-copy-primary hover:border-brand/50 hover:bg-surface-muted/70",
                    )}
                  >
                    {grindOption}
                  </button>
                );
              })}
            </div>
            <p className="text-xs leading-relaxed text-copy-muted">
              {copy.grindHelperText}
            </p>
          </div>
        ) : null}

        {/* Outbound Marketplace CTA Block */}
        <div className="space-y-3 pt-1">
          {hasShopeeUrl ? (
            <a
              href={product.shopeeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
            >
              <span>{copy.buyOnShopee}</span>
              <ExternalLink
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-surface-muted px-6 text-sm font-semibold text-copy-muted"
            >
              <span>{copy.shopeeUnavailable}</span>
            </button>
          )}

          {hasTokopediaUrl && product.tokopediaUrl ? (
            <a
              href={product.tokopediaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-surface-border bg-surface px-6 text-sm font-semibold text-copy-primary transition-colors duration-150 ease-out hover:border-brand/50 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
            >
              <span>{copy.buyOnTokopedia}</span>
              <ExternalLink
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </a>
          ) : null}
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar (< 640px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-surface-border bg-surface/95 px-4 py-3 backdrop-blur-sm sm:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            {selectedSize ? (
              <p className="text-xs font-medium text-copy-muted tabular-nums">
                {selectedSize.label}
                {selectedGrind ? ` · ${selectedGrind}` : ""}
              </p>
            ) : null}
            <p className="truncate text-[1rem] font-bold text-copy-primary tabular-nums">
              {formattedPrice}
            </p>
          </div>

          {hasShopeeUrl ? (
            <a
              href={product.shopeeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span>{copy.buyOnShopee}</span>
              <ExternalLink
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="inline-flex h-11 shrink-0 cursor-not-allowed items-center justify-center rounded-xl bg-surface-muted px-4 text-xs font-semibold text-copy-muted"
            >
              {copy.shopeeUnavailable}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
