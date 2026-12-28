"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import {
  ArrowRight,
  Flame,
  PackageCheck,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP);
}

export interface StoryHotspotCoord {
  readonly x: number;
  readonly y: number;
}

export interface StoryActConfig {
  readonly number: "01" | "02" | "03";
  readonly imageSrc: string;
  readonly depthPropSrc: string;
  readonly icon: LucideIcon;
  readonly hotspots: readonly [StoryHotspotCoord, StoryHotspotCoord];
}

export const STORY_ACTS_CONFIG: readonly StoryActConfig[] = [
  {
    number: "01",
    imageSrc: "/images/home-scroll/hands-farmer.jpg",
    depthPropSrc: "/images/home-scroll/story-depth-cherry.png",
    icon: Sprout,
    hotspots: [
      // Ripe red coffee cherry harvest pile on woven bamboo tray
      { x: 64, y: 68 },
      // Clean woven bamboo raised drying mat (para-para) upper-right
      { x: 78, y: 46 },
    ],
  },
  {
    number: "02",
    imageSrc: "/images/home-scroll/hands-roaster.jpg",
    depthPropSrc: "/images/home-scroll/story-depth-scoop.png",
    icon: Flame,
    hotspots: [
      // Cast-iron Malang drum roaster faceplate & dials upper-right
      { x: 76, y: 31 },
      // Freshly roasted beans cooling tray beneath sample trier
      { x: 56, y: 76 },
    ],
  },
  {
    number: "03",
    imageSrc: "/images/home-scroll/hands-packing.jpg",
    depthPropSrc: "/images/home-scroll/story-depth-grounds.png",
    icon: PackageCheck,
    hotspots: [
      // Ceramic dish of freshly ground coffee & dosing scoop right
      { x: 82, y: 67 },
      // Sealed kraft coffee pouch center-left below hands
      { x: 47, y: 58 },
    ],
  },
] as const;

export interface SpecialPillarConfig {
  readonly imageSrc: string;
  readonly icon: LucideIcon;
}

export const SPECIAL_PILLARS_CONFIG: readonly SpecialPillarConfig[] = [
  {
    imageSrc: "/images/home-scroll/hands-farmer.jpg",
    icon: Sprout,
  },
  {
    imageSrc: "/images/home-scroll/hands-roaster.jpg",
    icon: Flame,
  },
  {
    imageSrc: "/images/about/about-cupping-grinds.jpg",
    icon: SlidersHorizontal,
  },
  {
    imageSrc: "/images/home-scroll/cup-pour.jpg",
    icon: ShieldCheck,
  },
] as const;

// ---------------------------------------------------------------------------
// Hydration-safe media query hooks (SSR snapshot = false)
// ---------------------------------------------------------------------------

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotion,
    () => false,
  );
}

function subscribeFinePointer(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }
  const media = window.matchMedia("(pointer: fine)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getFinePointer(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  return window.matchMedia("(pointer: fine)").matches;
}

export function useFinePointer(): boolean {
  return useSyncExternalStore(
    subscribeFinePointer,
    getFinePointer,
    () => false,
  );
}

// ---------------------------------------------------------------------------
// Bounded image preloader (never fetches 4K candidates)
// ---------------------------------------------------------------------------

export function pickBoundedPreloadUrl(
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
      candidates.find((c) => c.width >= 640 && c.width <= maxWidth) ??
      [...candidates].reverse().find((c) => c.width <= maxWidth) ??
      candidates[0];

    if (ideal?.url) {
      return ideal.url;
    }
  }

  return fallbackSrc ?? null;
}

