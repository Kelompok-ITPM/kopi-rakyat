"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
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

const emptySubscribe = () => () => {};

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
  // Hydration-safe reduced motion (matches commit a2c59f3): server & initial client render stay identical
  const hasMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const rawReducedMotion = useReducedMotion();
  const isReducedMotion = hasMounted && Boolean(rawReducedMotion);

  const { milestones } = journey;

  const trackContainerRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const nodeRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const rowRefs = useRef<Array<HTMLLIElement | null>>([]);
  const lockedJumpIndexRef = useRef<number | null>(null);
  const jumpUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  const clearJumpLock = useCallback(() => {
    lockedJumpIndexRef.current = null;
    if (jumpUnlockTimerRef.current) {
      clearTimeout(jumpUnlockTimerRef.current);
      jumpUnlockTimerRef.current = null;
    }
  }, []);

  // Release jump lock immediately when user manually scrolls via wheel, touch, or keyboard
  useEffect(() => {
    const handleManualScroll = () => {
      if (lockedJumpIndexRef.current !== null) {
        clearJumpLock();
      }
    };

    const handleKeyScroll = (event: KeyboardEvent) => {
      if (
        lockedJumpIndexRef.current !== null &&
        (event.key === "ArrowDown" ||
          event.key === "ArrowUp" ||
          event.key === "PageDown" ||
          event.key === "PageUp" ||
          event.key === "Home" ||
          event.key === "End" ||
          event.key === " ")
      ) {
        clearJumpLock();
      }
    };

    window.addEventListener("wheel", handleManualScroll, { passive: true });
    window.addEventListener("touchmove", handleManualScroll, { passive: true });
    window.addEventListener("keydown", handleKeyScroll);

    return () => {
      window.removeEventListener("wheel", handleManualScroll);
      window.removeEventListener("touchmove", handleManualScroll);
      window.removeEventListener("keydown", handleKeyScroll);
      clearJumpLock();
    };
  }, [clearJumpLock]);

  // Pause ambient active node pulse when browser tab is hidden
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

  // Sync traveling roast beacon along the physics-smoothed S-curve
  const updateBeaconFromProgress = useCallback(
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
    },
    [beaconOpacity, beaconX, beaconY, geometry],
  );

  // Align active year pill to the milestone currently seated right below the sticky rail
  const syncActiveRowFromViewport = useCallback(() => {
    if (lockedJumpIndexRef.current !== null || milestones.length === 0) {
      return;
    }

    // Matches scroll-mt-36 (144px mobile) / md:scroll-mt-40 (160px desktop) plus reading buffer
    const readingAnchorY = window.innerWidth >= 768 ? 196 : 172;
    const trackEl = trackContainerRef.current;

    let nextActive = 0;
    if (trackEl && trackEl.getBoundingClientRect().bottom <= readingAnchorY + 80) {
      nextActive = milestones.length - 1;
    } else {
      for (let i = 0; i < milestones.length; i += 1) {
        const rowEl = rowRefs.current[i];
        if (!rowEl) continue;
        if (rowEl.getBoundingClientRect().top <= readingAnchorY) {
          nextActive = i;
        }
      }
    }

    const nextReached = nextActive + 1;
    setReachedCount((prev) => (prev === nextReached ? prev : nextReached));
    setActiveIndex((prev) => (prev === nextActive ? prev : nextActive));
  }, [milestones.length]);

  useMotionValueEvent(smoothProgress, "change", (latest) => {
    if (!isReducedMotion) {
      updateBeaconFromProgress(latest);
    }
  });

  useMotionValueEvent(scrollYProgress, "change", () => {
    syncActiveRowFromViewport();
  });

  useEffect(() => {
    const frameId = window.requestAnimationFrame(syncActiveRowFromViewport);
    return () => window.cancelAnimationFrame(frameId);
  }, [syncActiveRowFromViewport]);

  useEffect(() => {
    if (isReducedMotion || !geometry) {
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
  }, [
    beaconOpacity,
    beaconX,
    beaconY,
    geometry,
    isReducedMotion,
    smoothProgress,
  ]);

  const handleJumpToYear = (index: number) => {
    clearJumpLock();
    lockedJumpIndexRef.current = index;
    setActiveIndex(index);
    setReachedCount(index + 1);

    const targetRow = rowRefs.current[index];
    if (targetRow) {
      targetRow.scrollIntoView({
        behavior: isReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }

    // Release jump lock after smooth scroll settles (manual wheel/touch/key unlocks immediately)
    jumpUnlockTimerRef.current = setTimeout(() => {
      lockedJumpIndexRef.current = null;
      jumpUnlockTimerRef.current = null;
    }, isReducedMotion ? 120 : 1200);
  };

  return (
    <section
      aria-labelledby="brand-journey-heading"
      className="border-t border-surface-border bg-surface py-16 sm:py-20 lg:py-24"
    >
      {/* Centered Editorial Heading & Subtitle */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <EditorialReveal className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
            {journey.eyebrow}
          </p>
          <h2
            id="brand-journey-heading"
            className="mt-2.5 text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
          >
            {journey.heading}
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {journey.subtitle}
          </p>
        </EditorialReveal>
      </div>

      {/* Full-Bleed Sticky Year Quick-Jump Rail (SOLID bg-surface/98, ZERO backdrop-filter) */}
      <div className="sticky top-[calc(4rem+var(--kr-announcement-h,0px))] z-20 mt-8 border-y border-surface-border bg-surface/98 py-2.5 md:top-[calc(5rem+var(--kr-announcement-h,0px))]">
        <div className="mx-auto flex max-w-6xl justify-start px-4 sm:justify-center sm:px-6 lg:px-8">
          <nav
            aria-label={journey.yearNavAriaLabel}
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-surface-border bg-base p-1"
          >
            {milestones.map((milestone, index) => {
              const isCurrent = activeIndex === index;
              const isReached = isReducedMotion || index < reachedCount;

              return (
                <button
                  key={milestone.id}
                  type="button"
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => handleJumpToYear(index)}
                  className={`relative inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center rounded-full px-3.5 font-mono text-xs font-semibold tabular-nums transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base sm:min-h-9 sm:px-4 ${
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
                        duration: isReducedMotion ? 0.01 : 0.28,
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
          </nav>
        </div>
      </div>

      {/* Vertical S-Curve Winding Path Stage */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div
          ref={trackContainerRef}
          className="relative mt-12 sm:mt-14 lg:mt-16"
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
                  pathLength: isReducedMotion ? 1 : smoothProgress,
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
                  pathLength: isReducedMotion ? 1 : smoothProgress,
                }}
              />

              {/* Traveling Roast Beacon Riding the Active Leading Tip */}
              {!isReducedMotion ? (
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
              const isReached = isReducedMotion || index < reachedCount;
              const isCurrent = activeIndex === index;

              return (
                <li
                  key={milestone.id}
                  ref={(node) => {
                    rowRefs.current[index] = node;
                  }}
                  className="grid scroll-mt-[calc(9rem+var(--kr-announcement-h,0px))] grid-cols-[56px_minmax(0,1fr)] items-center gap-4 sm:grid-cols-[64px_minmax(0,1fr)] sm:gap-6 md:scroll-mt-[calc(10rem+var(--kr-announcement-h,0px))] lg:grid-cols-12 lg:gap-6"
                >
                  {/* Desktop Opposite-Side Architectural Year Display (aria-hidden to avoid SR duplication) */}
                  <div
                    aria-hidden="true"
                    className={`hidden lg:col-span-5 lg:flex lg:flex-col ${
                      isLeftCard
                        ? "lg:order-3 lg:items-start lg:pl-6 lg:text-left"
                        : "lg:order-1 lg:items-end lg:pr-6 lg:text-right"
                    }`}
                  >
                    <span
                      className={`font-display text-4xl font-semibold leading-none tracking-[-0.03em] tabular-nums transition-colors duration-300 xl:text-[3.25rem] ${
                        isCurrent
                          ? "text-brand"
                          : isReached
                            ? "text-brand/75"
                            : "text-copy-muted/75"
                      }`}
                    >
                      {milestone.year}
                    </span>
                    <span
                      className={`mt-2 text-xs font-semibold uppercase tracking-[0.04em] transition-colors duration-300 ${
                        isCurrent ? "text-brand" : "text-copy-muted"
                      }`}
                    >
                      {milestone.phase}
                    </span>
                  </div>

                  {/* Winding Path Vertex Node (44x44px size-11 across all viewports) */}
                  <div
                    className={`col-start-1 row-start-1 flex items-center lg:order-2 lg:col-span-2 lg:col-start-auto lg:row-start-auto ${
                      isLeftCard
                        ? "justify-start pl-0.5 lg:justify-start lg:pl-3"
                        : "justify-end pr-0.5 lg:justify-end lg:pr-3"
                    }`}
                  >
                    <button
                      ref={(node) => {
                        nodeRefs.current[index] = node;
                      }}
                      type="button"
                      onClick={() => handleJumpToYear(index)}
                      aria-label={`${milestone.year} — ${milestone.title}`}
                      className={`group relative flex size-11 cursor-pointer items-center justify-center rounded-full border-2 transition-[background-color,border-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                        isCurrent
                          ? "scale-105 border-accent bg-brand text-brand-foreground shadow-[0_10px_24px_-8px_color-mix(in_srgb,var(--color-accent)_55%,transparent)]"
                          : isReached
                            ? "border-accent bg-accent-dim text-brand hover:scale-105"
                            : "border-surface-border bg-surface text-copy-muted hover:border-brand/45 hover:text-brand"
                      }`}
                    >
                      {/* Subtle Breathing Halo Ring on Active Node (Pauses on hidden tab & reduced-motion) */}
                      {isCurrent && !isReducedMotion && isTabVisible ? (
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
                        className="size-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  {/* Milestone Story Card */}
                  <motion.div
                    initial={
                      isReducedMotion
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
                      duration: isReducedMotion ? 0.01 : 0.48,
                      ease: ROASTERY_EASE,
                    }}
                    className={`col-start-2 row-start-1 lg:col-span-5 lg:col-start-auto lg:row-start-auto ${
                      isLeftCard ? "lg:order-1" : "lg:order-3"
                    }`}
                  >
                    <article
                      onMouseEnter={() => {
                        if (lockedJumpIndexRef.current === null) {
                          setActiveIndex(index);
                        }
                      }}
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

                      <h3 className="mt-3.5 font-display text-lg font-semibold leading-snug tracking-[-0.015em] text-copy-primary sm:text-xl">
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
