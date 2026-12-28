"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Check, Coffee, ExternalLink, Share2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ROASTERY_EASE } from "@/components/storefront/motion-primitives";
import { formatRupiah } from "@/lib/format";
import { trackOutboundClick } from "@/lib/track-outbound-click";
import type { Dictionary } from "@/lib/i18n";
import type { PublicProductDetail } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface ProductShareButtonProps {
  copy: Pick<
    Dictionary["productDetail"],
    "shareButton" | "shareCopied" | "shareError" | "shareAriaLabel"
  >;
}

export function ProductShareButton({ copy }: ProductShareButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyLink = async () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    const url = window.location.href;
    let success = false;

    try {
      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(url);
        success = true;
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = url;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand("copy");
        document.body.removeChild(textarea);
      }
    } catch {
      success = false;
    }

    setStatus(success ? "copied" : "error");
    timerRef.current = setTimeout(() => {
      setStatus("idle");
      timerRef.current = null;
    }, 2500);
  };

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={handleCopyLink}
        aria-label={copy.shareAriaLabel}
        className={cn(
          "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border bg-surface px-3 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:min-h-9",
          status === "copied"
            ? "border-success/50 text-success"
            : status === "error"
              ? "border-danger/50 text-danger"
              : "border-surface-border text-copy-primary hover:border-brand/50 hover:text-brand",
        )}
      >
        {status === "copied" ? (
          <Check
            className="size-3.5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : (
          <Share2
            className="size-3.5 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
        <span>
          {status === "copied"
            ? copy.shareCopied
            : status === "error"
              ? copy.shareError
              : copy.shareButton}
        </span>
      </button>

      <span role="status" aria-live="polite" className="sr-only">
        {status === "copied"
          ? copy.shareCopied
          : status === "error"
            ? copy.shareError
            : ""}
      </span>
    </div>
  );
}

interface ProductDetailControlsProps {
  product: PublicProductDetail;
  copy: Dictionary["productDetail"];
  grindStops: Dictionary["landing"]["spectrum"]["grindStops"];
}

