"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  scrollHomeTo,
  useDesktopCinematicMode,
} from "@/components/storefront/home-scroll-store";
import {
  ROASTERY_EASE,
  ROASTERY_SCROLL_SPRING,
} from "@/components/storefront/motion-primitives";
import { formatRupiah } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface HomeVariantItem {
  slug: string;
  number: string;
  tabLabel: string;
  name: string;
  roastLevel: string;
  notes: string;
  startingPrice: number | null;
  availableSizes: string[];
  ctaHref: string;
  ctaLabel: string;
  desktopSrc: string;
  mobileSrc: string;
  alt: string;
}

interface HomeChapter02VariantsProps {
  variants: HomeVariantItem[];
  catalogHref: string;
  copy: Dictionary["landing"]["variantsStage"];
}

function pickBoundedPreloadUrl(
  srcSet: string | undefined,
  fallbackSrc: string | undefined,
  maxWidth = 1080,
): string | null {
  if (srcSet) {
    const candidates = srcSet
      .split(",")
      .map((entry) => {
        const parts = entry.trim().split(/\s+/);
        const url = parts[0];
        const descriptor = parts[1] ?? "";
        const width = descriptor.endsWith("w")
          ? Number.parseInt(descriptor.slice(0, -1), 10)
          : Number.NaN;
        return { url, width };
      })
      .filter((item) => Boolean(item.url) && Number.isFinite(item.width))
      .sort((a, b) => a.width - b.width);

    const ideal =
      candidates.find((c) => c.width >= 828 && c.width <= maxWidth) ??
      [...candidates].reverse().find((c) => c.width <= maxWidth) ??
      candidates[0];

    if (ideal?.url) {
      return ideal.url;
    }
  }

  return fallbackSrc ?? null;
}

/**
 * Landscape studio stage frame used on both desktop (16:10) and mobile/reduced-motion (4:3 / 16:10).
 * Always uses the landscape desktop studio asset anchored to the bottom tabletop so 100% of the coffee
 * bag and props stay completely uncropped across 390px–1440px+.
 */
function VariantStudioPicture({
  variant,
  sizes,
}: {
  variant: HomeVariantItem;
  sizes: string;
}) {
  return (
    <Image
      src={variant.desktopSrc}
      alt={variant.alt}
      fill
      sizes={sizes}
      quality={85}
      draggable={false}
      className="select-none object-cover object-bottom"
    />
  );
}