export function useBoundedImagePreload(
  sources: readonly string[],
  activeIndex: number,
  sizes: string,
): void {
  useEffect(() => {
    if (sources.length <= 1 || typeof window === "undefined") return;
    const nextSrc = sources[(activeIndex + 1) % sources.length];
    if (!nextSrc) return;

    const { props } = getImageProps({
      alt: "",
      width: 960,
      height: 720,
      sizes,
      quality: 80,
      src: nextSrc,
    });

    const nextUrl = pickBoundedPreloadUrl(props.srcSet, props.src, 1080);
    if (nextUrl) {
      const preloader = new window.Image();
      preloader.src = nextUrl;
    }
  }, [activeIndex, sizes, sources]);
}

// ---------------------------------------------------------------------------
// Magnetic CTA Wrapper (fine-pointer desktop only, context-safe GSAP cleanup)
// ---------------------------------------------------------------------------

export function MagneticCtaWrapper({
  children,
  enabled,
  className,
}: {
  children: ReactNode;
  enabled: boolean;
  className?: string;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const quickToRef = useRef<{
    x: gsap.QuickToFunc;
    y: gsap.QuickToFunc;
  } | null>(null);

  useGSAP(
    () => {
      const node = wrapperRef.current;
      if (!enabled || !node) {
        quickToRef.current = null;
        return;
      }

      quickToRef.current = {
        x: gsap.quickTo(node, "x", { duration: 0.45, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: 0.45, ease: "power3.out" }),
      };
    },
    { scope: wrapperRef, dependencies: [enabled], revertOnUpdate: true },
  );

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rig = quickToRef.current;
    const node = wrapperRef.current;
    if (!rig || !node) return;
    const rect = node.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    rig.x(Math.max(-14, Math.min(14, dx * 0.24)));
    rig.y(Math.max(-10, Math.min(10, dy * 0.3)));
  };

  const handlePointerLeave = () => {
    const rig = quickToRef.current;
    if (!rig) return;
    rig.x(0);
    rig.y(0);
  };

  return (
    <div
      ref={wrapperRef}
      onPointerMove={enabled ? handlePointerMove : undefined}
      onPointerLeave={enabled ? handlePointerLeave : undefined}
      className={cn("inline-block", className)}
    >
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Topographic Contour Route SVG (Dampit -> Malang -> Cangkir, < 3KB inline)
// ---------------------------------------------------------------------------

interface StoryContourRouteSvgProps {
  tone: "dark" | "cream";
  activeAct: number;
  labels: readonly [string, string, string];
  ariaLabel: string;
  /** Optional ref controlled by GSAP quickSetter("strokeDashoffset") with pathLength=100 */
  activePathRef?: RefObject<SVGPathElement | null>;
  /** Static progress [0..1] for mobile, intro teaser, or reduced-motion */
  staticProgress?: number;
  decorative?: boolean;
  className?: string;
}

const ROUTE_NODE_COORDS = [
  { cx: 24, cy: 17, num: "01" },
  { cx: 180, cy: 31, num: "02" },
  { cx: 336, cy: 20, num: "03" },
] as const;

export function StoryContourRouteSvg({
  tone,
  activeAct,
  labels,
  ariaLabel,
  activePathRef,
  staticProgress,
  decorative = false,
  className,
}: StoryContourRouteSvgProps) {
  const isCream = tone === "cream";
  const clampedStatic =
    staticProgress !== undefined
      ? Math.max(0, Math.min(1, staticProgress))
      : undefined;
  const dashOffset =
    clampedStatic !== undefined ? (1 - clampedStatic) * 100 : undefined;

  return (
    <div
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : ariaLabel}
      aria-hidden={decorative || undefined}
      className={cn("w-full", className)}
    >
      <svg
        viewBox="0 0 360 46"
        fill="none"
        focusable="false"
        aria-hidden="true"
        className="h-9 w-full overflow-visible sm:h-10"
      >
        {/* Subtle highland topographic contour arc */}
        <path
          d="M 10 34 C 74 10, 128 42, 184 22 C 242 2, 294 38, 350 26"
          stroke={
            isCream
              ? "var(--color-surface-border)"
              : "var(--color-studio-border)"
          }
          strokeWidth="1"
          strokeDasharray="3 4"
        />

        {/* Base route track (Dampit -> Malang -> Cangkir) */}
        <path
          d="M 24 17 C 88 17, 122 35, 180 31 C 238 27, 274 15, 336 20"
          stroke={
            isCream
              ? "var(--color-surface-border)"
              : "var(--color-studio-border-strong)"
          }
          strokeWidth="1.75"
          strokeLinecap="round"
        />

        {/* Progressive copper craft line */}
        <path
          ref={activePathRef}
          d="M 24 17 C 88 17, 122 35, 180 31 C 238 27, 274 15, 336 20"
          pathLength={100}
          stroke="var(--color-accent)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeDasharray="100"
          strokeDashoffset={dashOffset ?? 100}
          className={
            clampedStatic !== undefined
              ? "transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
              : undefined
          }
        />

        {/* 3 Stage Milestone Nodes */}
        {ROUTE_NODE_COORDS.map((node, index) => {
          const isCurrent = index === activeAct;
          const isReached = index <= activeAct;

          return (
            <g key={node.num}>
              {isCurrent ? (
                <circle
                  cx={node.cx}
                  cy={node.cy}
                  r="8"
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="1.25"
                  opacity="0.55"
                />
              ) : null}
              <circle
                cx={node.cx}
                cy={node.cy}
                r={isCurrent ? 4.5 : 3.5}
                fill={
                  isReached
                    ? isCream
                      ? "var(--color-brand)"
                      : "var(--color-base)"
                    : isCream
                      ? "var(--color-surface)"
                      : "var(--color-studio)"
                }
                stroke={
                  isReached
                    ? "var(--color-accent)"
                    : isCream
                      ? "var(--color-surface-border)"
                      : "var(--color-studio-border-strong)"
                }
                strokeWidth="1.75"
              />
            </g>
          );
        })}
      </svg>

      {/* Accessible crisp labels aligned to Dampit · Malang · Cangkir */}
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.04em]">
        {labels.map((label, index) => {
          const isCurrent = index === activeAct;
          const isCompleted = index < activeAct;

          return (
            <span
              key={label}
              className={cn(
                "inline-flex items-center gap-1 transition-colors duration-200",
                index === 1 && "justify-center text-center",
                index === 2 && "justify-end text-right",
                isCream
                  ? isCurrent
                    ? "font-semibold text-brand"
                    : isCompleted
                      ? "text-copy-primary"
                      : "text-copy-muted"
                  : isCurrent
                    ? "font-semibold text-studio-foreground"
                    : isCompleted
                      ? "text-accent-dim"
                      : "text-studio-muted",
              )}
            >
              <span className="font-mono text-[10px] opacity-80 tabular-nums">
                {ROUTE_NODE_COORDS[index]?.num}
              </span>
              <span>{label}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Editorial Photo Frame + Interactive Craft Hotspots + Solid Craft Note Panel
// ---------------------------------------------------------------------------

interface StoryPhotoStageCardProps {
  tone: "dark" | "cream";
  activeAct: number;
  prevAct: number;
  selectedHotspot: number;
  onSelectHotspot: (hotspotIndex: number) => void;
  roles: Dictionary["landing"]["hands"]["roles"];
  storyCurtainCopy: Dictionary["landing"]["storyCurtain"];
  sizes: string;
  decorative?: boolean;
  singleActIndex?: number;
  className?: string;
}

export function StoryPhotoWithHotspots({
  tone,
  activeAct,
  prevAct,
  selectedHotspot,
  onSelectHotspot,
  roles,
  storyCurtainCopy,
  sizes,
  decorative = false,
  singleActIndex,
  className,
}: StoryPhotoStageCardProps) {
  const isCream = tone === "cream";
  const displayAct = singleActIndex ?? activeAct;
  const actConfig = STORY_ACTS_CONFIG[displayAct] ?? STORY_ACTS_CONFIG[0];
  const hotspotsCopy =
    storyCurtainCopy.actHotspots[displayAct] ?? storyCurtainCopy.actHotspots[0];

  return (
    <div
      className={cn(
        "relative aspect-[4/3] w-full overflow-hidden rounded-3xl border",
        isCream
          ? "border-surface-border bg-surface"
          : "border-studio-border bg-studio-elevated",
        className,
      )}
    >
      {singleActIndex !== undefined ? (
        <Image
          src={actConfig.imageSrc}
          alt={roles[displayAct]?.imageAlt ?? ""}
          fill
          sizes={sizes}
          quality={82}
          draggable={false}
          className="select-none object-cover object-center"
        />
      ) : (
        STORY_ACTS_CONFIG.map((act, index) => {
          const isCurrent = index === activeAct;
          const isPrevious = index === prevAct && prevAct !== activeAct;
          const role = roles[index];

          return (
            <div
              key={act.number}
              data-act-photo={index}
              className={cn(
                "absolute inset-0",
                isCurrent
                  ? "visible z-20"
                  : isPrevious
                    ? "visible z-10"
                    : "invisible z-0",
              )}
            >
              <div
                data-act-photo-img={index}
                className="relative h-full w-full will-change-transform"
              >
                <Image
                  src={act.imageSrc}
                  alt={decorative ? "" : (role?.imageAlt ?? "")}
                  fill
                  sizes={sizes}
                  quality={82}
                  draggable={false}
                  className="select-none object-cover object-center"
                />
              </div>
            </div>
          );
        })
      )}

      {/* Subtle corner vignette strictly along edges for crisp hotspot visibility (no blur) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
        style={{
          background:
            "radial-gradient(100% 100% at 50% 50%, transparent 55%, color-mix(in oklab, var(--color-studio) 26%, transparent) 100%)",
        }}
      />

      {/* 2 Interactive Craft Hotspots (>= 44x44px touch targets) */}
      <div
        role={decorative ? undefined : "group"}
        aria-label={decorative ? undefined : storyCurtainCopy.hotspotsAriaLabel}
        className="pointer-events-none absolute inset-0 z-30"
      >
        {actConfig.hotspots.map((coord, hotspotIdx) => {
          const item = hotspotsCopy[hotspotIdx];
          if (!item) return null;
          const isSelected = selectedHotspot === hotspotIdx;

          const badgeClasses = cn(
            "relative flex size-8 items-center justify-center rounded-full border-2 font-mono text-xs font-bold tabular-nums transition-transform duration-200 ease-out",
            isCream
              ? isSelected
                ? "scale-110 border-surface bg-brand text-brand-foreground shadow-[0_6px_16px_-4px_color-mix(in_oklab,var(--color-copy-primary)_55%,transparent)]"
                : "border-brand bg-surface text-copy-primary shadow-[0_6px_16px_-4px_color-mix(in_oklab,var(--color-copy-primary)_45%,transparent)] group-hover/pin:scale-105"
              : isSelected
                ? "scale-110 border-accent bg-base text-copy-primary shadow-[0_6px_18px_-4px_color-mix(in_oklab,var(--color-studio)_90%,transparent)]"
                : "border-studio-foreground/90 bg-studio text-studio-foreground shadow-[0_6px_18px_-4px_color-mix(in_oklab,var(--color-studio)_85%,transparent)] group-hover/pin:scale-105",
          );

          const pulseRing = !isSelected ? (
            <span
              aria-hidden="true"
              className={cn(
                "kr-hotspot-pulse pointer-events-none absolute size-8 rounded-full border-2",
                isCream ? "border-surface" : "border-accent-dim",
              )}
            />
          ) : null;

          const positionStyle = {
            left: `${coord.x}%`,
            top: `${coord.y}%`,
          };

          if (decorative) {
            return (
              <span
                key={item.number}
                aria-hidden="true"
                style={positionStyle}
                className="pointer-events-none absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
              >
                {pulseRing}
                <span className={badgeClasses}>{item.number}</span>
              </span>
            );
          }

          return (
            <button
              key={item.number}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${storyCurtainCopy.hotspotPrefix} ${item.number}: ${item.title}`}
              onClick={() => onSelectHotspot(hotspotIdx)}
              style={positionStyle}
              className={cn(
                "group/pin pointer-events-auto absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                isCream
                  ? "focus-visible:ring-brand focus-visible:ring-offset-surface"
                  : "focus-visible:ring-studio-foreground focus-visible:ring-offset-studio",
              )}
            >
              {pulseRing}
              <span className={badgeClasses}>{item.number}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface StoryCraftNotePanelProps {
  tone: "dark" | "cream";
  actIndex: number;
  selectedHotspot: number;
  onSelectHotspot: (hotspotIndex: number) => void;
  storyCurtainCopy: Dictionary["landing"]["storyCurtain"];
  decorative?: boolean;
  mobileTouchTargets?: boolean;
  className?: string;
}

export function StoryCraftNotePanel({
  tone,
  actIndex,
  selectedHotspot,
  onSelectHotspot,
  storyCurtainCopy,
  decorative = false,
  mobileTouchTargets = false,
  className,
}: StoryCraftNotePanelProps) {
  const isCream = tone === "cream";
  const hotspots =
    storyCurtainCopy.actHotspots[actIndex] ?? storyCurtainCopy.actHotspots[0];
  const activeNote = hotspots[selectedHotspot] ?? hotspots[0];
  const actNumber = STORY_ACTS_CONFIG[actIndex]?.number ?? "01";

  return (
    <div
      aria-live={decorative ? undefined : "polite"}
      className={cn(
        "min-h-[88px] rounded-2xl border px-4 py-3",
        isCream
          ? "border-surface-border bg-surface text-copy-primary"
          : "border-studio-border-strong/70 bg-studio-elevated text-studio-foreground",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p
          className={cn(
            "font-mono text-[11px] font-semibold uppercase tracking-[0.1em] tabular-nums",
            isCream ? "text-brand" : "text-accent-dim",
          )}
        >
          {storyCurtainCopy.hotspotPrefix} {actNumber} · {activeNote.number}/2
        </p>

        <div className="flex items-center gap-1.5">
          {hotspots.map((spot, idx) => {
            const isSelected = idx === selectedHotspot;
            const pillClasses = cn(
              "inline-flex items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums transition-colors duration-150",
              mobileTouchTargets ? "min-h-11 min-w-11" : "min-h-9 min-w-9",
              isCream
                ? isSelected
                  ? "border-brand bg-brand text-brand-foreground"
                  : "border-surface-border bg-base text-copy-muted hover:border-brand/50 hover:text-copy-primary"
                : isSelected
                  ? "border-base bg-base text-copy-primary"
                  : "border-studio-border-strong bg-studio text-studio-muted hover:text-studio-foreground",
            );

            if (decorative) {
              return (
                <span key={spot.number} aria-hidden="true" className={pillClasses}>
                  {spot.number}
                </span>
              );
            }

            return (
              <button
                key={spot.number}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${storyCurtainCopy.hotspotPrefix} ${spot.number}: ${spot.title}`}
                onClick={() => onSelectHotspot(idx)}
                className={cn(
                  pillClasses,
                  "cursor-pointer touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  isCream
                    ? "focus-visible:ring-brand focus-visible:ring-offset-surface"
                    : "focus-visible:ring-studio-foreground focus-visible:ring-offset-studio",
                )}
              >
                {spot.number}
              </button>
            );
          })}
        </div>
      </div>

      <p
        className={cn(
          "mt-1 text-sm font-semibold leading-snug",
          isCream ? "text-copy-primary" : "text-studio-foreground",
        )}
      >
        {activeNote.title}
      </p>
      <p
        className={cn(
          "mt-0.5 text-xs leading-relaxed sm:text-[0.84rem]",
          isCream ? "text-copy-muted" : "text-studio-muted",
        )}
      >
        {activeNote.detail}
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Part 2 — 4 Pilar Keunggulan Open-Editorial Split Showcase (Zero Nested Cards)
// ---------------------------------------------------------------------------

interface SpecialPillarsShowcaseProps {
  aboutHref: string;
  specialCopy: Dictionary["landing"]["special"];
  staticAll?: boolean;
}

const PILLAR_IMAGE_SOURCES = SPECIAL_PILLARS_CONFIG.map((item) => item.imageSrc);

export function SpecialPillarsShowcase({
  aboutHref,
  specialCopy,
  staticAll = false,
}: SpecialPillarsShowcaseProps) {
  const [activePillar, setActivePillar] = useState(0);
  const isFinePointer = useFinePointer();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useBoundedImagePreload(
    PILLAR_IMAGE_SOURCES,
    activePillar,
    "(min-width: 1024px) 440px, 94vw",
  );

  const selectPillar = useCallback(
    (index: number, shouldFocus = false) => {
      const total = specialCopy.pillars.length;
      if (total === 0) return;
      const bounded = ((index % total) + total) % total;
      setActivePillar(bounded);
      if (shouldFocus) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [specialCopy.pillars.length],
  );

  const handlePillarKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      selectPillar(index + 1, true);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      selectPillar(index - 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      selectPillar(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      selectPillar(specialCopy.pillars.length - 1, true);
    }
  };

  const currentPillar =
    specialCopy.pillars[activePillar] ?? specialCopy.pillars[0];

  return (
    <div className="border-b border-surface-border bg-surface-muted py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 xl:pr-14">
        {/* Header + Prominent Magnetic CTA */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand tabular-nums">
              {specialCopy.eyebrow}
            </p>
            <h2 className="mt-2.5 text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary">
              {specialCopy.heading}
            </h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
              {specialCopy.intro}
            </p>
          </div>

          <div className="shrink-0">
            <MagneticCtaWrapper enabled={isFinePointer && !staticAll}>
              <Link
                href={aboutHref}
                className="group inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 ease-out hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
              >
                <span>{specialCopy.readStoryCta}</span>
                <ArrowRight
                  className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transform-none"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </MagneticCtaWrapper>
          </div>
        </div>

        {staticAll ? (
          /* Reduced-Motion Static Open-Editorial Grid: All 4 Pillars + 4 Photos Directly Readable */
          <div className="mt-12 grid grid-cols-1 gap-x-10 gap-y-12 border-t border-surface-border pt-10 md:grid-cols-2">
            {specialCopy.pillars.map((pillar, index) => {
              const config =
                SPECIAL_PILLARS_CONFIG[index] ?? SPECIAL_PILLARS_CONFIG[0];
              const Icon = config.icon;

              return (
                <article
                  key={pillar.number}
                  className="flex flex-col border-b border-surface-border pb-8"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-surface-border bg-surface">
                    <Image
                      src={config.imageSrc}
                      alt={pillar.imageAlt}
                      fill
                      sizes="(min-width: 768px) 46vw, 94vw"
                      quality={82}
                      className="object-cover object-center"
                    />
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-surface-border bg-surface text-brand">
                      <Icon
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-mono text-xs font-semibold text-brand tabular-nums">
                      {pillar.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-px bg-surface-border"
                    />
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-copy-muted">
                      {pillar.tag}
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-copy-primary">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                    {pillar.description}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-copy-muted">
                    {pillar.caption}
                  </p>
                </article>
              );
            })}
          </div>
        ) : (
          /* Interactive Open-Editorial Split Showcase (Desktop Split / Mobile Tap-to-Switch) */
          <div className="mt-12 grid grid-cols-1 items-start gap-8 border-t border-surface-border pt-10 lg:grid-cols-12 lg:gap-12">
            {/* Left (Desktop) / Top (Mobile): Active Craft Visual Frame */}
            <div className="lg:sticky lg:top-[calc(7rem+var(--kr-announcement-h,0px))] lg:col-span-5">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-surface-border bg-surface">
                {SPECIAL_PILLARS_CONFIG.map((config, index) => {
                  const pillar = specialCopy.pillars[index];
                  const isActive = index === activePillar;

                  return (
                    <div
                      key={config.imageSrc}
                      aria-hidden={!isActive || undefined}
                      className={cn(
                        "absolute inset-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                        isActive
                          ? "z-10 scale-100 opacity-100"
                          : "pointer-events-none z-0 scale-[1.03] opacity-0",
                      )}
                    >
                      <Image
                        src={config.imageSrc}
                        alt={pillar?.imageAlt ?? ""}
                        fill
                        sizes="(min-width: 1024px) 440px, 94vw"
                        quality={82}
                        className="object-cover object-center"
                      />
                    </div>
                  );
                })}
              </div>

              {/* Clean Open Editorial Caption Below Photo (AA+ contrast, zero blur overlay) */}
              {currentPillar ? (
                <div
                  aria-live="polite"
                  className="mt-4 border-t border-surface-border pt-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-display text-2xl font-semibold leading-none tracking-[-0.02em] text-brand tabular-nums">
                      {currentPillar.number}
                    </span>
                    <span
                      aria-hidden="true"
                      className="h-4 w-px bg-accent/60"
                    />
                    <span className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-brand">
                      {currentPillar.tag}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                    {currentPillar.caption}
                  </p>
                </div>
              ) : null}
            </div>

            {/* Right (Desktop) / Bottom (Mobile): 4 Open Hairline-Separated Pillar Rows */}
            <div
              role="tablist"
              aria-label={specialCopy.tablistAriaLabel}
              aria-orientation="vertical"
              className="divide-y divide-surface-border border-y border-surface-border lg:col-span-7"
            >
              {specialCopy.pillars.map((pillar, index) => {
                const config =
                  SPECIAL_PILLARS_CONFIG[index] ?? SPECIAL_PILLARS_CONFIG[0];
                const Icon = config.icon;
                const isActive = index === activePillar;

                return (
                  <button
                    key={pillar.number}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => selectPillar(index)}
                    onMouseEnter={() => {
                      if (isFinePointer) {
                        selectPillar(index);
                      }
                    }}
                    onKeyDown={(event) => handlePillarKeyDown(event, index)}
                    className="group relative flex min-h-11 w-full cursor-pointer items-start gap-4 py-5 pl-4 text-left transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted sm:gap-5 sm:py-6 sm:pl-5"
                  >
                    {/* Active copper vertical hairline indicator */}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute top-4 bottom-4 left-0 w-[3px] origin-top rounded-full bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                        isActive ? "scale-y-100" : "scale-y-0",
                      )}
                    />

                    {/* Circular Lucide Icon */}
                    <span
                      className={cn(
                        "mt-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ease-out",
                        isActive
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-surface-border bg-surface text-brand group-hover:border-brand/50 group-hover:bg-accent-dim",
                      )}
                    >
                      <Icon
                        className="size-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold tabular-nums transition-colors duration-150",
                            isActive ? "text-brand" : "text-copy-muted",
                          )}
                        >
                          {pillar.number}
                        </span>
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-copy-muted">
                          {pillar.tag}
                        </span>
                      </span>

                      <span
                        className={cn(
                          "mt-1 block font-display text-lg font-semibold leading-snug tracking-[-0.015em] transition-colors duration-150 sm:text-xl",
                          isActive
                            ? "text-copy-primary"
                            : "text-copy-primary/80 group-hover:text-copy-primary",
                        )}
                      >
                        {pillar.title}
                      </span>

                      <span className="mt-1.5 block text-sm leading-relaxed text-copy-muted">
                        {pillar.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
