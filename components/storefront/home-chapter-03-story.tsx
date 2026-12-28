"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  STORY_ACTS_CONFIG,
  SpecialPillarsShowcase,
  StoryContourRouteSvg,
  StoryCraftNotePanel,
  StoryPhotoWithHotspots,
  useBoundedImagePreload,
  useFinePointer,
  usePrefersReducedMotion,
} from "@/components/storefront/home-chapter-03-parts";
import {
  scrollHomeTo,
  setHomeDesktopCurtainCream,
  useDesktopCinematicMode,
} from "@/components/storefront/home-scroll-store";
import type { Dictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
}

export interface HomeChapter03StoryProps {
  aboutHref: string;
  storyCurtainCopy: Dictionary["landing"]["storyCurtain"];
  handsCopy: Dictionary["landing"]["hands"];
  specialCopy: Dictionary["landing"]["special"];
}

/**
 * Desktop runway timing (340vh track -> 240vh scrollable progress 0.00..1.00):
 * - 0.00..0.16: SplitText intro ("Dari Dampit ke Cangkir"), completely gone before 0.115
 * - 0.16..0.44: Act 01 (Hulu · Dampit — Studio Dark)
 * - 0.44..0.72: Act 02 (Sangrai · Malang — Studio Dark + warm radial ambient glow)
 * - 0.58..0.78: Synchronized dual clip-path curtain wipe (Studio Dark -> Warm Cream)
 * - 0.72..1.00: Act 03 (Giling & Kemas — Warm Cream)
 */
const INTRO_END = 0.16;
const CURTAIN_START = 0.58;
const CURTAIN_END = 0.78;
const NAVBAR_CREAM_INSET_THRESHOLD = 12;

const ACT_IMAGE_SOURCES = STORY_ACTS_CONFIG.map((act) => act.imageSrc);

interface ActTransitionState {
  active: number;
  prev: number;
}

