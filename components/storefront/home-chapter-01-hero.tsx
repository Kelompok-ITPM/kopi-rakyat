"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  type MotionValue,
} from "motion/react";
import {
  scrollHomeTo,
  useDesktopCinematicMode,
} from "@/components/storefront/home-scroll-store";
import type { Dictionary } from "@/lib/i18n";

interface HomeChapter01HeroProps {
  catalogHref: string;
  copy: Dictionary["landing"]["hero"];
}

function HeroArtDirectedPicture({ alt }: { alt: string }) {
  const {
    props: { srcSet: desktopSrcSet },
  } = getImageProps({
    alt,
    width: 1344,
    height: 756,
    sizes: "100vw",
    quality: 85,
    priority: true,
    src: "/images/hero-products/hero-desktop.png",
  });

  const {
    props: { srcSet: mobileSrcSet, ...mobileRest },
  } = getImageProps({
    alt,
    width: 756,
    height: 1344,
    sizes: "100vw",
    quality: 85,
    priority: true,
    src: "/images/hero-products/hero-mobile.png",
  });

  return (
    <picture className="block h-full w-full">
      <source media="(min-width: 768px)" srcSet={desktopSrcSet} sizes="100vw" />
      <source srcSet={mobileSrcSet} sizes="100vw" />
      <img
        {...mobileRest}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        alt={alt}
        className="h-full w-full select-none object-cover object-bottom"
        draggable={false}
      />
    </picture>
  );
}

/**
 * Mounted ONLY on desktop (>= 1024px) + non-reduced-motion.
 * Drives GPU-composited MotionValues without unmounting the LCP <picture> DOM node.
 */
function DesktopHeroScrollDriver({
  heroRef,
  imageScale,
  imageY,
  imageOpacity,
  contentY,
  contentOpacity,
}: {
  heroRef: RefObject<HTMLElement | null>;
  imageScale: MotionValue<number>;
  imageY: MotionValue<string>;
  imageOpacity: MotionValue<number>;
  contentY: MotionValue<number>;
  contentOpacity: MotionValue<number>;
}) {
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const applyProgress = useCallback(
    (p: number) => {
      // Deterministic scale-settle (1.04 -> 1.00 across 0..0.55) + subtle parallax exit
      const settleT = Math.min(1, p / 0.55);
      imageScale.set(1.04 - 0.04 * settleT);
      imageY.set(`${(-6 * p).toFixed(2)}%`);

      const imgOp =
        p <= 0.72
          ? 1 - 0.12 * (p / 0.72)
          : 0.88 - 0.63 * ((p - 0.72) / 0.28);
      imageOpacity.set(Math.max(0.25, Math.min(1, imgOp)));

      contentY.set(-28 * p);
      const txtOp =
        p <= 0.65
          ? 1 - 0.25 * (p / 0.65)
          : 0.75 - 0.6 * ((p - 0.65) / 0.35);
      contentOpacity.set(Math.max(0.15, Math.min(1, txtOp)));
    },
    [contentOpacity, contentY, imageOpacity, imageScale, imageY],
  );

  useEffect(() => {
    applyProgress(scrollYProgress.get());
    return () => {
      imageScale.set(1);
      imageY.set("0%");
      imageOpacity.set(1);
      contentY.set(0);
      contentOpacity.set(1);
    };
  }, [
    applyProgress,
    contentOpacity,
    contentY,
    imageOpacity,
    imageScale,
    imageY,
    scrollYProgress,
  ]);

  useMotionValueEvent(scrollYProgress, "change", applyProgress);

  return null;
}

export function HomeChapter01Hero({
  catalogHref,
  copy,
}: HomeChapter01HeroProps) {
  const isDesktopCinematic = useDesktopCinematicMode();
  const heroRef = useRef<HTMLElement | null>(null);

  const imageScale = useMotionValue(1);
  const imageY = useMotionValue("0%");
  const imageOpacity = useMotionValue(1);
  const contentY = useMotionValue(0);
  const contentOpacity = useMotionValue(1);

  return (
    <section
      id="chapter-01"
      ref={heroRef}
      aria-labelledby="hero-opening-heading"
      className="relative flex min-h-[680px] w-full flex-col justify-between overflow-hidden bg-studio text-studio-foreground sm:min-h-[720px] md:min-h-[100svh] md:max-h-[960px]"
    >
      {isDesktopCinematic ? (
        <DesktopHeroScrollDriver
          heroRef={heroRef}
          imageScale={imageScale}
          imageY={imageY}
          imageOpacity={imageOpacity}
          contentY={contentY}
          contentOpacity={contentOpacity}
        />
      ) : null}

      {/* Full-Bleed Art-Directed Hero Backdrop (Single stable LCP DOM tree) */}
      <motion.div
        style={
          isDesktopCinematic
            ? { scale: imageScale, y: imageY, opacity: imageOpacity }
            : undefined
        }
        className={
          isDesktopCinematic
            ? "absolute inset-0 will-change-transform"
            : "absolute inset-0"
        }
      >
        <HeroArtDirectedPicture alt={copy.imageAlt} />
      </motion.div>

      {/* Top Scrim for AAA Headline & Fixed Transparent Navbar Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-[54%] bg-gradient-to-b from-studio/82 via-studio/38 to-transparent"
      />

      {/* Bottom Scrim Grounding the Scroll Cue & Blending into Chapter 02 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-40 bg-gradient-to-t from-studio via-studio/50 to-transparent"
      />

      {/* Upper-Center Editorial Framing (clears fixed navbar & coffee bag peaks with comfortable breathing room) */}
      <motion.div
        style={
          isDesktopCinematic
            ? { y: contentY, opacity: contentOpacity }
            : undefined
        }
        className="relative z-10 mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-[calc(5rem+var(--kr-announcement-h,0px))] text-center sm:px-6 sm:pt-[calc(6rem+var(--kr-announcement-h,0px))] lg:pt-[calc(84px+var(--kr-announcement-h,0px))]"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-dim sm:text-xs">
          {copy.eyebrow}
        </p>

        <h1
          id="hero-opening-heading"
          className="mt-2 text-balance font-display text-display-hero font-semibold leading-[1.06] tracking-[-0.025em] text-studio-foreground"
        >
          {copy.title}
        </h1>

        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-studio-muted sm:text-[1rem]">
          {copy.subtitle}
        </p>

        <div className="mt-3.5 sm:mt-4">
          <Link
            href={catalogHref}
            className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-base px-6 py-2.5 text-sm font-semibold text-copy-primary shadow-[0_14px_30px_-14px_color-mix(in_srgb,var(--color-copy-primary)_70%,transparent)] transition-colors duration-150 ease-out hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:px-7 sm:py-3"
          >
            <span>{copy.cta}</span>
            <ArrowRight
              className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>
      </motion.div>

      {/* Bottom Scroll Cue */}
      <div className="relative z-10 flex justify-center px-4 pb-5 sm:pb-6">
        <button
          type="button"
          onClick={() => scrollHomeTo("#chapter-02", { offset: 0 })}
          aria-label={copy.scrollCueAriaLabel}
          className="group inline-flex min-h-11 cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-studio-muted transition-colors duration-150 hover:text-studio-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
        >
          <span>{copy.scrollCue}</span>
          <ChevronDown
            className="size-4 transition-transform duration-200 group-hover:translate-y-0.5 motion-reduce:transform-none"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </div>
    </section>
  );
}
