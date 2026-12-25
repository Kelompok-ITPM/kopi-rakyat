"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Coffee, MessageSquareQuote, Star } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AnimatedStarRating,
  EditorialReveal,
  ROASTERY_EASE,
} from "@/components/storefront/motion-primitives";

export type ReviewSourceKey = "Shopee" | "WhatsApp" | "Google" | "Lainnya";
type FilterKey = "ALL" | ReviewSourceKey;

export interface SpotlightTestimonialItem {
  id: string;
  authorName: string;
  source: ReviewSourceKey;
  rating: number;
  content: string;
  formattedDate: string;
  product: {
    name: string;
    href: string;
  } | null;
}

export interface TestimonialsSpotlightCopy {
  totalReviewsLabel: string;
  ratingAriaPrefix: string;
  ratingAriaOutOf: string;
  filterAll: string;
  filterAriaLabel: string;
  sourceViaPrefix: string;
  sourceLabels: Record<ReviewSourceKey, string>;
  emptyFilterTitle: string;
  emptyFilterDescription: string;
  resetFilterCta: string;
  ctaHeading: string;
  ctaDescription: string;
  ctaButton: string;
}

interface TestimonialsSpotlightGridProps {
  items: SpotlightTestimonialItem[];
  count: number;
  averageRating: number;
  catalogHref: string;
  copy: TestimonialsSpotlightCopy;
}

const AVATAR_TONES = [
  "bg-brand text-brand-foreground border-brand",
  "bg-accent-dim text-brand border-accent/35",
  "bg-surface-muted text-copy-primary border-surface-border",
  "bg-copy-primary text-brand-foreground border-copy-primary",
] as const;

const PRIMARY_SOURCES: readonly ReviewSourceKey[] = [
  "Shopee",
  "WhatsApp",
  "Google",
] as const;

function getAuthorInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "KR";
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

function getAvatarToneClass(name: string, index: number): string {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i += 1) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return AVATAR_TONES[(hash + index) % AVATAR_TONES.length];
}

function getCardTiltDegrees(index: number): number {
  const col = index % 3;
  if (col === 1) return 2.1;
  if (col === 0) return -1.5;
  return 1.5;
}

const SPOTLIGHT_SHADOW =
  "0 24px 50px -18px color-mix(in srgb, var(--color-brand) 26%, transparent), 0 14px 28px -12px color-mix(in srgb, var(--color-accent) 26%, transparent), 0 2px 8px -2px color-mix(in srgb, var(--color-copy-primary) 8%, transparent)";

const RESTING_SHADOW =
  "0 6px 20px -14px color-mix(in srgb, var(--color-copy-primary) 13%, transparent)";

