"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Coffee, Info, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  EditorialReveal,
  ROASTERY_EASE,
} from "@/components/storefront/motion-primitives";
import { isNextOptimizedImageUrl } from "@/components/storefront/product-card";
import { GRIND_OPTIONS, type GrindOption } from "@/lib/constants";
import { formatRupiah } from "@/lib/format";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import type { PublicProductCard } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

export type RoastSpectrumStop = "Medium" | "Medium-Dark" | "Dark";

const ROAST_STOPS: readonly RoastSpectrumStop[] = [
  "Medium",
  "Medium-Dark",
  "Dark",
] as const;

const ROAST_MARKER_PERCENT: Record<RoastSpectrumStop, string> = {
  Medium: "16%",
  "Medium-Dark": "50%",
  Dark: "84%",
};

export function normalizeRoastTier(roastLevel: string): RoastSpectrumStop {
  const lower = roastLevel.toLowerCase();
  const hasMedium = lower.includes("medium");
  const hasDark = lower.includes("dark");

  if (hasMedium && hasDark) {
    return "Medium-Dark";
  }
  if (hasDark) {
    return "Dark";
  }
  return "Medium";
}

function parseNotes(rawNotes: string): string[] {
  return rawNotes
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 3);
}

interface HomeChapter04SpectrumProps {
  products: PublicProductCard[];
  locale: Locale;
  copy: Dictionary["landing"]["spectrum"];
}