interface StoryCurtainLayerProps {
  tone: "dark" | "cream";
  interactive: boolean;
  activeAct: number;
  prevAct: number;
  selectedHotspot: number;
  onSelectHotspot: (hotspotIdx: number) => void;
  onJumpToAct: (actIdx: number, focusTab?: boolean) => void;
  onTabKeyDown: (event: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  storyCurtainCopy: Dictionary["landing"]["storyCurtain"];
  handsCopy: Dictionary["landing"]["hands"];
  bodyRef?: RefObject<HTMLDivElement | null>;
  backdropRef?: RefObject<HTMLDivElement | null>;
  routePathRef: RefObject<SVGPathElement | null>;
  numeralTrackRef: RefObject<HTMLDivElement | null>;
  depthPointerRef: RefObject<HTMLDivElement | null>;
  depthScrollRef: RefObject<HTMLDivElement | null>;
  tabRefs?: RefObject<Array<HTMLButtonElement | null>>;
}

/**
 * Renders one full-stage tonal layer (Studio Dark or Warm Cream) with 100% identical geometry
 * so the synchronized clip-path curtain sweeps smoothly with zero text-contrast clashes.
 * Only the active layer exposes interactive controls, IDs, tablists, and live regions.
 */
function StoryCurtainLayer({
  tone,
  interactive,
  activeAct,
  prevAct,
  selectedHotspot,
  onSelectHotspot,
  onJumpToAct,
  onTabKeyDown,
  storyCurtainCopy,
  handsCopy,
  bodyRef,
  backdropRef,
  routePathRef,
  numeralTrackRef,
  depthPointerRef,
  depthScrollRef,
  tabRefs,
}: StoryCurtainLayerProps) {
  const isCream = tone === "cream";
  const activeRole = handsCopy.roles[activeAct] ?? handsCopy.roles[0];
  const activeActConfig = STORY_ACTS_CONFIG[activeAct] ?? STORY_ACTS_CONFIG[0];
  const ActiveIcon = activeActConfig.icon;
  const activeStageLabel =
    storyCurtainCopy.actStages[activeAct] ?? storyCurtainCopy.actStages[0];
  const activeHotspots =
    storyCurtainCopy.actHotspots[activeAct] ?? storyCurtainCopy.actHotspots[0];

  const HeadingTag = interactive ? "h2" : "p";

  return (
    <div
      aria-hidden={!interactive || undefined}
      inert={!interactive || undefined}
      className={cn(
        "relative flex h-full w-full flex-col overflow-hidden px-6 pt-[calc(5rem+var(--kr-announcement-h,0px))] pb-5 md:pt-[calc(6rem+var(--kr-announcement-h,0px))] md:pb-6 [@media(max-height:820px)]:pt-[calc(5.5rem+var(--kr-announcement-h,0px))] [@media(max-height:820px)]:pb-4 lg:px-10 xl:px-12",
        isCream
          ? "bg-surface-muted text-copy-primary"
          : "bg-studio text-studio-foreground",
        interactive ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      {/* Act 02 Warm Radial Ambient Glow on Studio Dark (radial gradient only, zero blur) */}
      {!isCream ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-0 transition-opacity duration-700 ease-out",
            activeAct === 1 ? "opacity-100" : "opacity-0",
          )}
          style={{
            background:
              "radial-gradient(54% 56% at 30% 54%, color-mix(in oklab, var(--color-ambient-ember) 28%, transparent) 0%, transparent 72%), radial-gradient(46% 48% at 72% 28%, color-mix(in oklab, var(--color-ambient-caramel) 20%, transparent) 0%, transparent 70%)",
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0"
          style={{
            background:
              "radial-gradient(58% 58% at 74% 34%, color-mix(in oklab, var(--color-accent-dim) 55%, transparent) 0%, transparent 74%)",
          }}
        />
      )}

      {/* Giant Outline Numerals + Peripheral Depth Props (revealed together with stage body) */}
      <div ref={backdropRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2]">
        {/* Giant Outline Numerals (01-03) in Lower-Right Open Corner with Subtle Scroll Parallax */}
        <div className="pointer-events-none absolute right-8 bottom-[13vh] hidden select-none lg:block xl:right-24">
          <div ref={numeralTrackRef} className="relative">
            {STORY_ACTS_CONFIG.map((act, index) => (
              <span
                key={act.number}
                className={cn(
                  "block font-display text-[clamp(7rem,10.5vw,11.5rem)] font-semibold leading-[0.8] tracking-[-0.06em] tabular-nums transition-opacity duration-500 ease-out",
                  isCream ? "kr-outline-numeral-cream" : "kr-outline-numeral",
                  index === 0 ? "relative" : "absolute right-0 bottom-0",
                  index === activeAct ? "opacity-100" : "opacity-0",
                )}
              >
                {act.number}
              </span>
            ))}
          </div>
        </div>

        {/* Peripheral Desktop Depth Props (clear of header, copy & right progress rail) */}
        <div className="pointer-events-none absolute top-[14%] right-3 hidden size-24 select-none lg:block xl:right-5 xl:size-28">
          <div ref={depthPointerRef} className="relative size-full">
            <div ref={depthScrollRef} className="relative size-full">
              {!isCream ? (
                <>
                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-500 ease-out",
                      activeAct === 0 ? "opacity-85" : "opacity-0",
                    )}
                  >
                    <Image
                      src={STORY_ACTS_CONFIG[0].depthPropSrc}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-contain"
                    />
                  </div>
                  <div
                    className={cn(
                      "absolute inset-0 transition-opacity duration-500 ease-out",
                      activeAct === 1 ? "opacity-85" : "opacity-0",
                    )}
                  >
                    <Image
                      src={STORY_ACTS_CONFIG[1].depthPropSrc}
                      alt=""
                      fill
                      sizes="112px"
                      className="object-contain"
                    />
                  </div>
                </>
              ) : (
                <div
                  className={cn(
                    "absolute inset-0 transition-opacity duration-500 ease-out",
                    activeAct === 2 ? "opacity-90" : "opacity-0",
                  )}
                >
                  <Image
                    src={STORY_ACTS_CONFIG[2].depthPropSrc}
                    alt=""
                    fill
                    sizes="112px"
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Stage Body (animated in after SplitText Intro completes) */}
      <div
        ref={bodyRef}
        className="relative z-10 flex min-h-0 flex-1 flex-col"
      >
        {/* Top Stage Header Bar */}
        <div
          className={cn(
            "mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b pb-3.5 xl:pr-14",
            isCream ? "border-surface-border" : "border-studio-border",
          )}
        >
          <div className="flex min-w-0 items-center gap-4">
            <span
              className={cn(
                "shrink-0 font-mono text-xs font-semibold uppercase tracking-[0.12em] tabular-nums",
                isCream ? "text-brand" : "text-accent-dim",
              )}
            >
              {storyCurtainCopy.eyebrow}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "h-3.5 w-px shrink-0",
                isCream ? "bg-surface-border" : "bg-studio-border-strong/60",
              )}
            />
            <HeadingTag
              id={interactive ? "chapter-03-heading" : undefined}
              className={cn(
                "truncate font-display text-lg font-semibold tracking-[-0.01em]",
                isCream ? "text-copy-primary" : "text-studio-foreground",
              )}
            >
              {handsCopy.heading}
            </HeadingTag>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <span
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                isCream
                  ? "border-surface-border bg-surface text-brand"
                  : "border-studio-border-strong/80 bg-studio-elevated text-accent-dim",
              )}
            >
              {activeStageLabel}
            </span>
            <span
              className={cn(
                "font-mono text-xs font-semibold tabular-nums",
                isCream ? "text-copy-muted" : "text-studio-muted",
              )}
            >
              {activeActConfig.number} / 03
            </span>
          </div>
        </div>

        {/* Center 2-Column Split Documentary Stage */}
        <div className="mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-12 items-center gap-8 py-3 [@media(max-height:820px)]:py-2 xl:gap-12 xl:pr-14">
          {/* Left Column: Exact 4:3 Photo + 2 Craft Hotspots + Solid Craft Note Panel */}
          <div className="col-span-6 flex flex-col justify-center">
            <div
              className="w-full"
              style={{
                width: "min(100%, calc((100svh - 21.5rem) * 4 / 3))",
              }}
            >
              <StoryPhotoWithHotspots
                tone={tone}
                activeAct={activeAct}
                prevAct={prevAct}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={onSelectHotspot}
                roles={handsCopy.roles}
                storyCurtainCopy={storyCurtainCopy}
                sizes="(min-width: 1280px) 540px, 46vw"
                decorative={!interactive}
                className="max-h-[calc(100svh-14.5rem)]"
              />

              <StoryCraftNotePanel
                tone={tone}
                actIndex={activeAct}
                selectedHotspot={selectedHotspot}
                onSelectHotspot={onSelectHotspot}
                storyCurtainCopy={storyCurtainCopy}
                decorative={!interactive}
                className="mt-3"
              />
            </div>
          </div>

          {/* Right Column: Topographic Contour Route + Active Act Narrative + Synced Craft Chips */}
          <div className="col-span-6 flex flex-col justify-center space-y-4 [@media(min-height:840px)]:space-y-5">
            {/* Dampit -> Malang -> Cangkir Progressive Contour Route */}
            <StoryContourRouteSvg
              tone={tone}
              activeAct={activeAct}
              labels={storyCurtainCopy.routeNodes}
              ariaLabel={storyCurtainCopy.routeAriaLabel}
              activePathRef={routePathRef}
              decorative={!interactive}
              className="max-w-md"
            />

            <div
              data-act-copy
              className="space-y-3 [@media(min-height:840px)]:space-y-4"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-full border",
                    isCream
                      ? "border-surface-border bg-surface text-brand"
                      : "border-studio-border-strong bg-studio-elevated text-accent-dim",
                  )}
                >
                  <ActiveIcon
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <span
                  className={cn(
                    "font-mono text-xs font-semibold uppercase tracking-[0.12em] tabular-nums",
                    isCream ? "text-brand" : "text-accent-dim",
                  )}
                >
                  {activeActConfig.number} · {activeStageLabel}
                </span>
              </div>

              <h3
                className={cn(
                  "text-balance font-display text-[clamp(1.75rem,1.25rem+1.6vw,2.65rem)] font-semibold leading-[1.08] tracking-[-0.025em]",
                  isCream ? "text-copy-primary" : "text-studio-foreground",
                )}
              >
                {activeRole.title}
              </h3>

              <p
                className={cn(
                  "max-w-prose text-sm leading-relaxed [@media(min-height:840px)]:text-[1rem]",
                  isCream ? "text-copy-muted" : "text-studio-muted",
                )}
              >
                {activeRole.description}
              </p>

              {/* Synced Craft Note Quick Chips */}
              <div
                className={cn(
                  "border-t pt-3.5",
                  isCream ? "border-surface-border" : "border-studio-border",
                )}
              >
                <p
                  className={cn(
                    "text-xs font-medium",
                    isCream ? "text-copy-muted" : "text-studio-muted",
                  )}
                >
                  {storyCurtainCopy.hotspotHint}
                </p>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {activeHotspots.map((spot, idx) => {
                    const isSelected = idx === selectedHotspot;
                    const chipClasses = cn(
                      "inline-flex min-h-9 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150",
                      isCream
                        ? isSelected
                          ? "border-brand bg-brand text-brand-foreground"
                          : "border-surface-border bg-surface text-copy-primary hover:border-brand/50"
                        : isSelected
                          ? "border-base bg-base text-copy-primary"
                          : "border-studio-border-strong bg-studio-elevated text-studio-foreground hover:bg-studio",
                    );

                    if (!interactive) {
                      return (
                        <span
                          key={spot.number}
                          aria-hidden="true"
                          className={chipClasses}
                        >
                          <span className="font-mono tabular-nums">
                            {spot.number}
                          </span>
                          <span>{spot.title}</span>
                        </span>
                      );
                    }

                    return (
                      <button
                        key={spot.number}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => onSelectHotspot(idx)}
                        className={cn(
                          chipClasses,
                          "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                          isCream
                            ? "focus-visible:ring-brand focus-visible:ring-offset-surface-muted"
                            : "focus-visible:ring-studio-foreground focus-visible:ring-offset-studio",
                        )}
                      >
                        <span className="font-mono tabular-nums">
                          {spot.number}
                        </span>
                        <span>{spot.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 3-Act Stepper (role="tablist" with roving tabIndex & --kr-act-seg progress) */}
        <div
          role={interactive ? "tablist" : undefined}
          aria-label={interactive ? storyCurtainCopy.actNavAriaLabel : undefined}
          className="mx-auto grid w-full max-w-6xl grid-cols-3 gap-3 pt-2 xl:pr-14"
        >
          {STORY_ACTS_CONFIG.map((act, index) => {
            const isActive = index === activeAct;
            const role = handsCopy.roles[index];
            const stageLabel =
              storyCurtainCopy.actStages[index] ?? storyCurtainCopy.actStages[0];
            const barTransform =
              index < activeAct
                ? "scaleX(1)"
                : isActive
                  ? "scaleX(var(--kr-act-seg, 0))"
                  : "scaleX(0)";

            const tabClasses = cn(
              "group relative flex min-h-14 min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border px-4 py-2.5 text-left transition-[background-color,border-color,color] duration-200 ease-out",
              isCream
                ? isActive
                  ? "border-brand/50 bg-surface text-copy-primary"
                  : "border-surface-border bg-base/75 text-copy-muted hover:border-brand/35 hover:text-copy-primary"
                : isActive
                  ? "border-studio-border-strong bg-studio-elevated text-studio-foreground"
                  : "border-studio-border bg-studio/70 text-studio-muted hover:border-studio-border-strong hover:text-studio-foreground",
            );

            const innerContent = (
              <>
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "font-mono text-[11px] font-semibold tabular-nums",
                        isCream
                          ? isActive
                            ? "text-brand"
                            : "text-copy-muted"
                          : isActive
                            ? "text-accent-dim"
                            : "text-studio-muted",
                      )}
                    >
                      {act.number}
                    </span>
                    <span
                      className={cn(
                        "truncate font-mono text-[11px] font-medium",
                        isCream ? "text-copy-muted" : "text-studio-muted",
                      )}
                    >
                      {stageLabel}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-semibold">
                    {role?.title}
                  </span>
                </span>

                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-3 bottom-1 h-[2px] overflow-hidden rounded-full",
                    isCream ? "bg-surface-border" : "bg-studio-border",
                  )}
                >
                  <span
                    className="block h-full w-full origin-left bg-accent"
                    style={{ transform: barTransform }}
                  />
                </span>
              </>
            );

            if (!interactive) {
              return (
                <div key={act.number} aria-hidden="true" className={tabClasses}>
                  {innerContent}
                </div>
              );
            }

            return (
              <button
                key={act.number}
                ref={(node) => {
                  if (tabRefs?.current) {
                    tabRefs.current[index] = node;
                  }
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => onJumpToAct(index)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                className={cn(
                  tabClasses,
                  "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
                  isCream
                    ? "focus-visible:ring-brand focus-visible:ring-offset-surface-muted"
                    : "focus-visible:ring-studio-foreground focus-visible:ring-offset-studio",
                )}
              >
                {innerContent}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Desktop Living Craft Curtain Stage (340vh CSS sticky runway, GSAP + SplitText)
// ---------------------------------------------------------------------------

function DesktopLivingCurtainStage({
  aboutHref,
  storyCurtainCopy,
  handsCopy,
  specialCopy,
}: HomeChapter03StoryProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const introRef = useRef<HTMLDivElement | null>(null);
  const introHeadingRef = useRef<HTMLParagraphElement | null>(null);
  const darkBodyRef = useRef<HTMLDivElement | null>(null);
  const darkBackdropRef = useRef<HTMLDivElement | null>(null);
  const creamLayerRef = useRef<HTMLDivElement | null>(null);
  const curtainSeamRef = useRef<HTMLDivElement | null>(null);
  const darkRoutePathRef = useRef<SVGPathElement | null>(null);
  const creamRoutePathRef = useRef<SVGPathElement | null>(null);
  const darkNumeralTrackRef = useRef<HTMLDivElement | null>(null);
  const creamNumeralTrackRef = useRef<HTMLDivElement | null>(null);
  const darkDepthPointerRef = useRef<HTMLDivElement | null>(null);
  const creamDepthPointerRef = useRef<HTMLDivElement | null>(null);
  const darkDepthScrollRef = useRef<HTMLDivElement | null>(null);
  const creamDepthScrollRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerRigRef = useRef<Array<{
    x: gsap.QuickToFunc;
    y: gsap.QuickToFunc;
  }> | null>(null);

  const [actStage, setActStage] = useState<ActTransitionState>({
    active: 0,
    prev: 0,
  });
  const [selectedHotspots, setSelectedHotspots] = useState<
    [number, number, number]
  >([0, 0, 0]);
  const [isCreamInteractive, setIsCreamInteractive] = useState(false);

  const isFinePointer = useFinePointer();

  useBoundedImagePreload(
    ACT_IMAGE_SOURCES,
    actStage.active,
    "(min-width: 1280px) 540px, 46vw",
  );

  const goToActState = useCallback((next: number) => {
    setActStage((current) =>
      current.active === next ? current : { active: next, prev: current.active },
    );
  }, []);

  const handleSelectHotspot = useCallback(
    (hotspotIndex: number) => {
      setSelectedHotspots((prev) => {
        const next: [number, number, number] = [...prev];
        next[actStage.active] = hotspotIndex;
        return next;
      });
    },
    [actStage.active],
  );

  // 1) Scroll choreography: SplitText intro, dual clip-path curtain, SVG contour, numeral & prop parallax
  useGSAP(
    () => {
      const runway = runwayRef.current;
      const stageEl = stageRef.current;
      const creamLayer = creamLayerRef.current;
      const seamEl = curtainSeamRef.current;
      if (!runway || !stageEl || !creamLayer) return;

      const setActSegment = gsap.quickSetter(stageEl, "--kr-act-seg") as (
        value: number,
      ) => void;
      const setCreamClip = gsap.quickSetter(creamLayer, "clipPath") as (
        value: string,
      ) => void;
      const setSeamY = seamEl
        ? (gsap.quickSetter(seamEl, "y", "px") as (value: number) => void)
        : null;
      const setSeamOpacity = seamEl
        ? (gsap.quickSetter(seamEl, "opacity") as (value: number) => void)
        : null;
      const setDarkRoute = darkRoutePathRef.current
        ? (gsap.quickSetter(darkRoutePathRef.current, "strokeDashoffset") as (
            value: number,
          ) => void)
        : null;
      const setCreamRoute = creamRoutePathRef.current
        ? (gsap.quickSetter(creamRoutePathRef.current, "strokeDashoffset") as (
            value: number,
          ) => void)
        : null;
      const setIntroOpacity = introRef.current
        ? (gsap.quickSetter(introRef.current, "opacity") as (v: number) => void)
        : null;
      const setIntroY = introRef.current
        ? (gsap.quickSetter(introRef.current, "yPercent") as (v: number) => void)
        : null;
      const setIntroScale = introRef.current
        ? (gsap.quickSetter(introRef.current, "scale") as (v: number) => void)
        : null;
      const setDarkBodyOpacity = darkBodyRef.current
        ? (gsap.quickSetter(darkBodyRef.current, "opacity") as (
            v: number,
          ) => void)
        : null;
      const setDarkBodyY = darkBodyRef.current
        ? (gsap.quickSetter(darkBodyRef.current, "y", "px") as (
            v: number,
          ) => void)
        : null;
      const setDarkBackdropOpacity = darkBackdropRef.current
        ? (gsap.quickSetter(darkBackdropRef.current, "opacity") as (
            v: number,
          ) => void)
        : null;
      const numeralTracks = [
        darkNumeralTrackRef.current,
        creamNumeralTrackRef.current,
      ].filter((el): el is HTMLDivElement => Boolean(el));
      const setNumeralY = numeralTracks.map(
        (el) => gsap.quickSetter(el, "yPercent") as (v: number) => void,
      );
      const depthScrollNodes = [
        darkDepthScrollRef.current,
        creamDepthScrollRef.current,
      ].filter((el): el is HTMLDivElement => Boolean(el));
      const setDepthY = depthScrollNodes.map(
        (el) => gsap.quickSetter(el, "y", "px") as (v: number) => void,
      );
      const setDepthRotate = depthScrollNodes.map(
        (el) => gsap.quickSetter(el, "rotation") as (v: number) => void,
      );

      // Initial deterministic state before first scroll measurement
      setCreamClip("inset(100% 0% 0% 0%)");
      setSeamOpacity?.(0);
      setActSegment(0);
      setDarkRoute?.(100);
      setCreamRoute?.(100);

      /**
       * Measure progress directly from the live sticky runway bounding rect so
       * upstream Suspense streaming (Ch 02 expanding to 460vh) or font swaps
       * can never leave stale cached ScrollTrigger bounds.
       */
      const measureLiveProgress = (): number => {
        const rect = runway.getBoundingClientRect();
        const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
        return Math.max(0, Math.min(1, -rect.top / scrollable));
      };

      const syncFromProgress = (p: number) => {
        // Deterministic zero-overlap SplitText Intro (0.00..0.105) -> Main Stage (0.115..0.16)
        const introExitT = Math.max(0, Math.min(1, (p - 0.035) / 0.07));
        const introAlpha = 1 - introExitT;
        setIntroOpacity?.(introAlpha);
        setIntroY?.(-14 * introExitT);
        setIntroScale?.(1 - 0.08 * introExitT);
        if (introRef.current) {
          introRef.current.style.visibility =
            introAlpha <= 0.005 ? "hidden" : "visible";
        }

        const stageEnterT = Math.max(
          0,
          Math.min(1, (p - 0.115) / (INTRO_END - 0.115)),
        );
        setDarkBodyOpacity?.(stageEnterT);
        setDarkBodyY?.(24 * (1 - stageEnterT));
        setDarkBackdropOpacity?.(stageEnterT);
        if (darkBodyRef.current) {
          darkBodyRef.current.style.visibility =
            stageEnterT <= 0.005 ? "hidden" : "visible";
        }
        if (darkBackdropRef.current) {
          darkBackdropRef.current.style.visibility =
            stageEnterT <= 0.005 ? "hidden" : "visible";
        }

        // Synchronized subtle parallax for outline numerals & peripheral depth props
        const numeralOffset = 10 - 20 * p;
        setNumeralY.forEach((setter) => setter(numeralOffset));
        const depthY = 18 - 36 * p;
        const depthRot = -9 + 18 * p;
        setDepthY.forEach((setter) => setter(depthY));
        setDepthRotate.forEach((setter) => setter(depthRot));

        const actProgress = Math.max(
          0,
          Math.min(0.9999, (p - INTRO_END) / (1 - INTRO_END)),
        );
        const scaled = actProgress * STORY_ACTS_CONFIG.length;
        const nextAct = Math.min(
          STORY_ACTS_CONFIG.length - 1,
          Math.floor(scaled),
        );
        const segment =
          p < INTRO_END ? 0 : Math.max(0, Math.min(1, scaled - nextAct));

        setActSegment(segment);
        goToActState(nextAct);

        // Progressive contour route drawing (0.16..1.00 -> strokeDashoffset 100..0)
        const routeOffset = (1 - (p < INTRO_END ? 0 : actProgress)) * 100;
        setDarkRoute?.(routeOffset);
        setCreamRoute?.(routeOffset);

        // Synchronized dual clip-path curtain (0.58..0.78 -> topInset 100%..0%)
        const curtainT = Math.max(
          0,
          Math.min(1, (p - CURTAIN_START) / (CURTAIN_END - CURTAIN_START)),
        );
        const topInset = (1 - curtainT) * 100;
        setCreamClip(`inset(${topInset.toFixed(2)}% 0% 0% 0%)`);

        if (setSeamY && setSeamOpacity) {
          const isMidWipe = topInset > 0.5 && topInset < 99.5;
          setSeamOpacity(isMidWipe ? 1 : 0);
          if (isMidWipe) {
            setSeamY((topInset / 100) * stageEl.clientHeight);
          }
        }

        // Handoff single active interactive layer cleanly at vertical midpoint
        const creamActive = topInset <= 50;
        setIsCreamInteractive((prev) =>
          prev === creamActive ? prev : creamActive,
        );

        // Exact Navbar & Rail contract: flip to Cream when curtain kisses navbar zone (<= 12%)
        setHomeDesktopCurtainCream(topInset <= NAVBAR_CREAM_INSET_THRESHOLD);
      };

      let syncRaf = 0;
      const syncNow = () => {
        syncRaf = 0;
        syncFromProgress(measureLiveProgress());
      };
      const scheduleSync = () => {
        if (!syncRaf) {
          syncRaf = window.requestAnimationFrame(syncNow);
        }
      };

      ScrollTrigger.create({
        trigger: runway,
        start: "top bottom",
        end: "bottom top",
        invalidateOnRefresh: true,
        onUpdate: () => syncFromProgress(measureLiveProgress()),
        onRefresh: () => syncFromProgress(measureLiveProgress()),
      });

      // SplitText kinetic title entrance when Chapter 03 enters the viewport
      if (introHeadingRef.current) {
        SplitText.create(introHeadingRef.current, {
          type: "words,chars",
          mask: "chars",
          autoSplit: true,
          onSplit(self) {
            return gsap.from(self.chars, {
              yPercent: 108,
              rotate: 5,
              duration: 0.95,
              ease: "expo.out",
              stagger: 0.02,
              scrollTrigger: {
                trigger: runway,
                start: "top 72%",
                invalidateOnRefresh: true,
                toggleActions: "play none none reverse",
              },
            });
          },
        });
      }

      // Keep ScrollTrigger & live sync accurate whenever upstream Suspense (Ch 02) or fonts resize the page
      let refreshRaf = 0;
      let lastDocHeight = document.documentElement.scrollHeight;
      const scheduleRefresh = () => {
        if (refreshRaf) return;
        refreshRaf = window.requestAnimationFrame(() => {
          refreshRaf = 0;
          ScrollTrigger.refresh();
          syncFromProgress(measureLiveProgress());
        });
      };

      const resizeObserver =
        typeof ResizeObserver !== "undefined"
          ? new ResizeObserver(() => {
              const nextHeight = document.documentElement.scrollHeight;
              if (nextHeight !== lastDocHeight) {
                lastDocHeight = nextHeight;
                scheduleRefresh();
              }
            })
          : null;
      resizeObserver?.observe(document.documentElement);

      let isAlive = true;
      document.fonts?.ready.then(() => {
        if (isAlive) {
          scheduleRefresh();
        }
      });

      window.addEventListener("scroll", scheduleSync, { passive: true });
      window.addEventListener("resize", scheduleRefresh, { passive: true });
      syncFromProgress(measureLiveProgress());
      scheduleRefresh();

      return () => {
        isAlive = false;
        resizeObserver?.disconnect();
        window.removeEventListener("scroll", scheduleSync);
        window.removeEventListener("resize", scheduleRefresh);
        if (syncRaf) window.cancelAnimationFrame(syncRaf);
        if (refreshRaf) window.cancelAnimationFrame(refreshRaf);
      };
    },
    { scope: sectionRef },
  );

  // Reset desktop curtain store state cleanly on unmount or viewport mode switch
  useEffect(() => {
    return () => {
      setHomeDesktopCurtainCream(false);
    };
  }, []);

  // 2) Fine-pointer gentle drift on peripheral depth props (zero custom cursor, zero hotspot interference)
  useGSAP(
    () => {
      if (!isFinePointer) {
        pointerRigRef.current = null;
        return;
      }

      const nodes = [
        darkDepthPointerRef.current,
        creamDepthPointerRef.current,
      ].filter((node): node is HTMLDivElement => Boolean(node));

      pointerRigRef.current = nodes.map((node) => ({
        x: gsap.quickTo(node, "x", { duration: 1.0, ease: "power3.out" }),
        y: gsap.quickTo(node, "y", { duration: 1.0, ease: "power3.out" }),
      }));
    },
    { scope: sectionRef, dependencies: [isFinePointer], revertOnUpdate: true },
  );

  // 3) Synchronized organic photo mask reveal + narrative settle on act transition (both layers locked)
  useGSAP(
    () => {
      const { active, prev } = actStage;
      if (active === prev) return;
      const scope = sectionRef.current;
      if (!scope) return;

      const incomingFrames = scope.querySelectorAll<HTMLElement>(
        `[data-act-photo="${active}"]`,
      );
      const incomingImgs = scope.querySelectorAll<HTMLElement>(
        `[data-act-photo-img="${active}"]`,
      );
      const copyBlocks = scope.querySelectorAll<HTMLElement>("[data-act-copy]");

      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      if (incomingFrames.length > 0) {
        tl.fromTo(
          incomingFrames,
          { clipPath: "inset(7% 0% 0% 0%)" },
          {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.65,
            clearProps: "clipPath",
          },
          0,
        );
      }

      if (incomingImgs.length > 0) {
        tl.fromTo(
          incomingImgs,
          { scale: 1.06 },
          { scale: 1, duration: 0.8 },
          0,
        );
      }

      if (copyBlocks.length > 0) {
        tl.fromTo(
          copyBlocks,
          { y: 14, autoAlpha: 0.3 },
          { y: 0, autoAlpha: 1, duration: 0.52 },
          0.06,
        );
      }
    },
    { scope: sectionRef, dependencies: [actStage], revertOnUpdate: true },
  );

  const jumpToAct = useCallback(
    (actIndex: number, focusTab = false) => {
      const runway = runwayRef.current;
      if (!runway) return;
      const bounded =
        ((actIndex % STORY_ACTS_CONFIG.length) + STORY_ACTS_CONFIG.length) %
        STORY_ACTS_CONFIG.length;
      const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
      const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
      // Target clean centers: Act 01 dark (0.30), Act 02 dark (0.52), Act 03 full cream (0.87)
      const targetProgress = bounded === 0 ? 0.3 : bounded === 1 ? 0.52 : 0.87;

      goToActState(bounded);
      scrollHomeTo(runwayTop + targetProgress * scrollable);

      if (focusTab) {
        tabRefs.current[bounded]?.focus();
      }
    },
    [goToActState],
  );

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      jumpToAct(index + 1, true);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      jumpToAct(index - 1, true);
    } else if (event.key === "Home") {
      event.preventDefault();
      jumpToAct(0, true);
    } else if (event.key === "End") {
      event.preventDefault();
      jumpToAct(STORY_ACTS_CONFIG.length - 1, true);
    }
  };

  const handleStagePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const rigs = pointerRigRef.current;
    if (!rigs || rigs.length === 0) return;
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;
    rigs.forEach((rig) => {
      rig.x(nx * 24);
      rig.y(ny * 16);
    });
  };

  const currentHotspot = selectedHotspots[actStage.active] ?? 0;

  return (
    <section
      id="chapter-03"
      ref={sectionRef}
      aria-labelledby="chapter-03-heading"
      className="relative bg-studio"
    >
      {/* Part 1: 340vh CSS Sticky Runway with Synchronized Dual clip-path Living Craft Curtain */}
      <div ref={runwayRef} className="relative h-[340vh]">
        <div
          ref={stageRef}
          onPointerMove={handleStagePointerMove}
          className="sticky top-0 h-[100svh] w-full overflow-hidden bg-studio"
        >
          {/* Base Layer: Studio Dark (#1C1613) */}
          <div className="absolute inset-0 z-10">
            <StoryCurtainLayer
              tone="dark"
              interactive={!isCreamInteractive}
              activeAct={actStage.active}
              prevAct={actStage.prev}
              selectedHotspot={currentHotspot}
              onSelectHotspot={handleSelectHotspot}
              onJumpToAct={jumpToAct}
              onTabKeyDown={handleTabKeyDown}
              storyCurtainCopy={storyCurtainCopy}
              handsCopy={handsCopy}
              bodyRef={darkBodyRef}
              backdropRef={darkBackdropRef}
              routePathRef={darkRoutePathRef}
              numeralTrackRef={darkNumeralTrackRef}
              depthPointerRef={darkDepthPointerRef}
              depthScrollRef={darkDepthScrollRef}
              tabRefs={!isCreamInteractive ? tabRefs : undefined}
            />
          </div>

          {/* Synchronized Overlay Layer: Warm Cream (#F2EBE1) clipped cleanly on scroll */}
          <div
            ref={creamLayerRef}
            className="absolute inset-0 z-20 will-change-[clip-path]"
            style={{ clipPath: "inset(100% 0% 0% 0%)" }}
          >
            <StoryCurtainLayer
              tone="cream"
              interactive={isCreamInteractive}
              activeAct={actStage.active}
              prevAct={actStage.prev}
              selectedHotspot={currentHotspot}
              onSelectHotspot={handleSelectHotspot}
              onJumpToAct={jumpToAct}
              onTabKeyDown={handleTabKeyDown}
              storyCurtainCopy={storyCurtainCopy}
              handsCopy={handsCopy}
              routePathRef={creamRoutePathRef}
              numeralTrackRef={creamNumeralTrackRef}
              depthPointerRef={creamDepthPointerRef}
              depthScrollRef={creamDepthScrollRef}
              tabRefs={isCreamInteractive ? tabRefs : undefined}
            />
          </div>

          {/* Subtle Copper Curtain Seam Line riding along the rising clip-path edge */}
          <div
            ref={curtainSeamRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px bg-accent/60 opacity-0 will-change-transform"
          />

          {/* SplitText Intro Overlay (0.00..0.11, completely gone before 3-act content appears) */}
          <div
            ref={introRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center px-6 text-center"
          >
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent-dim tabular-nums">
              {storyCurtainCopy.eyebrow}
            </span>
            <p
              ref={introHeadingRef}
              className="mt-5 max-w-4xl font-display text-[clamp(3rem,1.6rem+4.6vw,6.75rem)] font-semibold leading-[0.98] tracking-[-0.035em] text-studio-foreground"
            >
              {storyCurtainCopy.introHeading}
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-studio-muted sm:text-[1rem]">
              {storyCurtainCopy.introSubtitle}
            </p>
            <StoryContourRouteSvg
              tone="dark"
              activeAct={0}
              labels={storyCurtainCopy.routeNodes}
              ariaLabel={storyCurtainCopy.routeAriaLabel}
              staticProgress={0.18}
              decorative
              className="mt-8 max-w-sm"
            />
          </div>
        </div>
      </div>

      {/* Cream Boundary Sentinel immediately after 340vh runway */}
      <div
        id="home-cream-boundary"
        aria-hidden="true"
        className="h-px w-full bg-surface-muted"
      />

      {/* Part 2: 4 Pilar Keunggulan — Open-Editorial Split Showcase */}
      <SpecialPillarsShowcase aboutHref={aboutHref} specialCopy={specialCopy} />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Mobile (< 1024px, non-reduced-motion): Snap-Swipe 3-Act Carousel + Tap-to-Switch Pillars
// ---------------------------------------------------------------------------

function MobileStoryCarouselSection({
  aboutHref,
  storyCurtainCopy,
  handsCopy,
  specialCopy,
}: HomeChapter03StoryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedHotspots, setSelectedHotspots] = useState<
    [number, number, number]
  >([0, 0, 0]);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const isProgrammaticScrollRef = useRef(false);

  const totalActs = STORY_ACTS_CONFIG.length;
  const safeIndex = activeIndex % totalActs;

  useBoundedImagePreload(ACT_IMAGE_SOURCES, safeIndex, "94vw");

  const scrollToSlide = useCallback(
    (index: number, focusTab = false) => {
      const bounded = ((index % totalActs) + totalActs) % totalActs;
      setActiveIndex(bounded);

      const container = trackRef.current;
      if (container) {
        isProgrammaticScrollRef.current = true;
        container.scrollTo({
          left: bounded * container.clientWidth,
          behavior: "smooth",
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
          behavior: "smooth",
          inline: "nearest",
          block: "nearest",
        });
      }
    },
    [totalActs],
  );

  const handleTrackScroll = () => {
    if (isProgrammaticScrollRef.current) return;
    const container = trackRef.current;
    if (!container || container.clientWidth <= 0) return;
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth);
    const bounded = Math.max(0, Math.min(totalActs - 1, nextIdx));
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
      scrollToSlide(totalActs - 1, true);
    }
  };

  const selectSlideHotspot = (actIdx: number, hotspotIdx: number) => {
    setSelectedHotspots((prev) => {
      const next: [number, number, number] = [...prev];
      next[actIdx] = hotspotIdx;
      return next;
    });
  };

  return (
    <section
      id="chapter-03"
      aria-labelledby="chapter-03-heading"
      className="scroll-mt-[calc(4rem+var(--kr-announcement-h,0px))] border-t border-surface-border bg-surface-muted text-copy-primary"
    >
      {/* Cream Boundary Sentinel at top of mobile Ch 03 so fixed mobile navbar stays Solid Cream */}
      <div
        id="home-cream-boundary"
        aria-hidden="true"
        className="h-px w-full bg-surface-muted"
      />

      {/* Part 1: Lightweight Horizontal Snap-Swipe 3-Act Carousel (Zero Pinning, Zero Blur, Zero Depth Props) */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand tabular-nums">
            {storyCurtainCopy.eyebrow}
          </p>
          <h2
            id="chapter-03-heading"
            className="mt-2.5 text-balance font-display text-display-chapter font-semibold leading-[1.1] tracking-[-0.022em] text-copy-primary"
          >
            {handsCopy.heading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
            {handsCopy.subtitle}
          </p>
        </div>

        {/* Lightweight SVG Progress Route (Dampit -> Malang -> Cangkir) */}
        <StoryContourRouteSvg
          tone="cream"
          activeAct={safeIndex}
          labels={storyCurtainCopy.routeNodes}
          ariaLabel={storyCurtainCopy.routeAriaLabel}
          staticProgress={safeIndex / (totalActs - 1)}
          className="mt-6 max-w-md"
        />

        {/* 3-Act Tab Controls (>= 44px touch targets) */}
        <div
          role="tablist"
          aria-label={storyCurtainCopy.actNavAriaLabel}
          className="no-scrollbar -mx-4 mt-6 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0"
        >
          {STORY_ACTS_CONFIG.map((act, index) => {
            const isActive = index === safeIndex;
            const stageLabel =
              storyCurtainCopy.actStages[index] ?? storyCurtainCopy.actStages[0];

            return (
              <button
                key={act.number}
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
                  "inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted",
                  isActive
                    ? "border-brand bg-brand text-brand-foreground"
                    : "border-surface-border bg-surface text-copy-primary hover:border-brand/45",
                )}
              >
                <span className="font-mono tabular-nums opacity-80">
                  {act.number}
                </span>
                <span className="whitespace-nowrap">{stageLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Snap-X Mandatory Carousel (Act 01-02 Dark Studio mood -> Act 03 Warm Cream mood) */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="no-scrollbar mt-5 flex snap-x snap-mandatory overflow-x-auto rounded-3xl border border-surface-border"
        >
          {STORY_ACTS_CONFIG.map((act, index) => {
            const role = handsCopy.roles[index];
            const stageLabel =
              storyCurtainCopy.actStages[index] ?? storyCurtainCopy.actStages[0];
            const isCreamSlide = index === 2;
            const slideTone: "dark" | "cream" = isCreamSlide ? "cream" : "dark";
            const Icon = act.icon;
            const isCurrentSlide = index === safeIndex;

            return (
              <article
                key={act.number}
                aria-roledescription="slide"
                aria-label={`${act.number} / 03: ${role?.title ?? stageLabel}`}
                className={cn(
                  "relative w-full shrink-0 snap-start snap-always p-4 sm:p-6",
                  isCreamSlide
                    ? "bg-surface text-copy-primary"
                    : "bg-studio text-studio-foreground",
                )}
              >
                {/* Act 02 subtle warm radial glow (zero blur) */}
                {index === 1 ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(65% 55% at 50% 25%, color-mix(in oklab, var(--color-ambient-ember) 24%, transparent) 0%, transparent 72%)",
                    }}
                  />
                ) : null}

                <div className="relative z-10 space-y-4">
                  <StoryPhotoWithHotspots
                    tone={slideTone}
                    activeAct={index}
                    prevAct={index}
                    selectedHotspot={selectedHotspots[index] ?? 0}
                    onSelectHotspot={(spotIdx) =>
                      selectSlideHotspot(index, spotIdx)
                    }
                    roles={handsCopy.roles}
                    storyCurtainCopy={storyCurtainCopy}
                    sizes="94vw"
                    decorative={!isCurrentSlide}
                    singleActIndex={index}
                    className="rounded-2xl"
                  />

                  <StoryCraftNotePanel
                    tone={slideTone}
                    actIndex={index}
                    selectedHotspot={selectedHotspots[index] ?? 0}
                    onSelectHotspot={(spotIdx) =>
                      selectSlideHotspot(index, spotIdx)
                    }
                    storyCurtainCopy={storyCurtainCopy}
                    decorative={!isCurrentSlide}
                    mobileTouchTargets
                  />

                  <div className="pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
                          isCreamSlide
                            ? "border-surface-border bg-accent-dim text-brand"
                            : "border-studio-border-strong bg-studio-elevated text-accent-dim",
                        )}
                      >
                        <Icon
                          className="size-3.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{stageLabel}</span>
                      </span>
                      <span
                        className={cn(
                          "font-mono text-xs font-semibold tabular-nums",
                          isCreamSlide ? "text-copy-muted" : "text-studio-muted",
                        )}
                      >
                        {act.number} / 03
                      </span>
                    </div>

                    <h3
                      className={cn(
                        "mt-3 font-display text-2xl font-semibold leading-[1.14] tracking-[-0.02em]",
                        isCreamSlide
                          ? "text-copy-primary"
                          : "text-studio-foreground",
                      )}
                    >
                      {role?.title}
                    </h3>
                    <p
                      className={cn(
                        "mt-2 text-sm leading-relaxed",
                        isCreamSlide ? "text-copy-muted" : "text-studio-muted",
                      )}
                    >
                      {role?.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Prev / Counter / Next Controls (>= 44x44px touch targets) */}
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="font-mono text-xs font-semibold text-copy-muted tabular-nums">
            {STORY_ACTS_CONFIG[safeIndex]?.number} / 03
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToSlide(safeIndex - 1)}
              aria-label={storyCurtainCopy.prevActAriaLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-surface-border bg-surface text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:bg-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
            >
              <ChevronLeft
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => scrollToSlide(safeIndex + 1)}
              aria-label={storyCurtainCopy.nextActAriaLabel}
              className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-surface-border bg-surface text-copy-primary transition-colors duration-150 hover:border-brand/50 hover:bg-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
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

      {/* Part 2: 4 Pilar Keunggulan — Tap-to-Switch Open Showcase */}
      <SpecialPillarsShowcase aboutHref={aboutHref} specialCopy={specialCopy} />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Reduced Motion (Desktop & Mobile): Fully Static, Complete, Immediately Readable
// ---------------------------------------------------------------------------

function ReducedMotionStorySection({
  aboutHref,
  storyCurtainCopy,
  handsCopy,
  specialCopy,
}: HomeChapter03StoryProps) {
  return (
    <section
      id="chapter-03"
      aria-labelledby="chapter-03-heading"
      className="scroll-mt-[calc(4rem+var(--kr-announcement-h,0px))] border-t border-surface-border bg-surface-muted text-copy-primary"
    >
      <div
        id="home-cream-boundary"
        aria-hidden="true"
        className="h-px w-full bg-surface-muted"
      />

      {/* Part 1: Static 3-Act Editorial Overview with All Craft Notes Immediately Visible */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20 xl:pr-14">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand tabular-nums">
              {storyCurtainCopy.eyebrow}
            </p>
            <h2
              id="chapter-03-heading"
              className="mt-2.5 text-balance font-display text-display-chapter font-semibold leading-[1.1] tracking-[-0.022em] text-copy-primary"
            >
              {handsCopy.heading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
              {handsCopy.subtitle}
            </p>
          </div>

          <StoryContourRouteSvg
            tone="cream"
            activeAct={2}
            labels={storyCurtainCopy.routeNodes}
            ariaLabel={storyCurtainCopy.routeAriaLabel}
            staticProgress={1}
            className="max-w-sm shrink-0"
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 border-t border-surface-border pt-10 lg:grid-cols-3">
          {STORY_ACTS_CONFIG.map((act, index) => {
            const role = handsCopy.roles[index];
            const stageLabel =
              storyCurtainCopy.actStages[index] ?? storyCurtainCopy.actStages[0];
            const hotspots =
              storyCurtainCopy.actHotspots[index] ??
              storyCurtainCopy.actHotspots[0];
            const Icon = act.icon;

            return (
              <article key={act.number} className="flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-surface-border bg-surface">
                  <Image
                    src={act.imageSrc}
                    alt={role?.imageAlt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 30vw, 94vw"
                    quality={82}
                    className="object-cover object-center"
                  />
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-dim px-3 py-1 text-xs font-semibold text-brand">
                    <Icon
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{stageLabel}</span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-copy-muted tabular-nums">
                    {act.number} / 03
                  </span>
                </div>

                <h3 className="mt-3 font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-copy-primary">
                  {role?.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                  {role?.description}
                </p>

                {/* Both Authentic Craft Notes Statically Visible */}
                <dl className="mt-4 space-y-2.5 border-t border-surface-border pt-4">
                  {hotspots.map((spot) => (
                    <div key={spot.number} className="flex items-start gap-2.5">
                      <dt className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-brand/40 bg-surface font-mono text-[11px] font-bold text-brand tabular-nums">
                        {spot.number}
                      </dt>
                      <dd className="min-w-0 text-xs leading-relaxed text-copy-muted">
                        <span className="font-semibold text-copy-primary">
                          {spot.title}:
                        </span>{" "}
                        {spot.detail}
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            );
          })}
        </div>
      </div>

      {/* Part 2: All 4 Pillars + 4 Photos Directly Readable Statically */}
      <SpecialPillarsShowcase
        aboutHref={aboutHref}
        specialCopy={specialCopy}
        staticAll
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Public Entry Component (Hydration-Safe Mode Branching)
// ---------------------------------------------------------------------------

export function HomeChapter03Story(props: HomeChapter03StoryProps) {
  const isDesktopCinematic = useDesktopCinematicMode();
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return <ReducedMotionStorySection {...props} />;
  }

  if (isDesktopCinematic) {
    return <DesktopLivingCurtainStage {...props} />;
  }

  return <MobileStoryCarouselSection {...props} />;
}
