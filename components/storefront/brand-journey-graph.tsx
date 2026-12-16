"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Coffee,
  Flame,
  PackageCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sprout,
} from "lucide-react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import {
  EditorialReveal,
  ROASTERY_EASE,
  ROASTERY_VIEWPORT,
} from "@/components/storefront/motion-primitives";
import type { Dictionary } from "@/lib/i18n";

type JourneyData = Dictionary["about"]["journey"];
type MilestoneIconKey = JourneyData["milestones"][number]["icon"];

const MILESTONE_ICONS: Record<MilestoneIconKey, typeof Flame> = {
  flame: Flame,
  sprout: Sprout,
  sparkles: Sparkles,
  sliders: SlidersHorizontal,
  bag: ShoppingBag,
  package: PackageCheck,
  coffee: Coffee,
};

interface Point2D {
  x: number;
  y: number;
}

interface MeasuredSvgGeometry {
  width: number;
  height: number;
  pathD: string;
  points: Point2D[];
}

function buildWindingCubicPath(points: readonly Point2D[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }

  const commands: string[] = [
    `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`,
  ];

  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i];
    const end = points[i + 1];
    const dy = end.y - start.y;
    // Vertical tangents at every milestone vertex ensure C1 smooth S-curve inflections
    const c1x = start.x;
    const c1y = start.y + dy * 0.56;
    const c2x = end.x;
    const c2y = end.y - dy * 0.56;

    commands.push(
      `C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`,
    );
  }

  return commands.join(" ");
}

interface BrandJourneyGraphProps {
  journey: JourneyData;
}

