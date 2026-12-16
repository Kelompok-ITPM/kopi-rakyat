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

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label={labels.showcaseAriaLabel}
      className="relative flex w-full flex-col justify-between overflow-hidden bg-copy-primary min-h-[680px] shadow-[0_24px_50px_-24px_color-mix(in_srgb,var(--color-copy-primary)_46%,transparent)] sm:min-h-[720px] md:min-h-[calc(100svh-5rem)] md:max-h-[960px]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-Bleed Art-Directed Studio Stage Covering Entire Hero + Floating Controls */}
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
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-1/2 bg-gradient-to-b from-copy-primary/65 via-copy-primary/25 to-transparent"
      />

      {/* Subtle Bottom Vignette Scrim Grounding the In-Hero Floating Controls */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-48 bg-gradient-to-t from-copy-primary/85 via-copy-primary/40 to-transparent"
      />

      {/* Upper-Center Dynamic Headline, Subtitle & Single Primary CTA */}
      <div
        aria-live="polite"
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-8 text-center sm:px-6 sm:pt-10 lg:pt-11"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeSlide.id}
            className="flex min-h-[136px] w-full flex-col items-center justify-start sm:min-h-[144px]"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{
              duration: 0.28,
              ease: ROASTERY_EASE,
            }}
          >
            <div className="overflow-hidden">
              <h1 className="text-balance text-2xl font-bold tracking-[-0.025em] text-brand-foreground sm:text-3xl lg:text-[2.5rem] lg:leading-[1.12]">
                {activeSlide.title}
              </h1>
            </div>

            <div className="mt-2.5 overflow-hidden">
              <p className="max-w-2xl text-sm leading-relaxed text-brand-foreground/85 sm:text-[0.95rem]">
                {activeSlide.subtitle}
              </p>
            </div>

            <div className="mt-4">
              <Link
                href={activeSlide.ctaHref}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-base px-6 py-2.5 text-sm font-semibold text-copy-primary shadow-[0_10px_24px_-12px_color-mix(in_srgb,var(--color-copy-primary)_65%,transparent)] transition-colors duration-150 ease-out hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-copy-primary"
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

      {/* In-Hero Stacked Floating Controls: Row 1 Variant Capsule + Row 2 Slide/Stop Capsule */}
      <div className="relative z-10 w-full px-4 pt-6 pb-4 sm:px-6 sm:pb-5 lg:px-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2.5">
          {/* Row 1: Floating Hero Banner Variant Buttons */}
          <div className="max-w-full rounded-full border border-surface-border/90 bg-surface/95 p-1.5 shadow-[0_18px_38px_-14px_color-mix(in_srgb,var(--color-copy-primary)_65%,transparent),0_6px_16px_-8px_color-mix(in_srgb,var(--color-copy-primary)_40%,transparent)] backdrop-blur-md">
            <div
              ref={tablistRef}
              role="tablist"
              aria-label={labels.variantListAriaLabel}
              className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto sm:gap-1.5"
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
                    className={`relative shrink-0 cursor-pointer overflow-hidden rounded-full px-3.5 py-2 text-xs font-semibold tracking-[0.01em] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:px-4 sm:text-[13px] ${
                      isActive
                        ? "text-brand-foreground"
                        : "text-copy-muted hover:text-copy-primary"
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="hero-roast-bar-pill"
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full bg-brand"
                        transition={{
                          duration: prefersReduced ? 0.01 : 0.32,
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
                        className="pointer-events-none absolute inset-x-4 bottom-1 z-10 h-[2px] overflow-hidden rounded-full bg-brand-foreground/20"
                      >
                        {isAutoPlaying ? (
                          <motion.span
                            key={`progress-${safeIndex}-${cycleKey}`}
                            className="block h-full w-full origin-left bg-accent-dim"
                            initial={{ scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: AUTO_ROTATE_MS / 1000,
                              ease: "linear",
                            }}
                          />
                        ) : (
                          <span className="block h-full w-full bg-accent-dim/85" />
                        )}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Floating Prev / Stop-Play / Next Capsule */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-surface-border/90 bg-surface/95 p-1.5 shadow-[0_14px_30px_-12px_color-mix(in_srgb,var(--color-copy-primary)_60%,transparent),0_6px_14px_-8px_color-mix(in_srgb,var(--color-copy-primary)_35%,transparent)] backdrop-blur-md">
            <button
              type="button"
              onClick={handlePrev}
              aria-label={labels.prevSlideAriaLabel}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-copy-muted transition-[background-color,color,transform] duration-150 hover:bg-surface-muted hover:text-copy-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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
              className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-reduce:hidden ${
                userPaused
                  ? "bg-brand text-brand-foreground hover:bg-brand-hover"
                  : "bg-surface-muted text-brand hover:bg-accent-dim hover:text-brand-hover"
              }`}
            >
              <AnimatePresence mode="wait" initial={false}>
                {userPaused ? (
                  <motion.span
                    key="play"
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.14, ease: ROASTERY_EASE }}
                    className="inline-flex"
                  >
                    <Play
                      className="size-3.5 translate-x-[0.5px]"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </motion.span>
                ) : (
                  <motion.span
                    key="pause"
                    initial={prefersReduced ? false : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.14, ease: ROASTERY_EASE }}
                    className="inline-flex"
                  >
                    <Pause
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label={labels.nextSlideAriaLabel}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-copy-muted transition-[background-color,color,transform] duration-150 hover:bg-surface-muted hover:text-copy-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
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
