"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type TouchEvent,
} from "react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { ROASTERY_EASE } from "@/components/storefront/motion-primitives";

const AUTO_ROTATE_MS = 5500;
const SWIPE_THRESHOLD_PX = 44;
const emptySubscribe = () => () => {};

export interface HeroShowcaseSlide {
  id: string;
  kind: "collection" | "product";
  tabLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  desktopSrc: string;
  mobileSrc: string;
  alt: string;
}

export interface HeroShowcaseLabels {
  showcaseAriaLabel: string;
  variantListAriaLabel: string;
  prevSlideAriaLabel: string;
  nextSlideAriaLabel: string;
  pauseAriaLabel: string;
  playAriaLabel: string;
}

interface HeroShowcaseProps {
  slides: HeroShowcaseSlide[];
  labels: HeroShowcaseLabels;
}

function ArtDirectedHeroPicture({
  slide,
  isPrimary,
}: {
  slide: HeroShowcaseSlide;
  isPrimary: boolean;
}) {
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    alt: slide.alt,
    width: 1344,
    height: 756,
    sizes: "100vw",
    quality: 85,
    priority: isPrimary,
    src: slide.desktopSrc,
  });

  const {
    props: { srcSet: mobileSrcSet, ...mobileRest },
  } = getImageProps({
    alt: slide.alt,
    width: 756,
    height: 1344,
    sizes: "100vw",
    quality: 85,
    priority: isPrimary,
    src: slide.mobileSrc,
  });

  return (
    <picture className="block h-full w-full">
      <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
      <source srcSet={mobileSrcSet} sizes="100vw" />
      <img
        {...mobileRest}
        loading="eager"
        decoding="async"
        alt={slide.alt}
        className="h-full w-full object-cover object-bottom select-none"
        draggable={false}
      />
    </picture>
  );
}

