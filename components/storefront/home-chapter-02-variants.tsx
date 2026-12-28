"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import {
  NoteChips,
  RoastMeter,
  ambientGlowBackground,
  useFinePointer,
  useMountArmed,
  usePrefersReducedMotion,
  type VariantAmbientKey,
} from "@/components/storefront/home-chapter-02-parts";
import {
  scrollHomeTo,
  useDesktopCinematicMode,
} from "@/components/storefront/home-scroll-store";
import { formatRupiah } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
}

export interface HomeVariantItem {
  slug: string;
  number: string;
  tabLabel: string;
  ambient: VariantAmbientKey;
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

/**
 * Desktop runway: 460vh track → 360vh of scrollable distance.
 * First 60vh (1/6 of progress) plays the SplitText heading intro, the remaining 300vh
 * is split evenly across the 5 variants.
 */
const INTRO_FRACTION = 1 / 6;
/** Iris origin sits on the centre of the coffee bag in the studio photos. */
const IRIS_ORIGIN = "50% 62%";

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
 * Landscape studio frame. Always uses the landscape desktop studio asset anchored to the bottom
 * tabletop so the coffee bag and props stay uncropped across 390px–1440px+.
 */
function VariantStudioPicture({
  variant,
  sizes,
  className,
}: {
  variant: HomeVariantItem;
  sizes: string;
  className?: string;
}) {
  return (
    <Image
      src={variant.desktopSrc}
      alt={variant.alt}
      fill
      sizes={sizes}
      quality={85}
      draggable={false}
      className={cn("select-none object-cover object-bottom", className)}
    />
  );
}

interface StageState {
  active: number;
  prev: number;
}

function DesktopLivingStudioStage({
  variants,
  catalogHref,
  copy,
}: HomeChapter02VariantsProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const introHeadingRef = useRef<HTMLParagraphElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const numeralTrackRef = useRef<HTMLDivElement | null>(null);
  const numeralRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const photoLayerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const photoFrameRef = useRef<HTMLAnchorElement | null>(null);
  const irisRingRef = useRef<HTMLDivElement | null>(null);
  const cursorRef = useRef<HTMLDivElement | null>(null);
  const beanPointerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const beanScrollRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerToRef = useRef<{
    tiltX: gsap.QuickToFunc;
    tiltY: gsap.QuickToFunc;
    cursorX: gsap.QuickToFunc;
    cursorY: gsap.QuickToFunc;
    beans: Array<{ x: gsap.QuickToFunc; y: gsap.QuickToFunc; depth: number }>;
  } | null>(null);
  const variantCountRef = useRef(variants.length);

  const [stage, setStage] = useState<StageState>({ active: 0, prev: 0 });
  const isFinePointer = useFinePointer();

  const activeIndex = stage.active;
  const activeVariant = variants[activeIndex] ?? variants[0];

  useEffect(() => {
    variantCountRef.current = variants.length;
  }, [variants.length]);

  const goToIndex = useCallback((next: number) => {
    setStage((current) =>
      current.active === next ? current : { active: next, prev: current.active },
    );
  }, []);

  // 1) Scroll wiring: discrete variant index + scrubbed intro, numeral parallax and bean drift.
  useGSAP(
    () => {
      const section = sectionRef.current;
      const stageEl = stageRef.current;
      if (!section || !stageEl) return;

      const setSegment = gsap.quickSetter(stageEl, "--kr-seg") as (value: number) => void;

      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          const count = variantCountRef.current;
          if (count === 0) return;
          const variantProgress = Math.max(
            0,
            Math.min(0.9999, (self.progress - INTRO_FRACTION) / (1 - INTRO_FRACTION)),
          );
          const scaled = variantProgress * count;
          const nextIndex = Math.floor(scaled);
          setSegment(self.progress < INTRO_FRACTION ? 0 : scaled - nextIndex);
          goToIndex(nextIndex);
        },
      });

