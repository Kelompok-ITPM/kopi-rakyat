"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  Maximize2,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ROASTERY_EASE } from "@/components/storefront/motion-primitives";
import { isNextOptimizedImageUrl } from "@/components/storefront/product-card";
import type { Dictionary } from "@/lib/i18n";
import type { PublicProductImage } from "@/lib/queries/products";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: PublicProductImage[];
  productName: string;
  copy: Dictionary["productDetail"]["gallery"];
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ProductGallery({
  images,
  productName,
  copy,
}: ProductGalleryProps) {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const lightboxThumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const stageTriggerRef = useRef<HTMLButtonElement | null>(null);
  const zoomButtonRef = useRef<HTMLButtonElement | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const hasInteractedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const didSwipeRef = useRef(false);

  const count = images.length;
  const safeIndex = count > 0 ? Math.min(activeIndex, count - 1) : 0;
  const activeImage = images[safeIndex] ?? null;

  const selectIndex = useCallback(
    (nextIndex: number) => {
      if (count === 0) {
        return;
      }
      hasInteractedRef.current = true;
      setActiveIndex(((nextIndex % count) + count) % count);
    },
    [count],
  );

  const goPrev = useCallback(() => {
    if (count <= 1) {
      return;
    }
    hasInteractedRef.current = true;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  const goNext = useCallback(() => {
    if (count <= 1) {
      return;
    }
    hasInteractedRef.current = true;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const openLightbox = useCallback(
    (triggerEl: HTMLElement | null) => {
      if (!activeImage) {
        return;
      }
      lastTriggerRef.current = triggerEl;
      setIsLightboxOpen(true);
    },
    [activeImage],
  );

  const closeLightbox = useCallback(() => {
    setIsLightboxOpen(false);
    const triggerToRestore = lastTriggerRef.current;
    if (triggerToRestore && triggerToRestore.isConnected) {
      requestAnimationFrame(() => {
        triggerToRestore.focus();
      });
    }
  }, []);

  // Auto-scroll active thumbnail into view after user interaction
  useEffect(() => {
    if (!hasInteractedRef.current) {
      return;
    }
    thumbRefs.current[safeIndex]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [safeIndex]);

  // Keep active lightbox mini-thumbnail visible
  useEffect(() => {
    if (!isLightboxOpen) {
      return;
    }
    lightboxThumbRefs.current[safeIndex]?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  }, [isLightboxOpen, safeIndex]);

  // Body scroll lock, initial close-button focus, Esc / Arrow keys & strict focus trap
  useEffect(() => {
    if (!isLightboxOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusRaf = requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeLightbox();
        return;
      }

      if (event.key === "ArrowRight") {
        if (count > 1) {
          event.preventDefault();
          goNext();
        }
        return;
      }

      if (event.key === "ArrowLeft") {
        if (count > 1) {
          event.preventDefault();
          goPrev();
        }
        return;
      }

      if (event.key === "Tab" && lightboxRef.current) {
        const focusables = Array.from(
          lightboxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const activeEl = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (
            !activeEl ||
            activeEl === first ||
            !lightboxRef.current.contains(activeEl)
          ) {
            event.preventDefault();
            last.focus();
          }
        } else if (
          !activeEl ||
          activeEl === last ||
          !lightboxRef.current.contains(activeEl)
        ) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      cancelAnimationFrame(focusRaf);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLightboxOpen, closeLightbox, count, goNext, goPrev]);

  const handleThumbKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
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
      selectIndex(nextIndex);
      thumbRefs.current[nextIndex]?.focus();
    }
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLElement>) => {
    if (count <= 1 || event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
    didSwipeRef.current = false;
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || count <= 1 || event.changedTouches.length === 0) {
      return;
    }

    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;

    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      didSwipeRef.current = true;
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleStageClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    openLightbox(stageTriggerRef.current);
  };

  const lightboxNode =
    isLightboxOpen && activeImage && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={lightboxRef}
            role="dialog"
            aria-modal="true"
            aria-label={copy.lightboxAriaLabel}
            className="fixed inset-0 z-50 flex flex-col bg-studio text-studio-foreground"
          >
            {/* Top Studio Bar */}
            <div className="flex items-center justify-between gap-4 border-b border-studio-border px-4 py-3 sm:px-6">
              <div className="flex min-w-0 items-center gap-2.5">
                <p className="truncate font-display text-[1rem] font-semibold text-studio-foreground sm:text-lg">
                  {productName}
                </p>
                <span aria-hidden="true" className="text-studio-muted/60">
                  ·
                </span>
                <p
                  aria-live="polite"
                  className="shrink-0 font-mono text-xs font-semibold text-studio-muted tabular-nums"
                >
                  {safeIndex + 1} / {count}
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={closeLightbox}
                aria-label={copy.closeLightboxAriaLabel}
                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio-foreground hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
              >
                <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            {/* Center Stage (Click backdrop closes modal) */}
            <div
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  closeLightbox();
                }
              }}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              className="flex flex-1 items-center justify-center gap-4 overflow-hidden px-4 py-4 touch-pan-y sm:gap-6 sm:px-8"
            >
              {count > 1 ? (
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={copy.prevAriaLabel}
                  className="hidden size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio-foreground hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:inline-flex"
                >
                  <ChevronLeft
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              ) : null}

              {/* Pure White Museum-Mat Frame inside Dark Espresso Studio */}
              <div className="relative aspect-square max-h-[68vh] w-full max-w-[min(90vw,68vh)] overflow-hidden rounded-2xl bg-surface p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] sm:rounded-3xl sm:p-6">
                <div className="relative h-full w-full">
                  <Image
                    key={activeImage.id}
                    src={activeImage.url}
                    alt={activeImage.altText || productName}
                    fill
                    sizes="90vw"
                    unoptimized={!isNextOptimizedImageUrl(activeImage.url)}
                    className="object-contain object-center"
                  />
                </div>
              </div>

              {count > 1 ? (
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={copy.nextAriaLabel}
                  className="hidden size-12 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio-foreground hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:inline-flex"
                >
                  <ChevronRight
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </button>
              ) : null}
            </div>

            {/* Bottom Studio Mini-Thumbnail Strip + Mobile Prev/Next */}
            {count > 1 ? (
              <div className="border-t border-studio-border px-4 py-3 sm:px-6">
                <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 sm:justify-center">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label={copy.prevAriaLabel}
                    className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio-foreground hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim sm:hidden"
                  >
                    <ChevronLeft
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>

                  <div className="no-scrollbar flex items-center gap-2 overflow-x-auto py-1">
                    {images.map((image, index) => {
                      const selected = index === safeIndex;

                      return (
                        <button
                          key={image.id}
                          ref={(el) => {
                            lightboxThumbRefs.current[index] = el;
                          }}
                          type="button"
                          aria-label={`${productName} — ${index + 1}`}
                          aria-current={selected ? "true" : undefined}
                          onClick={() => selectIndex(index)}
                          className={cn(
                            "relative size-12 shrink-0 cursor-pointer overflow-hidden rounded-lg border bg-surface p-1 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:size-14",
                            selected
                              ? "border-accent-dim ring-2 ring-accent-dim"
                              : "border-studio-border-strong opacity-70 hover:opacity-100",
                          )}
                        >
                          <span className="relative block h-full w-full">
                            <Image
                              src={image.url}
                              alt={
                                image.altText || `${productName} ${index + 1}`
                              }
                              fill
                              sizes="56px"
                              unoptimized={!isNextOptimizedImageUrl(image.url)}
                              className="object-contain object-center"
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={goNext}
                    aria-label={copy.nextAriaLabel}
                    className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-studio-border-strong bg-studio-elevated text-studio-foreground transition-colors duration-150 hover:bg-studio-foreground hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-dim sm:hidden"
                  >
                    <ChevronRight
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>
            ) : null}
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="lg:sticky lg:top-[calc(6rem+var(--kr-announcement-h,0px))]">
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-start lg:gap-4">
        {/* Main Museum-Mat Stage Card + Stage Utility Bar (Zero overlays over image) */}
        <div className="order-1 min-w-0 flex-1 overflow-hidden rounded-3xl border border-surface-border bg-surface lg:order-2">
          {activeImage ? (
            <button
              ref={stageTriggerRef}
              type="button"
              onClick={handleStageClick}
              onTouchStart={handleTouchStart}
              onTouchEnd={handleTouchEnd}
              aria-label={copy.zoomAriaLabel}
              className="block w-full cursor-zoom-in touch-pan-y bg-surface p-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:p-6"
            >
              <div className="relative aspect-square w-full">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeImage.id}
                    initial={prefersReducedMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={
                      prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }
                    }
                    transition={{
                      duration: prefersReducedMotion ? 0 : 0.22,
                      ease: ROASTERY_EASE,
                    }}
                    className="relative h-full w-full"
                  >
                    <Image
                      src={activeImage.url}
                      alt={activeImage.altText || productName}
                      fill
                      priority={safeIndex === 0}
                      sizes="(min-width: 1024px) 520px, 92vw"
                      unoptimized={!isNextOptimizedImageUrl(activeImage.url)}
                      className="object-contain object-center"
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </button>
          ) : (
            <div className="flex aspect-square w-full flex-col items-center justify-center gap-2 bg-surface-muted/60 p-6 text-copy-muted/70">
              <Coffee
                className="size-12"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="text-xs font-medium">{productName}</span>
            </div>
          )}

          {/* Dedicated Stage Utility Bar (below photo mat, inside frame card) */}
          {activeImage ? (
            <div className="flex items-center justify-between gap-2 border-t border-surface-border/75 bg-base/60 px-3 py-2.5 sm:px-4">
              <div className="flex items-center gap-1.5">
                {count > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label={copy.prevAriaLabel}
                      className="inline-flex size-11 cursor-pointer items-center justify-center rounded-xl border border-surface-border bg-surface text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:size-9"
                    >
                      <ChevronLeft
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={copy.nextAriaLabel}
                      className="inline-flex size-11 cursor-pointer items-center justify-center rounded-xl border border-surface-border bg-surface text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:size-9"
                    >
                      <ChevronRight
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </>
                ) : null}
              </div>

              <p
                aria-live="polite"
                className="font-mono text-xs font-semibold text-copy-muted tabular-nums"
              >
                {safeIndex + 1} / {count}
              </p>

              <button
                ref={zoomButtonRef}
                type="button"
                onClick={() => openLightbox(zoomButtonRef.current)}
                aria-label={copy.zoomAriaLabel}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-surface-border bg-surface px-3 text-xs font-semibold text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-9"
              >
                <Maximize2
                  className="size-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{copy.zoomCta}</span>
              </button>
            </div>
          ) : null}
        </div>

        {/* Thumbnail Rail: Vertical Left on Desktop (>= lg), Horizontal Bottom Strip on Mobile (< lg) */}
        {count > 1 ? (
          <div
            role="tablist"
            aria-label={copy.thumbnailsAriaLabel}
            className="no-scrollbar order-2 flex items-center gap-2.5 overflow-x-auto py-1 lg:order-1 lg:max-h-[504px] lg:w-[76px] lg:shrink-0 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:p-0.5"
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
                  onClick={() => selectIndex(index)}
                  onKeyDown={(event) => handleThumbKeyDown(event, index)}
                  className={cn(
                    "relative size-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border bg-surface p-1.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:size-[72px]",
                    selected
                      ? "border-brand ring-2 ring-brand/20"
                      : "border-surface-border hover:border-brand/50",
                  )}
                >
                  <span className="relative block h-full w-full">
                    <Image
                      src={image.url}
                      alt={image.altText || `${productName} ${index + 1}`}
                      fill
                      sizes="72px"
                      unoptimized={!isNextOptimizedImageUrl(image.url)}
                      className="object-contain object-center"
                    />
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {lightboxNode}
    </div>
  );
}