export function BrandJourneyGraph({ journey }: BrandJourneyGraphProps) {
  const prefersReducedMotion = useReducedMotion();
  const { milestones } = journey;

  const trackContainerRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rowRefs = useRef<Array<HTMLLIElement | null>>([]);

  const [geometry, setGeometry] = useState<MeasuredSvgGeometry | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [reachedCount, setReachedCount] = useState(1);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const { scrollYProgress } = useScroll({
    target: trackContainerRef,
    offset: ["start 68%", "end 72%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.5,
  });

  // MotionValues updated directly from SVG geometry — zero React re-renders per scroll frame
  const beaconX = useMotionValue(0);
  const beaconY = useMotionValue(0);
  const beaconOpacity = useMotionValue(0);

  const thresholds = useMemo(() => {
    if (milestones.length <= 1) return [0];
    return milestones.map((_, idx) => idx / (milestones.length - 1));
  }, [milestones]);

  // Rule 2 (motion-advanced): pause ambient active pulse when browser tab is hidden
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Measure actual rendered center of each milestone node for pixel-accurate S-curve alignment
  const measureGeometry = useCallback(() => {
    const container = trackContainerRef.current;
    if (!container) return;

    const containerRect = container.getBoundingClientRect();
    if (containerRect.width === 0 || containerRect.height === 0) return;

    const measuredPoints: Point2D[] = [];
    for (let i = 0; i < milestones.length; i += 1) {
      const nodeEl = nodeRefs.current[i];
      if (!nodeEl) continue;
      const rect = nodeEl.getBoundingClientRect();
      measuredPoints.push({
        x: rect.left - containerRect.left + rect.width / 2,
        y: rect.top - containerRect.top + rect.height / 2,
      });
    }

    if (measuredPoints.length === milestones.length) {
      const pathD = buildWindingCubicPath(measuredPoints);
      setGeometry({
        width: containerRect.width,
        height: containerRect.height,
        pathD,
        points: measuredPoints,
      });

      const first = measuredPoints[0];
      if (first && beaconOpacity.get() === 0) {
        beaconX.set(first.x);
        beaconY.set(first.y);
      }
    }
  }, [beaconOpacity, beaconX, beaconY, milestones.length]);

  useEffect(() => {
    const container = trackContainerRef.current;
    if (!container) return;

    const frameId = window.requestAnimationFrame(measureGeometry);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        measureGeometry();
      });
      observer.observe(container);
    }

    window.addEventListener("resize", measureGeometry);
    return () => {
      window.cancelAnimationFrame(frameId);
      observer?.disconnect();
      window.removeEventListener("resize", measureGeometry);
    };
  }, [measureGeometry]);

  // Sync traveling roast beacon & discrete milestone active index from physics-smoothed scroll progress
  const updateFromProgress = useCallback(
    (progress: number) => {
      const clamped = Math.max(0, Math.min(1, progress));

      const pathEl = pathRef.current;
      if (pathEl && geometry) {
        const totalLength = pathEl.getTotalLength();
        if (totalLength > 0) {
          const pt = pathEl.getPointAtLength(clamped * totalLength);
          beaconX.set(pt.x);
          beaconY.set(pt.y);
          beaconOpacity.set(clamped > 0.005 && clamped < 0.995 ? 1 : 0);
        }
      }

      let nextReached = 1;
      for (let i = 0; i < thresholds.length; i += 1) {
        if (clamped >= thresholds[i] - 0.04) {
          nextReached = i + 1;
        }
      }

      setReachedCount((prev) => (prev === nextReached ? prev : nextReached));
      setActiveIndex((prev) => {
        const candidate = Math.max(0, nextReached - 1);
        return prev === candidate ? prev : candidate;
      });
    },
    [beaconOpacity, beaconX, beaconY, geometry, thresholds],
  );

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (!prefersReducedMotion) {
      updateFromProgress(latest);
    }
  });

  useEffect(() => {
    if (prefersReducedMotion || !geometry) {
      return;
    }
    const pathEl = pathRef.current;
    if (!pathEl) return;
    const totalLength = pathEl.getTotalLength();
    if (totalLength <= 0) return;
    const clamped = Math.max(0, Math.min(1, smoothProgress.get()));
    const pt = pathEl.getPointAtLength(clamped * totalLength);
    beaconX.set(pt.x);
    beaconY.set(pt.y);
    beaconOpacity.set(clamped > 0.005 && clamped < 0.995 ? 1 : 0);
  }, [beaconOpacity, beaconX, beaconY, geometry, prefersReducedMotion, smoothProgress]);

  const handleJumpToYear = (index: number) => {
    setActiveIndex(index);
    const targetRow = rowRefs.current[index];
    if (targetRow) {
      targetRow.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "center",
      });
    }
  };

  return (
    <section
      aria-labelledby="brand-journey-heading"
      className="border-t border-surface-border bg-surface py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Centered Editorial Heading & Subtitle */}
        <EditorialReveal className="mx-auto max-w-2xl text-center">
          <h2
            id="brand-journey-heading"
            className="text-balance text-2xl font-bold tracking-[-0.025em] text-copy-primary sm:text-3xl lg:text-[2.25rem]"
          >
            {journey.heading}
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {journey.subtitle}
          </p>
        </EditorialReveal>

        {/* Interactive Year Quick-Jump Rail */}
        <EditorialReveal delay={0.06} className="mt-8 flex justify-center">
          <div
            role="navigation"
            aria-label={journey.yearNavAriaLabel}
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-surface-border bg-base p-1.5 shadow-[0_10px_26px_-18px_color-mix(in_srgb,var(--color-copy-primary)_20%,transparent)]"
          >
            {milestones.map((milestone, index) => {
              const isCurrent = activeIndex === index;
              const isReached = prefersReducedMotion || index < reachedCount;

              return (
                <button
                  key={milestone.id}
                  type="button"
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => handleJumpToYear(index)}
                  className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:px-4 ${
                    isCurrent
                      ? "text-brand-foreground"
                      : isReached
                        ? "text-brand hover:text-brand-hover"
                        : "text-copy-muted hover:text-copy-primary"
                  }`}
                >
                  {isCurrent ? (
                    <motion.span
                      layoutId="about-journey-year-pill"
                      aria-hidden="true"
                      transition={{
                        duration: prefersReducedMotion ? 0.01 : 0.28,
                        ease: ROASTERY_EASE,
                      }}
                      className="absolute inset-0 rounded-full bg-brand"
                    />
                  ) : null}
                  <span className="relative z-10 whitespace-nowrap">
                    {milestone.year}
                  </span>
                </button>
              );
            })}
          </div>
        </EditorialReveal>

        {/* Vertical S-Curve Winding Path Stage */}
        <div
          ref={trackContainerRef}
          className="relative mt-14 sm:mt-16 lg:mt-20"
        >
          {/* SVG Winding S-Curve Layer (Measured live to intersect every node vertex) */}
          {geometry ? (
            <svg
              aria-hidden="true"
              width={geometry.width}
              height={geometry.height}
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              className="pointer-events-none absolute inset-0 z-0 overflow-visible"
            >
              {/* Blueprint Dashed Winding Track */}
              <path
                d={geometry.pathD}
                fill="none"
                stroke="var(--color-surface-border)"
                strokeWidth="2.5"
                strokeDasharray="6 7"
                strokeLinecap="round"
              />

              {/* Subtle Soft Copper Glow Trail */}
              <motion.path
                d={geometry.pathD}
                fill="none"
                stroke="var(--color-accent)"
                strokeOpacity="0.16"
                strokeWidth="10"
                strokeLinecap="round"
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothProgress,
                }}
              />

              {/* Primary Drawn Roasted-Copper Winding Path */}
              <motion.path
                ref={pathRef}
                d={geometry.pathD}
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth="3.5"
                strokeLinecap="round"
                style={{
                  pathLength: prefersReducedMotion ? 1 : smoothProgress,
                }}
              />

              {/* Traveling Roast Beacon Riding the Active Leading Tip */}
              {!prefersReducedMotion ? (
                <motion.g
                  style={{
                    x: beaconX,
                    y: beaconY,
                    opacity: beaconOpacity,
                  }}
                >
                  <circle
                    r="11"
                    fill="var(--color-accent)"
                    fillOpacity="0.22"
                  />
                  <circle
                    r="5.5"
                    fill="var(--color-accent)"
                    stroke="var(--color-surface)"
                    strokeWidth="2.25"
                  />
                </motion.g>
              ) : null}
            </svg>
          ) : null}

          {/* Alternating Milestone Rows (Desktop S-Curve / Mobile Left-Rail Wave) */}
          <ol className="relative z-10 space-y-10 sm:space-y-12 lg:space-y-14">
            {milestones.map((milestone, index) => {
              const Icon = MILESTONE_ICONS[milestone.icon] ?? Flame;
              const isLeftCard = index % 2 === 0;
              const isReached = prefersReducedMotion || index < reachedCount;
              const isCurrent = activeIndex === index;

              return (
                <li
                  key={milestone.id}
                  ref={(node) => {
                    rowRefs.current[index] = node;
                  }}
                  className="grid grid-cols-[52px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-6 lg:grid-cols-12 lg:gap-6"
                >
                  {/* Desktop Opposite-Side Architectural Year Display (Hidden on mobile) */}
                  <div
                    className={`hidden lg:flex lg:col-span-5 lg:flex-col ${
                      isLeftCard
                        ? "lg:order-3 lg:items-start lg:pl-6 lg:text-left"
                        : "lg:order-1 lg:items-end lg:pr-6 lg:text-right"
                    }`}
                  >
                    <span
                      className={`font-bold leading-none tracking-[-0.04em] tabular-nums transition-colors duration-300 text-4xl xl:text-[3.25rem] ${
                        isCurrent
                          ? "text-brand"
                          : isReached
                            ? "text-brand/55"
                            : "text-surface-border"
                      }`}
                    >
                      {milestone.year}
                    </span>
                    <span
                      className={`mt-2 text-xs font-semibold tracking-[0.04em] uppercase transition-colors duration-300 ${
                        isCurrent
                          ? "text-accent"
                          : isReached
                            ? "text-copy-muted"
                            : "text-copy-muted/65"
                      }`}
                    >
                      {milestone.phase}
                    </span>
                  </div>

                  {/* Winding Path Vertex Node (Desktop swings Left ↔ Right across col-span-2; Mobile gentle left wave) */}
                  <div
                    className={`col-start-1 row-start-1 flex items-center lg:order-2 lg:col-span-2 lg:col-start-auto lg:row-start-auto ${
                      isLeftCard
                        ? "justify-start pl-1 lg:justify-start lg:pl-3"
                        : "justify-end pr-1 lg:justify-end lg:pr-3"
                    }`}
                  >
                    <button
                      ref={(node) => {
                        nodeRefs.current[index] = node;
                      }}
                      type="button"
                      onClick={() => handleJumpToYear(index)}
                      aria-label={`${milestone.year} — ${milestone.title}`}
                      className={`group relative flex size-10 cursor-pointer items-center justify-center rounded-full border-2 transition-[background-color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:size-11 ${
                        isCurrent
                          ? "scale-110 border-accent bg-brand text-brand-foreground shadow-[0_10px_24px_-8px_color-mix(in_srgb,var(--color-accent)_55%,transparent)]"
                          : isReached
                            ? "border-accent bg-accent-dim text-brand hover:scale-105"
                            : "border-surface-border bg-surface text-copy-muted hover:border-brand/45 hover:text-brand"
                      }`}
                    >
                      {/* Subtle Breathing Halo Ring on Active Node (Pauses on hidden tab & reduced-motion) */}
                      {isCurrent && !prefersReducedMotion && isTabVisible ? (
                        <motion.span
                          aria-hidden="true"
                          className="pointer-events-none absolute -inset-1.5 rounded-full border border-accent/55"
                          initial={{ opacity: 0.7, scale: 0.95 }}
                          animate={{
                            opacity: [0.75, 0.15, 0.75],
                            scale: [0.98, 1.18, 0.98],
                          }}
                          transition={{
                            duration: 2.6,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        />
                      ) : null}

                      <Icon
                        className="size-4 sm:size-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Milestone Story Card */}
                  <motion.div
                    initial={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : {
                            opacity: 0,
                            x: isLeftCard ? -16 : 16,
                            y: 10,
                          }
                    }
                    whileInView={{
                      opacity: 1,
                      x: 0,
                      y: 0,
                    }}
                    viewport={ROASTERY_VIEWPORT}
                    transition={{
                      duration: prefersReducedMotion ? 0.01 : 0.48,
                      ease: ROASTERY_EASE,
                    }}
                    className={`col-start-2 row-start-1 lg:col-span-5 lg:col-start-auto lg:row-start-auto ${
                      isLeftCard ? "lg:order-1" : "lg:order-3"
                    }`}
                  >
                    <article
                      onMouseEnter={() => setActiveIndex(index)}
                      className={`group rounded-2xl border p-5 transition-[border-color,background-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-6 ${
                        isCurrent
                          ? "border-accent/55 bg-base shadow-[0_18px_38px_-22px_color-mix(in_srgb,var(--color-brand)_26%,transparent),0_8px_18px_-12px_color-mix(in_srgb,var(--color-accent)_22%,transparent)]"
                          : isReached
                            ? "border-surface-border bg-base/85 hover:-translate-y-0.5 hover:border-brand/40 hover:bg-base"
                            : "border-surface-border/80 bg-base/60 hover:-translate-y-0.5 hover:border-brand/35 hover:bg-base"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-full bg-accent-dim px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-brand">
                          {milestone.phase}
                        </span>

                        <span className="rounded-full border border-surface-border bg-surface px-2.5 py-0.5 font-mono text-xs font-bold text-brand tabular-nums lg:hidden">
                          {milestone.year}
                        </span>
                      </div>

                      <h3 className="mt-3.5 text-lg font-bold leading-snug tracking-[-0.015em] text-copy-primary">
                        {milestone.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                        {milestone.description}
                      </p>
                    </article>
                  </motion.div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