export function TestimonialsSpotlightGrid({
  items,
  count,
  averageRating,
  catalogHref,
  copy,
}: TestimonialsSpotlightGridProps) {
  const prefersReducedMotion = useReducedMotion();
  const [selectedSource, setSelectedSource] = useState<FilterKey>("ALL");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [canTilt, setCanTilt] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setCanTilt(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const sourceCounts = useMemo(() => {
    const counts: Record<ReviewSourceKey, number> = {
      Shopee: 0,
      WhatsApp: 0,
      Google: 0,
      Lainnya: 0,
    };
    for (const item of items) {
      counts[item.source] += 1;
    }
    return counts;
  }, [items]);

  const filterOptions = useMemo(() => {
    const options: Array<{ key: FilterKey; label: string; total: number }> = [
      { key: "ALL", label: copy.filterAll, total: items.length },
      ...PRIMARY_SOURCES.map((source) => ({
        key: source,
        label: copy.sourceLabels[source],
        total: sourceCounts[source],
      })),
    ];

    if (sourceCounts.Lainnya > 0) {
      options.push({
        key: "Lainnya",
        label: copy.sourceLabels.Lainnya,
        total: sourceCounts.Lainnya,
      });
    }

    return options;
  }, [copy.filterAll, copy.sourceLabels, items.length, sourceCounts]);

  const filteredItems = useMemo(() => {
    if (selectedSource === "ALL") {
      return items;
    }
    return items.filter((item) => item.source === selectedSource);
  }, [items, selectedSource]);

  const defaultSpotlightId = useMemo(() => {
    if (filteredItems.length === 0) return null;
    if (filteredItems.length >= 2) {
      return filteredItems[1].id;
    }
    return filteredItems[0].id;
  }, [filteredItems]);

  const activeSpotlightId = useMemo(() => {
    const candidate = hoveredId ?? focusedId;
    if (candidate && filteredItems.some((item) => item.id === candidate)) {
      return candidate;
    }
    return defaultSpotlightId;
  }, [defaultSpotlightId, filteredItems, focusedId, hoveredId]);

  const handleSelectFilter = (next: FilterKey) => {
    setSelectedSource(next);
    setHoveredId(null);
    setFocusedId(null);
  };

  return (
    <div className="space-y-12">
      {/* Centered Summary Pill + Interactive Source Filter Bar */}
      <EditorialReveal
        delay={0.05}
        className="flex flex-col items-center gap-5"
      >
        <div className="inline-flex flex-wrap items-center justify-center gap-x-4 gap-y-2 rounded-full border border-surface-border bg-surface px-5 py-2.5 text-sm shadow-[0_6px_18px_-14px_color-mix(in_srgb,var(--color-copy-primary)_22%,transparent)]">
          <div className="inline-flex items-center gap-1.5 font-bold text-copy-primary tabular-nums">
            <Star
              className="size-4 fill-accent text-accent"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{averageRating.toFixed(1)}</span>
            <span className="font-normal text-copy-muted">/ 5</span>
          </div>

          <span aria-hidden="true" className="h-4 w-px bg-surface-border" />

          <p className="text-copy-muted tabular-nums">
            <span className="font-semibold text-copy-primary">{count}</span>{" "}
            {copy.totalReviewsLabel}
          </p>
        </div>

        <div
          role="group"
          aria-label={copy.filterAriaLabel}
          className="inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-3xl border border-surface-border bg-surface p-1.5 shadow-[0_6px_18px_-14px_color-mix(in_srgb,var(--color-copy-primary)_16%,transparent)] sm:rounded-full"
        >
          {filterOptions.map((option) => {
            const isActive = selectedSource === option.key;
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectFilter(option.key)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:text-sm ${
                  isActive
                    ? "text-brand-foreground"
                    : "text-copy-muted hover:text-copy-primary"
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="reviews-source-filter-pill"
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.28,
                      ease: ROASTERY_EASE,
                    }}
                    className="absolute inset-0 rounded-full bg-brand"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative z-10">{option.label}</span>
                <span
                  className={`relative z-10 tabular-nums text-[0.75rem] ${
                    isActive
                      ? "text-brand-foreground/80"
                      : "text-copy-muted/75"
                  }`}
                >
                  {option.total}
                </span>
              </button>
            );
          })}
        </div>
      </EditorialReveal>

      {/* Spotlight Card Grid (or Empty-Filter State) */}
      {filteredItems.length === 0 ? (
        <motion.div
          key="empty-filter"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: ROASTERY_EASE }}
          className="mx-auto max-w-lg rounded-3xl border border-surface-border bg-surface px-6 py-14 text-center"
        >
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
            <MessageSquareQuote
              className="size-6"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-copy-primary">
            {copy.emptyFilterTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-copy-muted">
            {copy.emptyFilterDescription}
          </p>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => handleSelectFilter("ALL")}
              className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
            >
              {copy.resetFilterCta}
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.div
          layout={!prefersReducedMotion}
          onMouseLeave={() => setHoveredId(null)}
          className="grid grid-cols-1 gap-7 py-3 md:grid-cols-2 lg:grid-cols-3 lg:gap-8"
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item, cardIndex) => {
              const isSpotlight = activeSpotlightId === item.id;
              const shouldFloatTilt =
                isSpotlight && canTilt && !prefersReducedMotion;
              const initials = getAuthorInitials(item.authorName);
              const avatarTone = getAvatarToneClass(item.authorName, cardIndex);
              const tiltDeg = getCardTiltDegrees(cardIndex);
              const localizedSource = copy.sourceLabels[item.source];

              return (
                <motion.div
                  key={item.id}
                  layout={!prefersReducedMotion}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 1 }
                      : { opacity: 0, y: 16 }
                  }
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: {
                      duration: prefersReducedMotion ? 0.01 : 0.42,
                      delay: prefersReducedMotion
                        ? 0
                        : Math.min(cardIndex * 0.06, 0.3),
                      ease: ROASTERY_EASE,
                    },
                  }}
                  exit={{
                    opacity: 0,
                    scale: prefersReducedMotion ? 1 : 0.96,
                    transition: {
                      duration: prefersReducedMotion ? 0.01 : 0.18,
                      delay: 0,
                      ease: ROASTERY_EASE,
                    },
                  }}
                  transition={{
                    layout: {
                      duration: prefersReducedMotion ? 0.01 : 0.32,
                      ease: ROASTERY_EASE,
                    },
                  }}
                  className="relative"
                  style={{ zIndex: isSpotlight ? 10 : 1 }}
                >
                  {/* Subtle dashed resting slot revealed beneath the lifted spotlight card */}
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-3xl border border-dashed border-surface-border transition-opacity duration-300 ease-out ${
                      shouldFloatTilt ? "opacity-90" : "opacity-0"
                    }`}
                  />

                  <motion.article
                    onMouseEnter={() => setHoveredId(item.id)}
                    onFocusCapture={() => setFocusedId(item.id)}
                    onBlurCapture={(event) => {
                      if (
                        !event.currentTarget.contains(
                          event.relatedTarget as Node | null,
                        )
                      ) {
                        setFocusedId((current) =>
                          current === item.id ? null : current,
                        );
                      }
                    }}
                    animate={{
                      y: shouldFloatTilt ? -8 : isSpotlight && !prefersReducedMotion ? -3 : 0,
                      scale: shouldFloatTilt ? 1.025 : 1,
                      rotate: shouldFloatTilt ? tiltDeg : 0,
                    }}
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.38,
                      ease: ROASTERY_EASE,
                    }}
                    style={{
                      boxShadow: isSpotlight ? SPOTLIGHT_SHADOW : RESTING_SHADOW,
                    }}
                    className={`relative flex h-full flex-col justify-between gap-6 rounded-3xl border bg-surface p-6 transition-[border-color,box-shadow] duration-300 ease-out sm:p-7 ${
                      isSpotlight
                        ? "border-accent/45"
                        : "border-surface-border/85"
                    }`}
                  >
                    <div className="space-y-5">
                      {/* Top Row: Monogram Avatar + Name/Source (Left) & Stars (Right) */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            aria-hidden="true"
                            className={`flex size-11 shrink-0 items-center justify-center rounded-full border text-xs font-bold tracking-[0.04em] ${avatarTone}`}
                          >
                            {initials}
                          </div>

                          <div className="min-w-0">
                            <h2 className="truncate text-[0.9375rem] font-bold tracking-[-0.01em] text-copy-primary">
                              {item.authorName}
                            </h2>
                            <p className="truncate text-xs font-medium text-copy-muted">
                              {copy.sourceViaPrefix} {localizedSource}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 pt-0.5">
                          <AnimatedStarRating
                            rating={item.rating}
                            cardIndex={cardIndex}
                            ariaLabel={`${copy.ratingAriaPrefix} ${item.rating} ${copy.ratingAriaOutOf}`}
                          />
                        </div>
                      </div>

                      {/* Review Quote Body */}
                      <p className="text-sm leading-[1.7] text-copy-primary sm:text-[0.9375rem]">
                        {item.content}
                      </p>
                    </div>

                    {/* Footer Row: Date Clock Pill (Left) & Dark Brand Product Pill (Right) */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1.5 text-xs font-medium text-copy-muted tabular-nums">
                        <Clock
                          className="size-3.5 shrink-0 text-copy-muted/80"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{item.formattedDate}</span>
                      </span>

                      {item.product ? (
                        <Link
                          href={item.product.href}
                          className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full bg-brand px-3.5 py-1.5 text-xs font-semibold text-brand-foreground shadow-[0_6px_14px_-8px_color-mix(in_srgb,var(--color-brand)_65%,transparent)] transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                        >
                          <Coffee
                            className="size-3.5 shrink-0 text-accent-dim"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.product.name}</span>
                        </Link>
                      ) : null}
                    </div>
                  </motion.article>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Closing CTA Strip */}
      <EditorialReveal delay={0.08}>
        <div className="rounded-3xl border border-surface-border bg-surface-muted/75 p-7 sm:p-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl space-y-1.5">
              <h2 className="font-display text-xl font-semibold tracking-[-0.015em] text-copy-primary sm:text-2xl">
                {copy.ctaHeading}
              </h2>
              <p className="text-sm leading-relaxed text-copy-muted">
                {copy.ctaDescription}
              </p>
            </div>

            <div className="shrink-0">
              <Link
                href={catalogHref}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
              >
                <span>{copy.ctaButton}</span>
                <ArrowRight
                  className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </EditorialReveal>
    </div>
  );
}
