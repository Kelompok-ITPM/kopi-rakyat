"use client";

import { useMemo, useState } from "react";
import { Coffee, RotateCcw } from "lucide-react";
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

export function CatalogGrid({ products, locale, copy }: CatalogGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryFilter>("ALL");
  const [selectedRoast, setSelectedRoast] = useState<string>("ALL");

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

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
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
  }, [products, selectedCategory, selectedRoast]);

  const hasActiveFilter = selectedCategory !== "ALL" || selectedRoast !== "ALL";
  const allRoastLabel = locale === "en" ? "All Roasts" : "Semua Sangrai";
  const categoryAriaLabel =
    locale === "en" ? "Filter by coffee category" : "Filter kategori kopi";
  const roastAriaLabel =
    locale === "en" ? "Filter by roast level" : "Filter tingkat sangrai";

  const resetFilters = () => {
    setSelectedCategory("ALL");
    setSelectedRoast("ALL");
  };

  const categoryOptions: Array<{ key: CategoryFilter; label: string }> = [
    { key: "ALL", label: copy.filterAll },
    ...COFFEE_CATEGORIES.map((category) => ({
      key: category as CategoryFilter,
      label: category,
    })),
  ];

  const roastOptions: Array<{ key: string; label: string }> = [
    { key: "ALL", label: allRoastLabel },
    ...roastLevels.map((roast) => ({ key: roast, label: roast })),
  ];

  return (
    <div className="space-y-8">
      {/* Filter Controls & Live Counter */}
      <div className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label={categoryAriaLabel}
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
                    "relative shrink-0 cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base",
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
                        duration: prefersReducedMotion ? 0.01 : 0.28,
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

          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <p className="text-sm text-copy-muted tabular-nums">
              {copy.showingProductsPrefix}{" "}
              <span className="font-semibold text-copy-primary">
                {filteredProducts.length}
              </span>{" "}
              {copy.showingProductsSuffix}
            </p>

            {hasActiveFilter ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-brand transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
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
        </div>

        {roastLevels.length > 1 ? (
          <div
            role="group"
            aria-label={roastAriaLabel}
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
                    "relative shrink-0 cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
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
        ) : null}
      </div>

      {/* Product Grid or Empty Filter State */}
      {filteredProducts.length === 0 ? (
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
          <h2 className="mt-4 text-lg font-semibold text-copy-primary">
            {copy.emptyFilterTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-copy-muted">
            {copy.emptyFilterDescription}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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
            {filteredProducts.map((product, index) => (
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