export function HomeChapter04Spectrum({
  products,
  locale,
  copy,
}: HomeChapter04SpectrumProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedRoast, setSelectedRoast] =
    useState<RoastSpectrumStop>("Medium-Dark");
  const [selectedGrind, setSelectedGrind] = useState<GrindOption>("Biji Utuh");

  const roastLabelId = useId();
  const grindLabelId = useId();
  const roastRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const grindRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const matchedProducts = useMemo(() => {
    return products.filter((product) => {
      const tier = normalizeRoastTier(product.roastLevel);
      if (tier !== selectedRoast) {
        return false;
      }
      return product.grindOptions.includes(selectedGrind);
    });
  }, [products, selectedRoast, selectedGrind]);

  const activeRoastInfo = copy.roastStops[selectedRoast];
  const activeGrindInfo = copy.grindStops[selectedGrind];

  const handleRoastKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIdx = (index + 1) % ROAST_STOPS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIdx = (index - 1 + ROAST_STOPS.length) % ROAST_STOPS.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = ROAST_STOPS.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      setSelectedRoast(ROAST_STOPS[nextIdx]);
      roastRefs.current[nextIdx]?.focus();
    }
  };

  const handleGrindKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIdx: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIdx = (index + 1) % GRIND_OPTIONS.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIdx = (index - 1 + GRIND_OPTIONS.length) % GRIND_OPTIONS.length;
    } else if (event.key === "Home") {
      nextIdx = 0;
    } else if (event.key === "End") {
      nextIdx = GRIND_OPTIONS.length - 1;
    }

    if (nextIdx !== null) {
      event.preventDefault();
      setSelectedGrind(GRIND_OPTIONS[nextIdx]);
      grindRefs.current[nextIdx]?.focus();
    }
  };

  const resetSelection = () => {
    setSelectedRoast("Medium-Dark");
    setSelectedGrind("Biji Utuh");
  };

  return (
    <section
      id="chapter-04"
      aria-labelledby="chapter-04-heading"
      className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] bg-base py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <EditorialReveal className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand tabular-nums">
            {copy.eyebrow}
          </p>
          <h2
            id="chapter-04-heading"
            className="mt-2.5 text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
          >
            {copy.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {copy.subtitle}
          </p>
        </EditorialReveal>

        {/* Interactive Roast & Grind Control Panel (Zero backdrop-filter) */}
        <div className="mt-10 rounded-3xl border border-surface-border bg-surface p-5 sm:p-7 lg:p-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Roast Spectrum (3 Stops) */}
            <div className="space-y-4 lg:col-span-6">
              <div className="flex items-center justify-between gap-2">
                <p
                  id={roastLabelId}
                  className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-muted"
                >
                  {copy.roastGroupLabel}
                </p>
                <span className="text-xs font-semibold text-brand">
                  {activeRoastInfo.tone}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby={roastLabelId}
                className="grid grid-cols-3 gap-1.5 rounded-2xl border border-surface-border bg-surface-muted/80 p-1.5"
              >
                {ROAST_STOPS.map((stop, index) => {
                  const isActive = selectedRoast === stop;

                  return (
                    <button
                      key={stop}
                      ref={(node) => {
                        roastRefs.current[index] = node;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setSelectedRoast(stop)}
                      onKeyDown={(event) => handleRoastKeyDown(event, index)}
                      className={cn(
                        "relative flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:text-sm",
                        isActive
                          ? "text-brand-foreground"
                          : "text-copy-muted hover:text-copy-primary",
                      )}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="home-roast-spectrum-pill"
                          aria-hidden="true"
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.22,
                            ease: ROASTERY_EASE,
                          }}
                          className="absolute inset-0 rounded-xl bg-brand"
                        />
                      ) : null}
                      <span className="relative z-10 whitespace-nowrap">
                        {copy.roastStops[stop].label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Calibrated Semantic Roast Gradient Bar */}
              <div className="pt-1" aria-hidden="true">
                <div
                  className="relative h-2 w-full rounded-full"
                  style={{
                    background:
                      "linear-gradient(to right, var(--color-accent-dim) 0%, var(--color-accent) 42%, var(--color-brand) 72%, var(--color-copy-primary) 100%)",
                  }}
                >
                  <motion.span
                    className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-copy-primary shadow-sm"
                    animate={{ left: ROAST_MARKER_PERCENT[selectedRoast] }}
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.24,
                      ease: ROASTERY_EASE,
                    }}
                  />
                </div>
              </div>

              <p className="text-sm leading-relaxed text-copy-muted">
                {activeRoastInfo.description}
              </p>
            </div>

            {/* Grind Preference Selector (4 Stops) */}
            <div className="space-y-4 lg:col-span-6 lg:border-l lg:border-surface-border lg:pl-10">
              <div className="flex items-center justify-between gap-2">
                <p
                  id={grindLabelId}
                  className="text-xs font-semibold uppercase tracking-[0.08em] text-copy-muted"
                >
                  {copy.grindGroupLabel}
                </p>
                <span className="text-xs font-medium text-brand">
                  {activeGrindInfo.brewHint}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby={grindLabelId}
                className="grid grid-cols-2 gap-2"
              >
                {GRIND_OPTIONS.map((grind, index) => {
                  const isActive = selectedGrind === grind;
                  const info = copy.grindStops[grind];

                  return (
                    <button
                      key={grind}
                      ref={(node) => {
                        grindRefs.current[index] = node;
                      }}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setSelectedGrind(grind)}
                      onKeyDown={(event) => handleGrindKeyDown(event, index)}
                      className={cn(
                        "relative flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                        isActive
                          ? "border-brand text-brand-foreground"
                          : "border-surface-border bg-base text-copy-primary hover:border-brand/45 hover:bg-surface-muted/70",
                      )}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="home-grind-spectrum-pill"
                          aria-hidden="true"
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.22,
                            ease: ROASTERY_EASE,
                          }}
                          className="absolute inset-0 rounded-[11px] bg-brand"
                        />
                      ) : null}

                      <span className="relative z-10 text-sm font-semibold">
                        {info.label}
                      </span>
                      <span
                        className={cn(
                          "relative z-10 mt-0.5 text-[11px] leading-snug",
                          isActive
                            ? "text-brand-foreground/85"
                            : "text-copy-muted",
                        )}
                      >
                        {info.brewHint}
                      </span>
                    </button>
                  );
                })}
              </div>

              <p className="flex items-start gap-2 rounded-xl bg-surface-muted/75 px-3.5 py-2.5 text-xs leading-relaxed text-copy-muted">
                <Info
                  className="mt-0.5 size-3.5 shrink-0 text-brand"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{copy.grindPriceNotice}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Live Match Announcement */}
        <div
          aria-live="polite"
          className="mt-8 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm text-copy-muted tabular-nums">
            {copy.resultsPrefix}{" "}
            <span className="font-semibold text-copy-primary">
              {matchedProducts.length}
            </span>{" "}
            {copy.resultsSuffix}{" "}
            <span className="font-medium text-brand">
              ({activeRoastInfo.label} · {activeGrindInfo.label})
            </span>
          </p>
        </div>

        {/* Live Matched Product Cards or Calm Empty State */}
        {matchedProducts.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-surface-border bg-surface px-6 py-12 text-center">
            <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
              <Coffee className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-copy-primary">
              {copy.emptyTitle}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-copy-muted">
              {copy.emptyDescription}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={resetSelection}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-surface-border bg-base px-5 py-2.5 text-sm font-semibold text-copy-primary transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>{copy.resetCta}</span>
              </button>
              <Link
                href={localePath(locale, "katalog")}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
              >
                <span>{copy.browseCatalogCta}</span>
                <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {matchedProducts.map((product) => {
              const notes = parseNotes(product.notes);
              const href = localePath(locale, `produk/${product.slug}`);

              return (
                <article
                  key={product.id}
                  className="flex h-full flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface transition-[border-color,box-shadow] duration-200 ease-out hover:border-brand/45 hover:shadow-[0_14px_30px_-18px_color-mix(in_srgb,var(--color-brand)_24%,transparent)]"
                >
                  <div className="flex items-center gap-4 border-b border-surface-border/75 p-4 sm:p-5">
                    <div className="relative size-24 shrink-0 overflow-hidden rounded-xl border border-surface-border/70 bg-surface p-1.5 sm:size-28">
                      {product.primaryImage ? (
                        <div className="relative h-full w-full">
                          <Image
                            src={product.primaryImage.url}
                            alt={product.primaryImage.altText || product.name}
                            fill
                            sizes="112px"
                            unoptimized={
                              !isNextOptimizedImageUrl(product.primaryImage.url)
                            }
                            className="object-contain object-center"
                          />
                        </div>
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-lg bg-surface-muted text-copy-muted">
                          <Coffee
                            className="size-6"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="inline-flex items-center rounded-full bg-accent-dim px-2.5 py-0.5 text-[11px] font-semibold text-brand">
                        {product.category} · {product.roastLevel}
                      </span>
                      <h3 className="mt-2 line-clamp-2 text-[1.0625rem] font-bold leading-snug tracking-[-0.015em] text-copy-primary">
                        {product.name}
                      </h3>
                      <p className="mt-1 truncate text-xs text-copy-muted">
                        {product.origin}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    {notes.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {notes.map((note) => (
                          <span
                            key={note}
                            className="rounded-full border border-surface-border/80 bg-surface-muted/75 px-2.5 py-0.5 text-[11px] font-medium text-copy-primary/85"
                          >
                            {note}
                          </span>
                        ))}
                      </div>
                    ) : null}

                    {product.availableSizes.length > 0 ? (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5">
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

                    <div className="mt-auto flex items-center justify-between gap-3 border-t border-surface-border/75 pt-4">
                      <div>
                        <span className="block text-[11px] font-medium text-copy-muted">
                          {copy.startingFrom}
                        </span>
                        <p className="text-[1.0625rem] font-bold text-copy-primary tabular-nums">
                          {product.startingPrice !== null
                            ? formatRupiah(product.startingPrice)
                            : "—"}
                        </p>
                      </div>

                      <Link
                        href={href}
                        className="group inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                      >
                        <span>{copy.viewProductCta}</span>
                        <ArrowRight
                          className="size-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
