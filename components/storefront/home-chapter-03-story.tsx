"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Flame,
  PackageCheck,
  ShieldCheck,
  SlidersHorizontal,
  Sprout,
} from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  scrollHomeTo,
  setHomeDesktopCurtainCream,
  useDesktopCinematicMode,
} from "@/components/storefront/home-scroll-store";
import {
  EditorialReveal,
  PillarStaggerGrid,
  PillarStaggerItem,
  ROASTERY_EASE,
  ROASTERY_SCROLL_SPRING,
} from "@/components/storefront/motion-primitives";
import type { Dictionary, Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface HomeChapter03StoryProps {
  locale: Locale;
  aboutHref: string;
  storyCurtainCopy: Dictionary["landing"]["storyCurtain"];
  handsCopy: Dictionary["landing"]["hands"];
  specialCopy: Dictionary["landing"]["special"];
}

// String URL paths only (no static ES imports) so builds stay safe while assets finalize in public/images/home-scroll/
const STORY_ACTS_META = [
  {
    number: "01",
    imageSrc: "/images/pexels-1500mcoffee-30658823.jpg",
    icon: Sprout,
    stage: { id: "Hulu · Dampit", en: "Origin · Dampit" },
  },
  {
    number: "02",
    imageSrc: "/images/home-scroll/hands-roaster.jpg",
    icon: Flame,
    stage: { id: "Sangrai · Malang", en: "Roastery · Malang" },
  },
  {
    number: "03",
    imageSrc: "/images/home-scroll/hands-packing.jpg",
    icon: PackageCheck,
    stage: { id: "Giling & Kemas", en: "Grind & Seal" },
  },
] as const;

const SPECIAL_PILLAR_ICONS = [
  Sprout,
  Flame,
  SlidersHorizontal,
  ShieldCheck,
] as const;

function StoryEditorialImage({
  src,
  alt,
  sizes,
  fallbackIndex,
  isCream,
}: {
  src: string;
  alt: string;
  sizes: string;
  fallbackIndex: number;
  isCream: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const Icon = STORY_ACTS_META[fallbackIndex]?.icon ?? Sprout;
  const hasError = failedSrc === src;

  if (hasError) {
    return (
      <div
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center transition-colors duration-300",
          isCream
            ? "bg-base text-brand"
            : "bg-studio-elevated text-accent-dim",
        )}
      >
        <span
          className={cn(
            "inline-flex size-14 items-center justify-center rounded-full border",
            isCream
              ? "border-surface-border bg-surface"
              : "border-studio-border-strong bg-studio",
          )}
        >
          <Icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p
          className={cn(
            "max-w-xs text-xs font-medium",
            isCream ? "text-copy-muted" : "text-studio-muted",
          )}
        >
          {alt}
        </p>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      onError={() => setFailedSrc(src)}
      className="object-cover object-center"
    />
  );
}

function DepthBeanProp({
  src,
  className,
}: {
  src: string;
  className: string;
}) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;

  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      width={160}
      height={160}
      sizes="160px"
      onError={() => setHidden(true)}
      className={className}
    />
  );
}

function SpecialPillarsBand({
  aboutHref,
  specialCopy,
}: {
  aboutHref: string;
  specialCopy: Dictionary["landing"]["special"];
}) {
  return (
    <div className="border-t border-surface-border/80 bg-surface-muted py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <EditorialReveal className="max-w-2xl">
            <h2 className="text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary">
              {specialCopy.heading}
            </h2>
            <p className="mt-3 max-w-prose text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
              {specialCopy.intro}
            </p>
          </EditorialReveal>

          <EditorialReveal delay={0.08} className="shrink-0">
            <Link
              href={aboutHref}
              className="group inline-flex min-h-11 items-center gap-1.5 rounded-lg text-sm font-semibold text-brand transition-colors duration-150 hover:text-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
            >
              <span>{specialCopy.readStoryCta}</span>
              <ArrowRight
                className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </Link>
          </EditorialReveal>
        </div>

        {/* 4 Open Circle-Icon Pillars — NO nested bordered mini-cards */}
        <PillarStaggerGrid className="mt-10 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-surface-border pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {specialCopy.pillars.map((pillar, index) => {
            const Icon = SPECIAL_PILLAR_ICONS[index] ?? Sprout;

            return (
              <PillarStaggerItem key={pillar.title} className="group">
                <span className="inline-flex size-11 items-center justify-center rounded-full border border-surface-border bg-surface text-brand transition-colors duration-200 ease-out group-hover:border-accent/60 group-hover:bg-accent-dim">
                  <Icon
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="mt-4 text-[1rem] font-semibold text-copy-primary">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                  {pillar.description}
                </p>
              </PillarStaggerItem>
            );
          })}
        </PillarStaggerGrid>
      </div>
    </div>
  );
}