function DesktopPinnedVariantsStage({
  variants,
  catalogHref,
  copy,
}: HomeChapter02VariantsProps) {
  const trackRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, ROASTERY_SCROLL_SPRING);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (variants.length === 0) return;
    const clamped = Math.max(0, Math.min(0.9999, latest));
    const nextIdx = Math.floor(clamped * variants.length);
    setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
  });

  // Quietly warm the next variant's desktop studio image at bounded ~828–1080w resolution (avoid 4K w=3840)
  useEffect(() => {
    if (variants.length <= 1 || typeof window === "undefined") return;
    const nextVariant = variants[(activeIndex + 1) % variants.length];
    if (!nextVariant) return;

    const { props } = getImageProps({
      alt: nextVariant.alt,
      width: 960,
      height: 540,
      sizes: "(min-width: 1280px) 680px, 55vw",
      quality: 85,
      src: nextVariant.desktopSrc,
    });

    const nextUrl = pickBoundedPreloadUrl(props.srcSet, props.src, 1080);

    if (nextUrl) {
      const preloader = new window.Image();
      preloader.src = nextUrl;
    }
  }, [activeIndex, variants]);

  const jumpToVariant = useCallback(
    (index: number, focusTab = false) => {
      const track = trackRef.current;
      if (!track || variants.length === 0) return;

      const bounded = ((index % variants.length) + variants.length) % variants.length;
      const rect = track.getBoundingClientRect();
      const trackTop = rect.top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const targetProgress =
        bounded === 0
          ? 0.02
          : bounded === variants.length - 1
            ? 0.96
            : (bounded + 0.5) / variants.length;

      setActiveIndex(bounded);
      scrollHomeTo(trackTop + targetProgress * scrollable);

      if (focusTab) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [variants.length],
  );

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      jumpToVariant(index + 1, true);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      jumpToVariant(index - 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      jumpToVariant(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      jumpToVariant(variants.length - 1, true);
    }
  };

  const activeVariant = variants[activeIndex] ?? variants[0];
  if (!activeVariant) {
    return null;
  }

  return (
    <section
      id="chapter-02"
      ref={trackRef}
      aria-labelledby="chapter-02-heading"
      className="relative h-[400vh] bg-studio text-studio-foreground"
    >
      <div className="sticky top-0 flex h-[100svh] w-full flex-col justify-between overflow-hidden px-6 pt-24 pb-8 lg:px-10 xl:px-12">
        {/* Top Stage Header + Persistent Escape Hatch */}
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b border-studio-border pb-4 xl:pr-12">
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim tabular-nums">
              {copy.eyebrow}
            </span>
            <h2 id="chapter-02-heading" className="sr-only">
              {copy.heading}
            </h2>
            <span
              aria-hidden="true"
              className="hidden h-3.5 w-px bg-studio-border-strong/60 sm:block"
            />
            <span className="hidden font-mono text-xs text-studio-muted tabular-nums sm:inline">
              {activeVariant.number} / {String(variants.length).padStart(2, "0")}
            </span>
          </div>

          <Link
            href={catalogHref}
            className="group inline-flex min-h-10 items-center gap-1.5 rounded-full border border-studio-border-strong bg-studio-elevated/85 px-4 py-2 text-xs font-semibold text-studio-foreground transition-colors duration-150 hover:bg-studio-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
          >
            <span>{copy.skipToCatalog}</span>
            <ArrowRight
              className="size-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>

        {/* Center Split Stage: Left Variant Jump Tabs + Details | Right Studio Frame */}
        <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-12 items-center gap-8 py-5 xl:gap-10 xl:pr-12">
          {/* Left Column: 5-Variant Jump Tabs + Active Specs */}
          <div className="col-span-5 flex flex-col justify-center gap-6">
            <div
              role="tablist"
              aria-label={copy.tablistAriaLabel}
              className="flex flex-col gap-1.5"
            >
              {variants.map((variant, index) => {
                const isActive = index === activeIndex;

                return (
                  <button
                    key={variant.slug}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => jumpToVariant(index)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    className={cn(
                      "group relative flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                      isActive
                        ? "border-studio-border-strong bg-studio-elevated text-studio-foreground"
                        : "border-transparent bg-transparent text-studio-muted hover:border-studio-border hover:bg-studio-elevated/55 hover:text-studio-foreground",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <span
                        className={cn(
                          "font-mono text-xs font-semibold tabular-nums transition-colors",
                          isActive ? "text-accent-dim" : "text-studio-muted/80",
                        )}
                      >
                        {variant.number}
                      </span>
                      <span className="text-sm font-semibold">
                        {variant.tabLabel}
                      </span>
                    </span>

                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-1.5 w-1.5 rounded-full transition-colors",
                        isActive ? "bg-accent" : "bg-studio-border-strong/50",
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* Active Variant Editorial Specs */}
            <div aria-live="polite" className="min-h-[210px] border-t border-studio-border pt-5">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeVariant.slug}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: ROASTERY_EASE }}
                  className="space-y-3"
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-dim">
                    {activeVariant.roastLevel}
                  </p>

                  <h3 className="font-display text-display-chapter font-semibold leading-[1.08] tracking-[-0.022em] text-studio-foreground">
                    {activeVariant.name}
                  </h3>

                  <p className="text-sm leading-relaxed text-studio-muted">
                    {activeVariant.notes}
                  </p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                    {activeVariant.startingPrice !== null ? (
                      <p className="text-[1rem] font-bold text-studio-foreground tabular-nums">
                        <span className="mr-1.5 text-xs font-medium text-studio-muted">
                          {copy.startingFrom}
                        </span>
                        {formatRupiah(activeVariant.startingPrice)}
                      </p>
                    ) : null}

                    {activeVariant.availableSizes.length > 0 ? (
                      <div className="flex items-center gap-1.5">
                        {activeVariant.availableSizes.map((size) => (
                          <span
                            key={size}
                            className="rounded-md border border-studio-border-strong/70 bg-studio-elevated px-2 py-0.5 font-mono text-[11px] font-medium text-studio-muted tabular-nums"
                          >
                            {size}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className="pt-2">
                    <Link
                      href={activeVariant.ctaHref}
                      className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-base px-6 py-2.5 text-sm font-semibold text-copy-primary transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
                    >
                      <span>{activeVariant.ctaLabel}</span>
                      <ArrowRight
                        className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Right Column: Art-Directed Studio Photo Stage */}
          <div className="col-span-7">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-studio-border bg-studio-elevated">
              <AnimatePresence mode="sync" initial={false}>
                <motion.div
                  key={activeVariant.slug}
                  className="absolute inset-0 will-change-transform"
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.01 }}
                  transition={{
                    opacity: { duration: 0.45, ease: ROASTERY_EASE },
                    scale: { duration: 0.65, ease: ROASTERY_EASE },
                  }}
                >
                  <VariantStudioPicture
                    variant={activeVariant}
                    sizes="(min-width: 1280px) 680px, 55vw"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Subtle Bottom Runway Progress Track */}
        <div className="mx-auto w-full max-w-6xl xl:pr-12">
          <div
            aria-hidden="true"
            className="h-[2px] w-full overflow-hidden rounded-full bg-studio-border"
          >
            <motion.div
              className="h-full w-full origin-left bg-accent"
              style={{ scaleX: smoothProgress }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function MobileAndReducedVariantsStage({
  variants,
  catalogHref,
  copy,
}: HomeChapter02VariantsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isProgrammaticScrollRef = useRef(false);

  const safeIndex = variants.length > 0 ? activeIndex % variants.length : 0;

  const scrollToSlide = useCallback(
    (index: number, focusTab = false) => {
      if (variants.length === 0) return;
      const bounded = ((index % variants.length) + variants.length) % variants.length;
      setActiveIndex(bounded);

      const container = trackRef.current;
      if (container) {
        isProgrammaticScrollRef.current = true;
        container.scrollTo({
          left: bounded * container.clientWidth,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
        window.setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 360);
      }

      const targetTab = tabRefs.current[bounded];
      if (targetTab) {
        if (focusTab) {
          targetTab.focus();
        }
        targetTab.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          inline: "nearest",
          block: "nearest",
        });
      }
    },
    [variants.length, prefersReducedMotion],
  );

  const handleTrackScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    const container = trackRef.current;
    if (!container || container.clientWidth <= 0) return;
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth);
    const bounded = Math.max(0, Math.min(variants.length - 1, nextIdx));
    setActiveIndex((prev) => (prev === bounded ? prev : bounded));
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollToSlide(index + 1, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollToSlide(index - 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      scrollToSlide(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      scrollToSlide(variants.length - 1, true);
    }
  };

  if (variants.length === 0) {
    return null;
  }

  return (
    <section
      id="chapter-02"
      aria-labelledby="chapter-02-heading"
      className="scroll-mt-16 border-t border-studio-border bg-studio pt-20 pb-14 text-studio-foreground sm:pt-24 sm:pb-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Header + Persistent Escape Hatch */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim tabular-nums">
              {copy.eyebrow}
            </p>
            <h2
              id="chapter-02-heading"
              className="mt-2 font-display text-display-chapter font-semibold leading-[1.1] tracking-[-0.022em] text-studio-foreground"
            >
              {copy.heading}
            </h2>
          </div>

          <Link
            href={catalogHref}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-studio-border-strong bg-studio-elevated px-4 py-2 text-xs font-semibold text-studio-foreground transition-colors duration-150 hover:bg-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
          >
            <span>{copy.skipToCatalog}</span>
            <ArrowRight className="size-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>

        {/* 5-Variant Pill Tabs */}
        <div
          role="tablist"
          aria-label={copy.tablistAriaLabel}
          className="no-scrollbar -mx-4 mt-6 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {variants.map((variant, index) => {
            const isActive = index === safeIndex;

            return (
              <button
                key={variant.slug}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => scrollToSlide(index)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                  isActive
                    ? "border-base bg-base text-copy-primary"
                    : "border-studio-border-strong bg-studio-elevated text-studio-muted hover:text-studio-foreground",
                )}
              >
                <span className="font-mono tabular-nums opacity-75">
                  {variant.number}
                </span>
                <span className="whitespace-nowrap">{variant.tabLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Horizontal Snap-Swipe Carousel (Zero Pinning, Zero backdrop-filter) */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="no-scrollbar mt-5 flex snap-x snap-mandatory overflow-x-auto rounded-3xl border border-studio-border bg-studio-elevated"
        >
          {variants.map((variant) => (
            <article
              key={variant.slug}
              className="grid w-full shrink-0 snap-center grid-cols-1 lg:grid-cols-12"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-studio sm:aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
                <VariantStudioPicture
                  variant={variant}
                  sizes="(min-width: 1024px) 58vw, 96vw"
                />
              </div>

              <div className="flex flex-col justify-center gap-3 p-5 sm:p-7 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-accent-dim">
                  {variant.roastLevel}
                </p>

                <h3 className="font-display text-2xl font-semibold leading-[1.12] tracking-[-0.02em] text-studio-foreground sm:text-3xl">
                  {variant.name}
                </h3>

                <p className="text-sm leading-relaxed text-studio-muted">
                  {variant.notes}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                  {variant.startingPrice !== null ? (
                    <p className="text-[1rem] font-bold text-studio-foreground tabular-nums">
                      <span className="mr-1.5 text-xs font-medium text-studio-muted">
                        {copy.startingFrom}
                      </span>
                      {formatRupiah(variant.startingPrice)}
                    </p>
                  ) : null}

                  {variant.availableSizes.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {variant.availableSizes.map((size) => (
                        <span
                          key={size}
                          className="rounded-md border border-studio-border-strong/70 bg-studio px-2 py-0.5 font-mono text-[11px] font-medium text-studio-muted tabular-nums"
                        >
                          {size}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="pt-2">
                  <Link
                    href={variant.ctaHref}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-base px-6 py-2.5 text-sm font-semibold text-copy-primary transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:w-auto"
                  >
                    <span>{variant.ctaLabel}</span>
                    <ArrowRight
                      className="size-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Prev / Indicator / Next Controls (>= 44x44px touch targets) */}
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="font-mono text-xs font-semibold text-studio-muted tabular-nums">
            {variants[safeIndex]?.number} / {String(variants.length).padStart(2, "0")}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSlide(safeIndex - 1)}
              aria-label={copy.prevAriaLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
            >
              <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => scrollToSlide(safeIndex + 1)}
              aria-label={copy.nextAriaLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
            >
              <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomeChapter02Variants(props: HomeChapter02VariantsProps) {
  const isDesktopCinematic = useDesktopCinematicMode();

  if (isDesktopCinematic) {
    return <DesktopPinnedVariantsStage {...props} />;
  }

  return <MobileAndReducedVariantsStage {...props} />;
}