export function ProductDetailControls({
  product,
  copy,
  grindStops,
}: ProductDetailControlsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedSizeId, setSelectedSizeId] = useState<string>(
    product.sizes[0]?.id ?? "",
  );
  const [selectedGrind, setSelectedGrind] = useState<string>(
    product.grindOptions[0] ?? "",
  );
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const sizeLabelId = useId();
  const grindLabelId = useId();
  const sizeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const grindRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const primaryCtaRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const target = primaryCtaRef.current;
    if (!target || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) {
          return;
        }
        setShowStickyBar(
          !entry.isIntersecting && entry.boundingClientRect.top < 0,
        );
      },
      { threshold: 0 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const footerEl = document.getElementById("public-footer");
    if (!footerEl) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFooterVisible(Boolean(entry?.isIntersecting));
      },
      { threshold: 0 },
    );

    observer.observe(footerEl);
    return () => observer.disconnect();
  }, []);

  const stickyBarVisible = showStickyBar && !isFooterVisible;

  const selectedSize =
    product.sizes.find((item) => item.id === selectedSizeId) ??
    product.sizes[0] ??
    null;

  const hasShopeeUrl = product.shopeeUrl.trim().length > 0;
  const hasTokopediaUrl = Boolean(
    product.tokopediaUrl && product.tokopediaUrl.trim().length > 0,
  );

  const activeGrindInfo =
    selectedGrind && selectedGrind in grindStops
      ? grindStops[selectedGrind as keyof typeof grindStops]
      : null;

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
        {/* Dynamic Price Readout (fixed min-height prevents CLS on size switch) */}
        <div className="flex min-h-[2.75rem] items-baseline gap-3 border-y border-surface-border/75 py-4">
          <p
            aria-live="polite"
            className="text-3xl font-bold tracking-tight text-copy-primary tabular-nums sm:text-[2.125rem]"
          >
            {formattedPrice}
          </p>
          {selectedSize ? (
            <span className="rounded-lg bg-surface-muted px-2.5 py-1 font-mono text-xs font-semibold text-copy-muted tabular-nums">
              {selectedSize.label}
            </span>
          ) : null}
        </div>

        {/* Size Selector (2-line pills: weight + inline sub-price comparison) */}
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
              className={
                product.sizes.length === 3
                  ? "grid grid-cols-3 gap-2.5"
                  : "flex flex-wrap gap-2.5"
              }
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
                      "min-h-[3.75rem] cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
                      selected
                        ? "border-brand bg-brand text-brand-foreground"
                        : "border-surface-border bg-surface text-copy-primary hover:border-brand/50 hover:bg-surface-muted/70",
                    )}
                  >
                    <span className="block text-sm font-bold leading-tight tabular-nums">
                      {sizeOption.label}
                    </span>
                    <span
                      className={cn(
                        "mt-1 block truncate text-xs font-medium leading-tight tabular-nums",
                        selected ? "text-accent-dim" : "text-copy-muted",
                      )}
                    >
                      {formatRupiah(sizeOption.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Grind Selector (layoutId active pill + Live Brew-Hint Micro-Card) */}
        {product.grindOptions.length > 0 ? (
          <div className="space-y-3">
            <p
              id={grindLabelId}
              className="text-sm font-semibold text-copy-primary"
            >
              {copy.grindLabel}
            </p>
            <div
              role="radiogroup"
              aria-labelledby={grindLabelId}
              className="flex flex-wrap gap-2"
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
                      "relative inline-flex min-h-11 cursor-pointer items-center justify-center overflow-hidden rounded-xl border px-3.5 py-2 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
                      selected
                        ? "border-brand font-semibold text-brand-foreground"
                        : "border-surface-border bg-surface font-medium text-copy-primary hover:border-brand/50 hover:bg-surface-muted/70",
                    )}
                  >
                    {selected ? (
                      <motion.span
                        layoutId="pdp-grind-active-pill"
                        aria-hidden="true"
                        transition={{
                          duration: prefersReducedMotion ? 0.01 : 0.22,
                          ease: ROASTERY_EASE,
                        }}
                        className="absolute inset-0 rounded-[inherit] bg-brand"
                      />
                    ) : null}
                    <span className="relative z-10">{grindOption}</span>
                  </button>
                );
              })}
            </div>

            {activeGrindInfo ? (
              <div
                aria-live="polite"
                className="flex items-start gap-2.5 rounded-xl border border-surface-border bg-surface-muted/85 px-3.5 py-2.5"
              >
                <Coffee
                  className="mt-0.5 size-4 shrink-0 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-brand">
                    {copy.brewHintLabel}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-copy-primary">
                    {activeGrindInfo.brewHint}
                  </p>
                </div>
              </div>
            ) : null}

            <p className="text-xs leading-relaxed text-copy-muted">
              {copy.grindHelperText}
            </p>
          </div>
        ) : null}

        {/* Outbound Marketplace CTA Block (IntersectionObserver sentinel for Mobile Sticky Bar) */}
        <div ref={primaryCtaRef} className="space-y-3 pt-1">
          {hasShopeeUrl ? (
            <a
              href={product.shopeeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackOutboundClick({
                  target: "SHOPEE_PDP",
                  productId: product.id,
                })
              }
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
              onClick={() =>
                trackOutboundClick({
                  target: "TOKOPEDIA_PDP",
                  productId: product.id,
                })
              }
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

      {/* Solid Mobile Sticky Bottom Bar (< 640px, ZERO backdrop-filter, IntersectionObserver-triggered, hides when #public-footer enters view) */}
      <div
        role="region"
        aria-label={copy.stickyBarAriaLabel}
        aria-hidden={!stickyBarVisible}
        inert={!stickyBarVisible ? true : undefined}
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t border-surface-border bg-surface px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-10px_28px_-14px_color-mix(in_srgb,var(--color-copy-primary)_16%,transparent)] transition-[transform,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none sm:hidden",
          stickyBarVisible
            ? "translate-y-0 opacity-100"
            : "pointer-events-none translate-y-full opacity-0",
        )}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="min-w-0">
            {selectedSize ? (
              <p className="truncate text-xs font-medium text-copy-muted tabular-nums">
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
              onClick={() =>
                trackOutboundClick({
                  target: "SHOPEE_PDP",
                  productId: product.id,
                })
              }
              tabIndex={stickyBarVisible ? 0 : -1}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
              tabIndex={-1}
              className="inline-flex min-h-11 shrink-0 cursor-not-allowed items-center justify-center rounded-xl bg-surface-muted px-4 text-xs font-semibold text-copy-muted"
            >
              {copy.shopeeUnavailable}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