function DesktopPinnedStoryCurtain({
  locale,
  aboutHref,
  storyCurtainCopy,
  handsCopy,
  specialCopy,
}: HomeChapter03StoryProps) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const [activeAct, setActiveAct] = useState(0);
  const [isCreamPhase, setIsCreamPhase] = useState(false);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, ROASTERY_SCROLL_SPRING);

  // Smooth GPU-composited tonal curtain rising briskly from #1C1613 -> #F2EBE1
  const curtainY = useTransform(smoothProgress, [0.3, 0.46], ["100%", "0%"]);

  // Subtle peripheral desktop-only bean depth parallax (±24px–32px)
  const bean1Y = useTransform(smoothProgress, [0, 1], [32, -32]);
  const bean2Y = useTransform(smoothProgress, [0, 1], [-24, 24]);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const nextAct = latest < 0.34 ? 0 : latest < 0.68 ? 1 : 2;
    setActiveAct((prev) => (prev === nextAct ? prev : nextAct));

    const crossedCream = latest >= 0.38;
    setIsCreamPhase((prev) => (prev === crossedCream ? prev : crossedCream));
    setHomeDesktopCurtainCream(crossedCream);
  });

  useEffect(() => {
    return () => {
      setHomeDesktopCurtainCream(false);
    };
  }, []);

  const jumpToAct = useCallback((actIndex: number) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const rect = runway.getBoundingClientRect();
    const runwayTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetProgress = actIndex === 0 ? 0.08 : actIndex === 1 ? 0.5 : 0.88;
    scrollHomeTo(runwayTop + targetProgress * scrollable);
  }, []);

  const activeRole = handsCopy.roles[activeAct] ?? handsCopy.roles[0];
  const activeMeta = STORY_ACTS_META[activeAct] ?? STORY_ACTS_META[0];

  return (
    <section
      id="chapter-03"
      aria-labelledby="chapter-03-heading"
      className="relative bg-studio"
    >
      {/* Part 1: Desktop Pinned 3-Act Runway + Dark-to-Cream Curtain Wipe (~280vh) */}
      <div ref={runwayRef} className="relative h-[280vh]">
        <div className="sticky top-0 flex h-[100svh] w-full items-center overflow-hidden bg-studio px-6 pt-20 pb-8 lg:px-10 xl:px-12">
          {/* Smooth Cream Curtain Wipe Layer (#1C1613 -> #F2EBE1) */}
          <motion.div
            aria-hidden="true"
            style={{ y: curtainY }}
            className="pointer-events-none absolute inset-0 z-0 bg-surface-muted will-change-transform"
          />

          {/* Peripheral Desktop-Only Depth Props (Never covering readable copy or CTAs) */}
          <motion.div
            aria-hidden="true"
            style={{ y: bean1Y }}
            className="pointer-events-none absolute top-24 right-4 z-[1] hidden select-none opacity-65 lg:block xl:right-20"
          >
            <DepthBeanProp
              src="/images/home-scroll/bean-depth-1.png"
              className="h-28 w-28 object-contain"
            />
          </motion.div>

          <motion.div
            aria-hidden="true"
            style={{ y: bean2Y }}
            className="pointer-events-none absolute bottom-6 left-4 z-[1] hidden select-none opacity-65 lg:block xl:left-8"
          >
            <DepthBeanProp
              src="/images/home-scroll/bean-depth-2.png"
              className="h-24 w-24 object-contain"
            />
          </motion.div>

          {/* Main 2-Column Editorial Stage */}
          <div className="relative z-10 mx-auto grid w-full max-w-6xl grid-cols-12 items-center gap-10 xl:gap-12 xl:pr-12">
            {/* Left Column: 4:3 Editorial Photo Frame */}
            <div className="col-span-6">
              <div
                className={cn(
                  "relative aspect-[4/3] w-full overflow-hidden rounded-3xl border transition-colors duration-300",
                  isCreamPhase
                    ? "border-surface-border bg-surface"
                    : "border-studio-border bg-studio-elevated",
                )}
              >
                <AnimatePresence mode="sync" initial={false}>
                  <motion.div
                    key={activeMeta.number}
                    className="absolute inset-0 will-change-transform"
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.01 }}
                    transition={{
                      opacity: { duration: 0.45, ease: ROASTERY_EASE },
                      scale: { duration: 0.65, ease: ROASTERY_EASE },
                    }}
                  >
                    <StoryEditorialImage
                      src={activeMeta.imageSrc}
                      alt={activeRole.imageAlt}
                      sizes="(min-width: 1280px) 540px, 46vw"
                      fallbackIndex={activeAct}
                      isCream={isCreamPhase}
                    />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Right Column: Narrative Header + 3 Clickable Acts */}
            <div className="col-span-6 space-y-6">
              <div>
                <p
                  className={cn(
                    "font-mono text-xs font-semibold uppercase tracking-[0.12em] tabular-nums transition-colors duration-300",
                    isCreamPhase ? "text-brand" : "text-accent-dim",
                  )}
                >
                  {storyCurtainCopy.eyebrow}
                </p>

                <h2
                  id="chapter-03-heading"
                  className={cn(
                    "mt-2.5 text-balance font-display text-display-chapter font-semibold leading-[1.1] tracking-[-0.022em] transition-colors duration-300",
                    isCreamPhase
                      ? "text-copy-primary"
                      : "text-studio-foreground",
                  )}
                >
                  {handsCopy.heading}
                </h2>

                <p
                  className={cn(
                    "mt-2.5 max-w-prose text-sm leading-relaxed transition-colors duration-300 sm:text-[0.95rem]",
                    isCreamPhase ? "text-copy-muted" : "text-studio-muted",
                  )}
                >
                  {handsCopy.subtitle}
                </p>
              </div>

              <div
                role="tablist"
                aria-label={storyCurtainCopy.actNavAriaLabel}
                className="space-y-2.5"
              >
                {handsCopy.roles.map((role, index) => {
                  const meta = STORY_ACTS_META[index] ?? STORY_ACTS_META[0];
                  const isActive = index === activeAct;

                  return (
                    <button
                      key={meta.number}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => jumpToAct(index)}
                      className={cn(
                        "block w-full cursor-pointer rounded-2xl border p-4 text-left transition-colors duration-250 ease-out focus-visible:outline-none focus-visible:ring-2",
                        isCreamPhase
                          ? cn(
                              "focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted",
                              isActive
                                ? "border-brand/40 bg-surface"
                                : "border-surface-border/70 bg-transparent hover:bg-base/70",
                            )
                          : cn(
                              "focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                              isActive
                                ? "border-studio-border-strong bg-studio-elevated"
                                : "border-studio-border/80 bg-transparent hover:bg-studio-elevated/60",
                            ),
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={cn(
                              "font-mono text-xs font-semibold tabular-nums",
                              isCreamPhase ? "text-brand" : "text-accent-dim",
                            )}
                          >
                            {meta.number}
                          </span>
                          <h3
                            className={cn(
                              "text-[1rem] font-semibold transition-colors",
                              isCreamPhase
                                ? isActive
                                  ? "text-copy-primary"
                                  : "text-copy-muted"
                                : isActive
                                  ? "text-studio-foreground"
                                  : "text-studio-muted",
                            )}
                          >
                            {role.title}
                          </h3>
                        </div>

                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            isCreamPhase
                              ? "bg-accent-dim text-brand"
                              : "border border-studio-border-strong/70 bg-studio text-studio-muted",
                          )}
                        >
                          {meta.stage[locale]}
                        </span>
                      </div>

                      {isActive ? (
                        <p
                          className={cn(
                            "mt-2.5 pl-7 text-sm leading-relaxed",
                            isCreamPhase
                              ? "text-copy-muted"
                              : "text-studio-muted",
                          )}
                        >
                          {role.description}
                        </p>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cream Boundary Sentinel for Lower Chapters */}
      <div id="home-cream-boundary" aria-hidden="true" className="h-px w-full bg-surface-muted" />

      {/* Part 2: "What Makes Kopi Rakyat So Special" (4 Open Circle-Icon Pillars) */}
      <div className="border-b border-surface-border">
        <SpecialPillarsBand aboutHref={aboutHref} specialCopy={specialCopy} />
      </div>
    </section>
  );
}

function MobileAndReducedStoryStack({
  locale,
  aboutHref,
  storyCurtainCopy,
  handsCopy,
  specialCopy,
}: HomeChapter03StoryProps) {
  return (
    <section
      id="chapter-03"
      aria-labelledby="chapter-03-heading"
      className="scroll-mt-16 border-y border-surface-border bg-surface-muted text-copy-primary"
    >
      {/* Cream Boundary Sentinel immediately at top of Chapter 03 on Mobile & Reduced Motion */}
      <div id="home-cream-boundary" aria-hidden="true" className="h-px w-full" />

      {/* Part 1: Vertical 3-Act Editorial Stack (Zero Pinning, Zero Depth Props) */}
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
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

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          {handsCopy.roles.map((role, index) => {
            const meta = STORY_ACTS_META[index] ?? STORY_ACTS_META[0];

            return (
              <article key={meta.number} className="flex flex-col">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-surface-border bg-surface">
                  <StoryEditorialImage
                    src={meta.imageSrc}
                    alt={role.imageAlt}
                    sizes="(min-width: 768px) 30vw, 94vw"
                    fallbackIndex={index}
                    isCream
                  />
                </div>

                <div className="mt-4 flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-accent-dim px-2.5 py-1 text-xs font-semibold text-brand">
                    {meta.stage[locale]}
                  </span>
                  <span className="font-mono text-xs font-semibold text-copy-muted tabular-nums">
                    {meta.number}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold text-copy-primary">
                  {role.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-copy-muted">
                  {role.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>

      {/* Part 2: "What Makes Kopi Rakyat So Special" (4 Open Circle-Icon Pillars) */}
      <SpecialPillarsBand aboutHref={aboutHref} specialCopy={specialCopy} />
    </section>
  );
}

export function HomeChapter03Story(props: HomeChapter03StoryProps) {
  const isDesktopCinematic = useDesktopCinematicMode();

  if (isDesktopCinematic) {
    return <DesktopPinnedStoryCurtain {...props} />;
  }

  return <MobileAndReducedStoryStack {...props} />;
}