export function HeroShowcase({ slides, labels }: HeroShowcaseProps) {
  const prefersReduced = useReducedMotion();
  const hasMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isDocumentHidden, setIsDocumentHidden] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [cycleKey, setCycleKey] = useState(0);

  const sectionRef = useRef<HTMLElement | null>(null);
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const slideCount = slides.length;
  const safeIndex = slideCount > 0 ? activeIndex % slideCount : 0;
  const activeSlide = slides[safeIndex];

  const isAutoPlaying =
    hasMounted &&
    slideCount > 1 &&
    !prefersReduced &&
    !userPaused &&
    !isHovered &&
    !isFocused &&
    !isDocumentHidden &&
    isInViewport;

  const goToSlide = useCallback(
    (index: number, focusTab = false) => {
      if (slideCount === 0) return;
      const next = ((index % slideCount) + slideCount) % slideCount;
      setActiveIndex(next);
      setCycleKey((prev) => prev + 1);

      if (focusTab) {
        const targetTab = tabRefs.current[next];
        if (targetTab) {
          targetTab.focus();
          targetTab.scrollIntoView({
            behavior: prefersReduced ? "auto" : "smooth",
            inline: "nearest",
            block: "nearest",
          });
        }
      }
    },
    [slideCount, prefersReduced],
  );

  const handlePrev = useCallback(() => {
    goToSlide(safeIndex - 1);
  }, [goToSlide, safeIndex]);

  const handleNext = useCallback(() => {
    goToSlide(safeIndex + 1);
  }, [goToSlide, safeIndex]);

  // Pause auto-rotation when browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsDocumentHidden(document.hidden);
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Pause auto-rotation when hero is scrolled out of view
  useEffect(() => {
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(Boolean(entry?.isIntersecting));
      },
      { threshold: 0.15 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Keep active Roast Bar pill centered horizontally on narrow viewports without vertical scroll hijack
  useEffect(() => {
    const container = tablistRef.current;
    const activeTab = tabRefs.current[safeIndex];
    if (!container || !activeTab) return;

    const targetLeft =
      activeTab.offsetLeft -
      (container.clientWidth - activeTab.offsetWidth) / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, [safeIndex, prefersReduced]);

  // Auto-rotate timer
  useEffect(() => {
    if (!isAutoPlaying) return;

    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
      setCycleKey((prev) => prev + 1);
    }, AUTO_ROTATE_MS);

    return () => window.clearTimeout(timer);
  }, [isAutoPlaying, safeIndex, cycleKey, slideCount]);

  // Quietly warm the next slide's matching breakpoint image so transitions stay crisp
  useEffect(() => {
    if (slideCount <= 1 || typeof window === "undefined") return;
    const nextSlide = slides[(safeIndex + 1) % slideCount];
    if (!nextSlide) return;

    const isDesktop = window.matchMedia("(min-width: 768px)").matches;
    const nextUrl = getImageProps({
      alt: nextSlide.alt,
      width: isDesktop ? 1344 : 756,
      height: isDesktop ? 756 : 1344,
      sizes: "100vw",
      quality: 85,
      src: isDesktop ? nextSlide.desktopSrc : nextSlide.mobileSrc,
    }).props.src;

    if (nextUrl) {
      const preloader = new window.Image();
      preloader.src = nextUrl;
    }
  }, [safeIndex, slides, slideCount]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goToSlide(index + 1, true);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToSlide(index - 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      goToSlide(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      goToSlide(slideCount - 1, true);
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const startX = touchStartXRef.current;
    const startY = touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    const touch = event.changedTouches[0];
    if (startX === null || startY === null || !touch) return;

    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;

    if (
      Math.abs(deltaX) >= SWIPE_THRESHOLD_PX &&
      Math.abs(deltaX) > Math.abs(deltaY) * 1.2
    ) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }
  };

  if (!activeSlide) {
    return null;
  }

  const formattedIndex = String(safeIndex + 1).padStart(2, "0");
  const formattedTotal = String(slideCount).padStart(2, "0");

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={labels.showcaseAriaLabel}
      className="relative w-full bg-copy-primary"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
    >
      {/* Full-Bleed Art-Directed Studio Stage */}
      <div
        className="relative w-full overflow-hidden bg-copy-primary min-h-[580px] sm:min-h-[640px] md:aspect-[16/9] md:min-h-[560px] md:max-h-[780px]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Studio Lighting Crossfade & Settle Layer */}
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={activeSlide.id}
            className="absolute inset-0 will-change-transform"
            initial={{ opacity: 0, scale: 1.032 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01 }}
            transition={{
              opacity: {
                duration: 0.65,
                ease: ROASTERY_EASE,
              },
              scale: {
                duration: 0.72,
                ease: ROASTERY_EASE,
              },
            }}
          >
            <ArtDirectedHeroPicture
              slide={activeSlide}
              isPrimary={safeIndex === 0}
            />
          </motion.div>
        </AnimatePresence>

        {/* Subtle Top Scrim for WCAG AA+ Readability Over Upper Negative Space */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-3/5 bg-gradient-to-b from-copy-primary/60 via-copy-primary/25 to-transparent"
        />

        {/* Upper-Center Dynamic Headline, Subtitle & Single Primary CTA */}
        <div
          aria-live="polite"
          className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-4 pt-10 pb-[54%] text-center sm:px-6 sm:pt-14 sm:pb-[46%] md:pb-[32%] lg:pt-16 lg:pb-[28%]"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.id}
              className="flex min-h-[176px] w-full flex-col items-center justify-start sm:min-h-[188px]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{
                duration: 0.28,
                ease: ROASTERY_EASE,
              }}
            >
              <div className="overflow-hidden">
                <h1 className="text-balance text-3xl font-bold tracking-[-0.02em] text-brand-foreground sm:text-4xl lg:text-5xl lg:leading-[1.12]">
                  {activeSlide.title}
                </h1>
              </div>

              <div className="mt-4 overflow-hidden">
                <p className="max-w-xl text-sm leading-relaxed text-brand-foreground/85 sm:text-[1rem]">
                  {activeSlide.subtitle}
                </p>
              </div>

              <div className="mt-7">
                <Link
                  href={activeSlide.ctaHref}
                  className="group inline-flex items-center justify-center gap-2 rounded-xl bg-base px-6 py-3 text-sm font-semibold text-copy-primary transition-colors duration-150 ease-out hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-copy-primary"
                >
                  <span>{activeSlide.ctaLabel}</span>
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

      {/* Docked Roast Bar: 6 Variant Pills + Copper Progress Line + Accessible Controls */}
      <div className="border-t border-brand-foreground/12 bg-copy-primary text-brand-foreground">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div
            ref={tablistRef}
            role="tablist"
            aria-label={labels.variantListAriaLabel}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-0.5 sm:gap-1.5"
          >
            {slides.map((slide, index) => {
              const isActive = index === safeIndex;

              return (
                <button
                  key={slide.id}
                  ref={(node) => {
                    tabRefs.current[index] = node;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => goToSlide(index)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`relative shrink-0 cursor-pointer overflow-hidden rounded-xl px-3 py-2 text-xs font-medium tracking-[0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground sm:px-3.5 sm:text-[13px] ${
                    isActive
                      ? "text-brand-foreground"
                      : "text-brand-foreground/65 hover:text-brand-foreground/90"
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="hero-roast-bar-pill"
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl border border-brand-foreground/20 bg-brand-foreground/10"
                      transition={{
                        duration: 0.34,
                        ease: ROASTERY_EASE,
                      }}
                    />
                  ) : null}

                  <span className="relative z-10 whitespace-nowrap">
                    {slide.tabLabel}
                  </span>

                  {/* Thin Copper Auto-Rotate Progress Track */}
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-2.5 bottom-0.5 z-10 h-[2px] overflow-hidden rounded-full bg-brand-foreground/15"
                    >
                      {isAutoPlaying ? (
                        <motion.span
                          key={`progress-${safeIndex}-${cycleKey}`}
                          className="block h-full w-full origin-left bg-accent"
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{
                            duration: AUTO_ROTATE_MS / 1000,
                            ease: "linear",
                          }}
                        />
                      ) : (
                        <span className="block h-full w-full bg-accent/80" />
                      )}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Right Utility Controls: Index Counter + Prev / Pause-Play / Next */}
          <div className="flex shrink-0 items-center gap-1.5 border-l border-brand-foreground/12 pl-3">
            <span
              aria-hidden="true"
              className="mr-1.5 hidden font-mono text-xs text-brand-foreground/65 tabular-nums lg:inline"
            >
              {formattedIndex} / {formattedTotal}
            </span>

            <button
              type="button"
              onClick={handlePrev}
              aria-label={labels.prevSlideAriaLabel}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-brand-foreground/15 text-brand-foreground/80 transition-colors duration-150 hover:border-brand-foreground/30 hover:bg-brand-foreground/10 hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground"
            >
              <ChevronLeft
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setUserPaused((prev) => !prev);
                setCycleKey((prev) => prev + 1);
              }}
              aria-label={
                userPaused ? labels.playAriaLabel : labels.pauseAriaLabel
              }
              aria-pressed={userPaused}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-brand-foreground/15 text-brand-foreground/80 transition-colors duration-150 hover:border-brand-foreground/30 hover:bg-brand-foreground/10 hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground motion-reduce:hidden"
            >
              {userPaused ? (
                <Play
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <Pause
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label={labels.nextSlideAriaLabel}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-brand-foreground/15 text-brand-foreground/80 transition-colors duration-150 hover:border-brand-foreground/30 hover:bg-brand-foreground/10 hover:text-brand-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground"
            >
              <ChevronRight
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
