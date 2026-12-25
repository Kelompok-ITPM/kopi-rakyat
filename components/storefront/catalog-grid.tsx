"use client";

import { useId, useMemo, useState } from "react";
import { ChevronDown, Coffee, RotateCcw } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ROASTERY_EASE } from "@/components/storefront/motion-primitives";
import { ProductCard } from "@/components/storefront/product-card";
import { COFFEE_CATEGORIES, type CoffeeCategory } from "@/lib/constants";
import type { Dictionary, Locale } from "@/lib/i18n";
import type { PublicProductCard } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface CatalogGridProps {
  products: PublicProductCard[];
  locale: Locale;
  copy: Dictionary["catalog"];
}

type CategoryFilter = "ALL" | CoffeeCategory;
type CatalogSort = "default" | "price-asc" | "price-desc";

export function CatalogGrid({ products, locale, copy }: CatalogGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const sortSelectId = useId();
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("ALL");
  const [selectedRoast, setSelectedRoast] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<CatalogSort>("default");

  const roastLevels = useMemo(() => {
    const unique = new Set<string>();
    for (const product of products) {
      const normalized = product.roastLevel.trim();
      if (normalized) {
        unique.add(normalized);
      }
    }
    return Array.from(unique);
  }, [products]);

  const displayedProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      if (selectedCategory !== "ALL" && product.category !== selectedCategory) {
        return false;
      }
      if (
        selectedRoast !== "ALL" &&
        product.roastLevel.trim() !== selectedRoast
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...filtered].sort(
        (a, b) =>
          (a.startingPrice ?? Number.POSITIVE_INFINITY) -
          (b.startingPrice ?? Number.POSITIVE_INFINITY),
      );
    }

    if (sortBy === "price-desc") {
      return [...filtered].sort(
        (a, b) => (b.startingPrice ?? -1) - (a.startingPrice ?? -1),
      );
    }

    return filtered;
  }, [products, selectedCategory, selectedRoast, sortBy]);

  const hasActiveFilter =
    selectedCategory !== "ALL" ||
    selectedRoast !== "ALL" ||
    sortBy !== "default";

  const resetFilters = () => {
    setSelectedCategory("ALL");
    setSelectedRoast("ALL");
    setSortBy("default");
  };

  const categoryOptions: Array<{ key: CategoryFilter; label: string }> = [
    { key: "ALL", label: copy.filterAll },
    ...COFFEE_CATEGORIES.map((category) => ({
      key: category as CategoryFilter,
      label: category,
    })),
  ];

  const roastOptions: Array<{ key: string; label: string }> = [
    { key: "ALL", label: copy.allRoastsLabel },
    ...roastLevels.map((roast) => ({ key: roast, label: roast })),
  ];

  return (
    <div className="space-y-8">
      {/* Filter Controls, Live Counter & Lightweight Client Sort */}
      <div className="space-y-3.5">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label={copy.categoryFilterAriaLabel}
            className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
          >
            {categoryOptions.map((option) => {
              const active = selectedCategory === option.key;

              return (
                <button
                  key={option.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(option.key)}
                  className={cn(
                    "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:min-h-9 sm:py-1.5",
                    active
                      ? "font-semibold text-brand-foreground"
                      : "bg-surface-muted text-copy-primary hover:bg-surface-border/70",
                  )}
                >
                  {active ? (
                    <motion.span
                      layoutId="catalog-category-filter-pill"
                      aria-hidden="true"
                      transition={{
                        duration: prefersReducedMotion ? 0.01 : 0.26,
                        ease: ROASTERY_EASE,
                      }}
                      className="absolute inset-0 rounded-full bg-brand"
                    />
                  ) : null}
                  <span className="relative z-10">{option.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
            <p
              aria-live="polite"
              className="text-sm text-copy-muted tabular-nums"
            >
              {copy.showingProductsPrefix}{" "}
              <span className="font-semibold text-copy-primary">
                {displayedProducts.length}
              </span>{" "}
              {copy.showingProductsSuffix}
            </p>

            <div className="flex items-center gap-2">
              <label
                htmlFor={sortSelectId}
                className="text-xs font-semibold text-copy-muted"
              >
                {copy.sortLabel}
              </label>
              <div className="relative">
                <select
                  id={sortSelectId}
                  value={sortBy}
                  aria-label={copy.sortAriaLabel}
                  onChange={(event) =>
                    setSortBy(event.target.value as CatalogSort)
                  }
                  className="min-h-11 cursor-pointer appearance-none rounded-xl border border-surface-border bg-surface py-2 pr-9 pl-3.5 text-xs font-semibold text-copy-primary transition-colors hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:min-h-9 sm:py-1.5"
                >
                  <option value="default">{copy.sortOptions.default}</option>
                  <option value="price-asc">
                    {copy.sortOptions.priceAsc}
                  </option>
                  <option value="price-desc">
                    {copy.sortOptions.priceDesc}
                  </option>
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-copy-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>

        {roastLevels.length > 1 || hasActiveFilter ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {roastLevels.length > 1 ? (
              <div
                role="group"
                aria-label={copy.roastFilterAriaLabel}
                className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0"
              >
                {roastOptions.map((option) => {
                  const active = selectedRoast === option.key;

                  return (
                    <button
                      key={option.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRoast(option.key)}
                      className={cn(
                        "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full border px-3.5 py-2 text-xs font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-8 sm:py-1.5",
                        active
                          ? "border-brand/70 font-semibold text-brand"
                          : "border-surface-border bg-surface text-copy-muted hover:border-brand/40 hover:text-copy-primary",
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId="catalog-roast-filter-pill"
                          aria-hidden="true"
                          transition={{
                            duration: prefersReducedMotion ? 0.01 : 0.26,
                            ease: ROASTERY_EASE,
                          }}
                          className="absolute inset-0 rounded-full bg-accent-dim"
                        />
                      ) : null}
                      <span className="relative z-10">{option.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:min-h-8 sm:self-auto"
              >
                <RotateCcw
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{copy.resetFilterCta}</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Product Grid or Empty Filter State */}
      {displayedProducts.length === 0 ? (
        <motion.div
          key="catalog-empty-filter"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: ROASTERY_EASE }}
          className="rounded-2xl border border-surface-border bg-surface px-6 py-14 text-center"
        >
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
            <Coffee className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-copy-primary">
            {copy.emptyFilterTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-copy-muted">
            {copy.emptyFilterDescription}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              <RotateCcw
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{copy.resetFilterCta}</span>
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {displayedProducts.map((product, index) => (
              <motion.div
                key={product.id}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion ? { opacity: 1 } : { opacity: 0, y: 14 }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                  transition: {
                    duration: prefersReducedMotion ? 0.01 : 0.42,
                    delay: prefersReducedMotion
                      ? 0
                      : Math.min(index * 0.06, 0.24),
                    ease: ROASTERY_EASE,
                  },
                }}
                exit={{
                  opacity: 0,
                  scale: prefersReducedMotion ? 1 : 0.97,
                  transition: {
                    duration: prefersReducedMotion ? 0.01 : 0.18,
                    delay: 0,
                    ease: ROASTERY_EASE,
                  },
                }}
                transition={{
                  layout: {
                    duration: prefersReducedMotion ? 0.01 : 0.3,
                    ease: ROASTERY_EASE,
                  },
                }}
                className="h-full"
              >
                <ProductCard
                  product={product}
                  locale={locale}
                  startingFromLabel={copy.startingFrom}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