      if (introHeadingRef.current) {
        SplitText.create(introHeadingRef.current, {
          type: "words,chars",
          mask: "chars",
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.chars, {
              yPercent: 110,
              rotate: 6,
              duration: 1,
              ease: "expo.out",
              stagger: 0.022,
              scrollTrigger: {
                trigger: section,
                start: "top 70%",
                toggleActions: "play none none reverse",
              },
            });
          },
        });
      }

      const introTimeline = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${window.innerHeight * 0.6}`,
          scrub: 0.6,
        },
      });

      gsap.set([contentRef.current, "[data-header-heading]"], { autoAlpha: 0 });
      introTimeline
        .to(introRef.current, { yPercent: -18, scale: 0.8, autoAlpha: 0, ease: "none", duration: 0.45 }, 0.3)
        .fromTo(
          contentRef.current,
          { autoAlpha: 0, y: 60 },
          { autoAlpha: 1, y: 0, ease: "none", duration: 0.3 },
          0.7,
        )
        .fromTo(
          "[data-header-heading]",
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, ease: "none", duration: 0.2 },
          0.8,
        );

      gsap.fromTo(
        numeralTrackRef.current,
        { yPercent: 14 },
        {
          yPercent: -14,
          ease: "none",
          scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: true },
        },
      );

      beanScrollRefs.current.forEach((bean, index) => {
        if (!bean) return;
        gsap.fromTo(
          bean,
          { y: index === 0 ? 120 : 60, rotate: index === 0 ? -18 : 12 },
          {
            y: index === 0 ? -180 : -90,
            rotate: index === 0 ? 24 : -16,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.8 },
          },
        );
      });
    },
    { scope: sectionRef },
  );

  // 2) Pointer rigs (fine pointer only): photo tilt, custom cursor and bean drift.
  useGSAP(
    () => {
      const frame = photoFrameRef.current;
      const cursor = cursorRef.current;
      if (!isFinePointer || !frame || !cursor) {
        pointerToRef.current = null;
        return;
      }

      gsap.set(frame, { transformPerspective: 1100, transformOrigin: "50% 50%" });
      gsap.set(cursor, { xPercent: -50, yPercent: -50, scale: 0, autoAlpha: 0 });

      pointerToRef.current = {
        tiltX: gsap.quickTo(frame, "rotationY", { duration: 0.7, ease: "power3.out" }),
        tiltY: gsap.quickTo(frame, "rotationX", { duration: 0.7, ease: "power3.out" }),
        cursorX: gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" }),
        cursorY: gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" }),
        beans: beanPointerRefs.current
          .filter((bean): bean is HTMLDivElement => Boolean(bean))
          .map((bean, index) => ({
            x: gsap.quickTo(bean, "x", { duration: 1.2, ease: "power3.out" }),
            y: gsap.quickTo(bean, "y", { duration: 1.2, ease: "power3.out" }),
            depth: index === 0 ? 70 : -46,
          })),
      };
    },
    { scope: sectionRef, dependencies: [isFinePointer], revertOnUpdate: true },
  );

  // 3) Variant change choreography: iris reveal, numeral flip, split name, staggered details, price roll.
  useGSAP(
    () => {
      const { active, prev } = stage;
      if (active === prev) return;

      const incoming = photoLayerRefs.current[active];
      const timeline = gsap.timeline({ defaults: { ease: "expo.out" } });

      if (incoming) {
        timeline
          .fromTo(
            incoming,
            { clipPath: `circle(0% at ${IRIS_ORIGIN})` },
            {
              clipPath: `circle(150% at ${IRIS_ORIGIN})`,
              duration: 1.15,
              ease: "power3.inOut",
              clearProps: "clipPath",
            },
            0,
          )
          .fromTo(
            incoming.querySelector("[data-photo-img]"),
            { scale: 1.2 },
            { scale: 1, duration: 1.5 },
            0,
          );
      }

      timeline.fromTo(
        irisRingRef.current,
        { scale: 0.15, autoAlpha: 0.9 },
        { scale: 4.2, autoAlpha: 0, duration: 1.2, ease: "power3.out" },
        0,
      );

      const outgoingNumeral = numeralRefs.current[prev];
      const incomingNumeral = numeralRefs.current[active];
      if (outgoingNumeral) {
        timeline.fromTo(
          outgoingNumeral,
          { autoAlpha: 1, yPercent: 0 },
          { autoAlpha: 0, yPercent: -30, duration: 0.6, ease: "power2.in" },
          0,
        );
      }
      if (incomingNumeral) {
        timeline.from(
          incomingNumeral,
          { autoAlpha: 0, yPercent: 30, rotationX: -55, duration: 1.3 },
          0.15,
        );
      }

      const scope = sectionRef.current;
      const nameEl = scope?.querySelector<HTMLElement>("[data-variant-name]");
      if (nameEl) {
        const split = SplitText.create(nameEl, { type: "words", mask: "words" });
        timeline.from(split.words, { yPercent: 115, duration: 1, stagger: 0.07 }, 0.2);
      }

      const revealTargets = scope?.querySelectorAll("[data-reveal]");
      if (revealTargets && revealTargets.length > 0) {
        timeline.from(
          revealTargets,
          { y: 28, autoAlpha: 0, duration: 0.85, stagger: 0.07 },
          0.3,
        );
      }

      const counterEl = scope?.querySelector("[data-stage-counter]");
      if (counterEl) {
        timeline.from(counterEl, { yPercent: 100, duration: 0.6 }, 0.1);
      }

      const priceEl = scope?.querySelector<HTMLElement>("[data-price]");
      const targetPrice = variants[active]?.startingPrice ?? null;
      if (priceEl && targetPrice !== null) {
        const counter = { value: variants[prev]?.startingPrice ?? 0 };
        timeline.to(
          counter,
          {
            value: targetPrice,
            duration: 1.1,
            ease: "power2.out",
            onUpdate: () => {
              priceEl.textContent = formatRupiah(Math.round(counter.value / 500) * 500);
            },
            onComplete: () => {
              priceEl.textContent = formatRupiah(targetPrice);
            },
          },
          0.3,
        );
      }
    },
    { scope: sectionRef, dependencies: [stage], revertOnUpdate: true },
  );

  // Quietly warm the next variant's studio image at a bounded ~828–1080w resolution (avoid 4K w=3840).
  useEffect(() => {
    if (variants.length <= 1 || typeof window === "undefined") return;
    const nextVariant = variants[(activeIndex + 1) % variants.length];
    if (!nextVariant) return;

    const { props } = getImageProps({
      alt: nextVariant.alt,
      width: 960,
      height: 600,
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
      const track = sectionRef.current;
      if (!track || variants.length === 0) return;

      const bounded = ((index % variants.length) + variants.length) % variants.length;
      const trackTop = track.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
      const targetProgress =
        INTRO_FRACTION + (1 - INTRO_FRACTION) * ((bounded + 0.5) / variants.length);

      goToIndex(bounded);
      scrollHomeTo(trackTop + targetProgress * scrollable);

      if (focusTab) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [goToIndex, variants.length],
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      jumpToVariant(index + 1, true);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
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

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rig = pointerToRef.current;
    if (!rig) return;
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;
    rig.beans.forEach((bean) => {
      bean.x(nx * bean.depth);
      bean.y(ny * bean.depth * 0.7);
    });
  };

  const handlePhotoPointerMove = (event: ReactPointerEvent<HTMLAnchorElement>) => {
    const rig = pointerToRef.current;
    const frame = photoFrameRef.current;
    if (!rig || !frame) return;
    const rect = frame.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    rig.tiltX((px - 0.5) * 11);
    rig.tiltY(-(py - 0.5) * 8);
    rig.cursorX(event.clientX - rect.left);
    rig.cursorY(event.clientY - rect.top);
    frame.style.setProperty("--kr-mx", `${(px * 100).toFixed(1)}%`);
    frame.style.setProperty("--kr-my", `${(py * 100).toFixed(1)}%`);
  };

  const handlePhotoPointerEnter = () => {
    if (!pointerToRef.current) return;
    gsap.to(cursorRef.current, { scale: 1, autoAlpha: 1, duration: 0.35, ease: "expo.out" });
  };

  const handlePhotoPointerLeave = () => {
    const rig = pointerToRef.current;
    if (!rig) return;
    rig.tiltX(0);
    rig.tiltY(0);
    gsap.to(cursorRef.current, { scale: 0, autoAlpha: 0, duration: 0.25, ease: "power2.in" });
  };

  const handleMagnetMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!isFinePointer) return;
    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    gsap.to(target, { x: dx * 0.3, y: dy * 0.4, duration: 0.45, ease: "power3.out", overwrite: "auto" });
  };

  const handleMagnetLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    gsap.to(event.currentTarget, { x: 0, y: 0, duration: 0.6, ease: "expo.out", overwrite: "auto" });
  };

  if (!activeVariant) {
    return null;
  }

  return (
    <section
      id="chapter-02"
      ref={sectionRef}
      aria-labelledby="chapter-02-heading"
      className="relative h-[460vh] bg-studio text-studio-foreground"
    >
      <div
        ref={stageRef}
        onPointerMove={handleStagePointerMove}
        className="sticky top-0 flex h-[100svh] w-full flex-col overflow-hidden px-6 pt-[calc(5rem+var(--kr-announcement-h,0px))] pb-4 lg:px-10 xl:px-12"
      >
        {/* Ambient glow per variant (radial gradients only — zero blur filters) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {variants.map((variant, index) => (
            <div
              key={variant.slug}
              className={cn(
                "absolute inset-0 transition-opacity duration-[1200ms] ease-out",
                index === activeIndex ? "opacity-100" : "opacity-0",
              )}
              style={{
                background: `${ambientGlowBackground(variant.ambient)}, ${ambientGlowBackground(variant.ambient, "12% 92%", 16)}`,
              }}
            />
          ))}
        </div>

        {/* Giant outlined numerals (scroll parallax + flip on change) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 flex items-end pb-[16vh] pl-[1vw] [perspective:900px]"
        >
          <div ref={numeralTrackRef} className="relative">
            {variants.map((variant, index) => (
              <span
                key={variant.slug}
                ref={(node) => {
                  numeralRefs.current[index] = node;
                }}
                className={cn(
                  "kr-outline-numeral block font-display text-[clamp(9rem,15vw,15rem)] font-semibold leading-[0.8] tracking-[-0.06em] tabular-nums",
                  index === 0 ? "relative" : "absolute bottom-0 left-0",
                  index === activeIndex ? "opacity-100" : "opacity-0",
                )}
              >
                {variant.number}
              </span>
            ))}
          </div>
        </div>

        {/* Floating bean depth props (cursor drift + scroll parallax) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            ref={(node) => {
              beanPointerRefs.current[0] = node;
            }}
            className="absolute top-[14%] right-[4%] size-36 xl:size-44"
          >
            <div
              ref={(node) => {
                beanScrollRefs.current[0] = node;
              }}
              className="relative size-full"
            >
              <Image src="/images/home-scroll/bean-depth-1.png" alt="" fill sizes="176px" className="object-contain opacity-80" />
            </div>
          </div>
          <div
            ref={(node) => {
              beanPointerRefs.current[1] = node;
            }}
            className="absolute bottom-[16%] left-[40%] size-24 xl:size-28"
          >
            <div
              ref={(node) => {
                beanScrollRefs.current[1] = node;
              }}
              className="relative size-full"
            >
              <Image src="/images/home-scroll/bean-depth-2.png" alt="" fill sizes="112px" className="object-contain opacity-60" />
            </div>
          </div>
        </div>

        {/* SplitText heading intro (decorative duplicate of the real h2 below) */}
        <div
          ref={introRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
        >
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-dim">
            {copy.eyebrow}
          </span>
          <p
            ref={introHeadingRef}
            className="mt-5 max-w-5xl font-display text-[clamp(3.25rem,1.6rem+5vw,7.5rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-studio-foreground"
          >
            {copy.heading}
          </p>
        </div>

        {/* Header + Persistent Escape Hatch */}
        <div className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b border-studio-border pb-4 xl:pr-12">
          <div data-header-heading className="flex min-w-0 items-center gap-4">
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim tabular-nums">
              {copy.eyebrow}
            </span>
            <span aria-hidden="true" className="h-3.5 w-px bg-studio-border-strong/60" />
            <h2
              id="chapter-02-heading"
              className="truncate font-display text-lg font-semibold tracking-[-0.01em] text-studio-foreground"
            >
              {copy.heading}
            </h2>
            <span className="inline-flex overflow-hidden font-mono text-xs text-studio-muted tabular-nums">
              <span key={activeVariant.slug} data-stage-counter className="inline-block">
                {activeVariant.number}
              </span>
              <span>&nbsp;/ {String(variants.length).padStart(2, "0")}</span>
            </span>
          </div>

          <Link
            href={catalogHref}
            className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-studio-border-strong bg-studio-elevated/85 px-4 py-2 text-xs font-semibold text-studio-foreground transition-colors duration-150 hover:bg-studio-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
          >
            <span>{copy.skipToCatalog}</span>
            <ArrowRight
              className="size-3.5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </Link>
        </div>

        <div ref={contentRef} className="relative z-20 flex min-h-0 flex-1 flex-col">
          {/* Split Stage: Left details | Right iris photo stage */}
          <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-12 items-center gap-8 py-3 xl:gap-12 xl:pr-12">
            <div aria-live="polite" className="col-span-5">
              <div key={activeVariant.slug} className="space-y-3.5 [@media(min-height:860px)]:space-y-5">
                <p
                  data-reveal
                  className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-accent-dim"
                >
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: `var(--color-ambient-${activeVariant.ambient})` }}
                  />
                  {activeVariant.roastLevel}
                </p>

                <h3
                  data-variant-name
                  className="font-display text-[clamp(2.25rem,1.4rem+2.4vw,3.6rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-studio-foreground"
                >
                  {activeVariant.name}
                </h3>

                <div data-reveal>
                  <RoastMeter
                    roastLevel={activeVariant.roastLevel}
                    label={copy.roastMeterLabel}
                    stops={copy.roastMeterStops}
                    visible
                    flowing
                  />
                </div>

                <DesktopNoteChips variant={activeVariant} label={copy.notesLabel} />

                <div data-reveal className="flex flex-wrap items-center gap-x-5 gap-y-2">
                  {activeVariant.startingPrice !== null ? (
                    <p className="text-[1.375rem] font-bold text-studio-foreground tabular-nums">
                      <span className="mr-2 text-xs font-medium text-studio-muted">
                        {copy.startingFrom}
                      </span>
                      <span data-price>{formatRupiah(activeVariant.startingPrice)}</span>
                    </p>
                  ) : null}

                  {activeVariant.availableSizes.length > 0 ? (
                    <div className="flex items-center gap-1.5" aria-label={copy.sizesLabel}>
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

                <div data-reveal className="pt-1">
                  <div
                    className="inline-block"
                    onPointerMove={handleMagnetMove}
                    onPointerLeave={handleMagnetLeave}
                  >
                    <Link
                      href={activeVariant.ctaHref}
                      className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-base px-7 py-3 text-sm font-semibold text-copy-primary transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
                    >
                      <span>{activeVariant.ctaLabel}</span>
                      <ArrowRight
                        className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-7">
              <Link
                ref={photoFrameRef}
                href={activeVariant.ctaHref}
                aria-label={`${copy.photoLinkAriaPrefix} ${activeVariant.name}`}
                onPointerMove={handlePhotoPointerMove}
                onPointerEnter={handlePhotoPointerEnter}
                onPointerLeave={handlePhotoPointerLeave}
                className={cn(
                  "group relative block aspect-[16/10] max-h-[calc(100svh-17.5rem)] w-full overflow-hidden rounded-3xl border border-studio-border bg-studio-elevated shadow-[0_40px_80px_-40px_color-mix(in_oklab,var(--color-studio)_90%,transparent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-4 focus-visible:ring-offset-studio",
                  isFinePointer && "cursor-none",
                )}
              >
                {variants.map((variant, index) => {
                  const isActive = index === activeIndex;
                  const isPrev = index === stage.prev && stage.prev !== activeIndex;

                  return (
                    <div
                      key={variant.slug}
                      ref={(node) => {
                        photoLayerRefs.current[index] = node;
                      }}
                      className={cn(
                        "absolute inset-0",
                        isActive ? "visible z-30" : isPrev ? "visible z-20" : "invisible z-10",
                      )}
                    >
                      <div data-photo-img className="absolute inset-0 will-change-transform">
                        <VariantStudioPicture
                          variant={variant}
                          sizes="(min-width: 1280px) 680px, 55vw"
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Iris ring that expands with the reveal */}
                <div
                  ref={irisRingRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[62%] left-1/2 z-40 aspect-square w-[34%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-studio-foreground/60 opacity-0"
                />

                {/* Cursor-follow spotlight */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-40 opacity-0 mix-blend-soft-light transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      "radial-gradient(38% 48% at var(--kr-mx, 50%) var(--kr-my, 50%), color-mix(in oklab, var(--color-studio-foreground) 55%, transparent), transparent 70%)",
                  }}
                />

                {/* Custom "Lihat" cursor (fine pointer only) */}
                <div
                  ref={cursorRef}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute top-0 left-0 z-50 flex size-24 flex-col items-center justify-center gap-0.5 rounded-full bg-base text-xs font-semibold text-copy-primary opacity-0",
                    !isFinePointer && "hidden",
                  )}
                >
                  <ArrowUpRight className="size-4" strokeWidth={1.75} />
                  <span>{copy.viewCursor}</span>
                </div>
              </Link>
            </div>
          </div>

          {/* Filmstrip: 5 thumbnail jump tabs with live segment progress */}
          <div
            role="tablist"
            aria-label={copy.tablistAriaLabel}
            className="mx-auto grid w-full max-w-6xl grid-cols-5 gap-3 xl:pr-12"
          >
            {variants.map((variant, index) => {
              const isActive = index === activeIndex;
              const barTransform =
                index < activeIndex
                  ? "scaleX(1)"
                  : isActive
                    ? "scaleX(var(--kr-seg, 0))"
                    : "scaleX(0)";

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
                    "group relative flex min-h-14 min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border p-2 pr-3 text-left transition-[background-color,border-color,color,translate] duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                    isActive
                      ? "-translate-y-1 border-studio-border-strong bg-studio-elevated text-studio-foreground"
                      : "border-studio-border bg-studio/60 text-studio-muted hover:-translate-y-0.5 hover:border-studio-border-strong hover:text-studio-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "relative h-11 w-16 shrink-0 overflow-hidden rounded-xl bg-studio transition-opacity duration-300",
                      isActive ? "opacity-100" : "opacity-60 group-hover:opacity-90",
                    )}
                  >
                    <Image
                      src={variant.desktopSrc}
                      alt=""
                      fill
                      sizes="96px"
                      quality={60}
                      className="object-cover object-bottom"
                    />
                  </span>
                  <span className="min-w-0">
                    <span
                      className={cn(
                        "block font-mono text-[11px] font-semibold tabular-nums",
                        isActive ? "text-accent-dim" : "text-studio-muted/80",
                      )}
                    >
                      {variant.number}
                    </span>
                    <span className="block truncate text-sm font-semibold">{variant.tabLabel}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-1 h-[2px] overflow-hidden rounded-full bg-studio-border"
                  >
                    <span
                      className="block h-full w-full origin-left bg-accent"
                      style={{ transform: barTransform }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

function DesktopNoteChips({ variant, label }: { variant: HomeVariantItem; label: string }) {
  const armed = useMountArmed();

  return (
    <NoteChips
      notes={variant.notes}
      label={label}
      ambient={variant.ambient}
      visible={armed}
    />
  );
}

function MobileAndReducedVariantsStage({
  variants,
  catalogHref,
  copy,
}: HomeChapter02VariantsProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const armed = useMountArmed();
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

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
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
      className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] border-t border-studio-border bg-studio pt-20 pb-14 text-studio-foreground sm:pt-24 sm:pb-16 lg:py-20"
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
                <span className="font-mono tabular-nums opacity-75">{variant.number}</span>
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
          {variants.map((variant, index) => {
            const isActive = index === safeIndex;
            const revealed = Boolean(prefersReducedMotion) || (armed && isActive);

            return (
              <article
                key={variant.slug}
                aria-roledescription="slide"
                aria-label={`${variant.number} / ${String(variants.length).padStart(2, "0")}: ${variant.name}`}
                className="relative grid w-full shrink-0 snap-center grid-cols-1 overflow-hidden lg:grid-cols-12"
              >
                {/* Static ambient glow (radial gradient, zero blur) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ background: ambientGlowBackground(variant.ambient, "50% 30%", 30) }}
                />

                <div className="relative aspect-[4/3] w-full overflow-hidden bg-studio sm:aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
                  <div
                    className="absolute inset-0 transition-[clip-path] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                    style={{
                      clipPath:
                        revealed || !armed
                          ? `circle(150% at ${IRIS_ORIGIN})`
                          : `circle(36% at ${IRIS_ORIGIN})`,
                    }}
                  >
                    <VariantStudioPicture
                      variant={variant}
                      sizes="(min-width: 1024px) 58vw, 96vw"
                    />
                  </div>
                </div>

                <div className="relative flex flex-col justify-center gap-4 p-5 sm:p-7 lg:col-span-5">
                  {/* Large static numeral (no parallax on mobile) */}
                  <span
                    aria-hidden="true"
                    className="kr-outline-numeral pointer-events-none absolute top-1 right-3 font-display text-[5rem] font-semibold leading-none tracking-[-0.05em] tabular-nums sm:text-[6.5rem]"
                  >
                    {variant.number}
                  </span>

                  <p className="relative inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-accent-dim">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: `var(--color-ambient-${variant.ambient})` }}
                    />
                    {variant.roastLevel}
                  </p>

                  <h3 className="relative font-display text-2xl font-semibold leading-[1.12] tracking-[-0.02em] text-studio-foreground sm:text-3xl">
                    {variant.name}
                  </h3>

                  <RoastMeter
                    roastLevel={variant.roastLevel}
                    label={copy.roastMeterLabel}
                    stops={copy.roastMeterStops}
                    visible={revealed}
                    className="relative"
                  />

                  <NoteChips
                    notes={variant.notes}
                    label={copy.notesLabel}
                    ambient={variant.ambient}
                    visible={revealed}
                    className="relative"
                  />

                  <div className="relative flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
                    {variant.startingPrice !== null ? (
                      <p className="text-[1rem] font-bold text-studio-foreground tabular-nums">
                        <span className="mr-1.5 text-xs font-medium text-studio-muted">
                          {copy.startingFrom}
                        </span>
                        {formatRupiah(variant.startingPrice)}
                      </p>
                    ) : null}

                    {variant.availableSizes.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5" aria-label={copy.sizesLabel}>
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

                  <div className="relative pt-1">
                    <Link
                      href={variant.ctaHref}
                      tabIndex={isActive ? 0 : -1}
                      className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-base px-6 py-2.5 text-sm font-semibold text-copy-primary transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio sm:w-auto"
                    >
                      <span>{variant.ctaLabel}</span>
                      <ArrowRight className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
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
    return <DesktopLivingStudioStage {...props} />;
  }

  return <MobileAndReducedVariantsStage {...props} />;
}
