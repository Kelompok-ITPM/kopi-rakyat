"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { ROASTERY_EASE, ROASTERY_VIEWPORT } from "@/components/storefront/motion-primitives";

export interface LandingTestimonialCardData {
  id: string;
  authorName: string;
  rating: number;
  content: string;
}

export interface LandingTestimonialsWallCopy {
  pillBadge: string;
  heading: string;
  subtitle: string;
  viewAllCta: string;
  marqueeAriaLabel: string;
  ratingAriaPrefix: string;
  ratingAriaOutOf: string;
}

interface LandingTestimonialsWallProps {
  items: LandingTestimonialCardData[];
  reviewPageHref: string;
  copy: LandingTestimonialsWallCopy;
}

const emptySubscribe = () => () => {};

interface MarqueeColumnConfig {
  id: string;
  direction: "up" | "down";
  durationSec: number;
  delaySec: number;
  visibilityClass: string;
  cards: LandingTestimonialCardData[];
}

function rotateArray<T>(list: readonly T[], shift: number): T[] {
  if (list.length === 0) return [];
  const offset = ((shift % list.length) + list.length) % list.length;
  return [...list.slice(offset), ...list.slice(0, offset)];
}

function padTrackCards(
  source: readonly LandingTestimonialCardData[],
  minCards: number,
): LandingTestimonialCardData[] {
  if (source.length === 0) return [];
  const result: LandingTestimonialCardData[] = [];
  let cursor = 0;
  while (result.length < minCards) {
    result.push(source[cursor % source.length]);
    cursor += 1;
  }
  return result;
}

function buildMarqueeColumns(
  items: readonly LandingTestimonialCardData[],
): MarqueeColumnConfig[] {
  if (items.length === 0) {
    return [];
  }

  let col0Base: LandingTestimonialCardData[];
  let col1Base: LandingTestimonialCardData[];
  let col2Base: LandingTestimonialCardData[];

  if (items.length >= 6) {
    const buckets: LandingTestimonialCardData[][] = [[], [], []];
    items.forEach((item, index) => {
      buckets[index % 3].push(item);
    });
    col0Base = padTrackCards(buckets[0], 3);
    col1Base = padTrackCards(buckets[1], 3);
    col2Base = padTrackCards(buckets[2], 3);
  } else {
    const minCards = Math.max(4, items.length);
    const shiftedHalf = Math.max(1, Math.floor(items.length / 2));
    const altOrder =
      items.length >= 4
        ? [items[3], items[0], items[2], items[1], ...items.slice(4)]
        : items.length === 3
          ? [items[2], items[0], items[1]]
          : rotateArray(items, 1);

    col0Base = padTrackCards(rotateArray(items, 0), minCards);
    col1Base = padTrackCards(rotateArray(items, shiftedHalf), minCards);
    col2Base = padTrackCards(altOrder, minCards);
  }

  return [
    {
      id: "col-0",
      direction: "up",
      durationSec: 34,
      delaySec: -2,
      visibilityClass: "block",
      cards: col0Base,
    },
    {
      id: "col-1",
      direction: "down",
      durationSec: 38,
      delaySec: -16,
      visibilityClass: "hidden sm:block",
      cards: col1Base,
    },
    {
      id: "col-2",
      direction: "up",
      durationSec: 36,
      delaySec: -24,
      visibilityClass: "hidden lg:block",
      cards: col2Base,
    },
  ];
}

function MarqueeTestimonialCard({
  item,
  ratingAriaPrefix,
  ratingAriaOutOf,
  ariaHidden = false,
}: {
  item: LandingTestimonialCardData;
  ratingAriaPrefix: string;
  ratingAriaOutOf: string;
  ariaHidden?: boolean;
}) {
  return (
    <article
      aria-hidden={ariaHidden || undefined}
      className="rounded-2xl border border-surface-border/85 bg-surface-muted/75 px-5 py-6 text-center transition-[border-color,background-color,box-shadow] duration-200 ease-out hover:border-brand/40 hover:bg-base hover:shadow-[0_12px_26px_-18px_color-mix(in_srgb,var(--color-brand)_26%,transparent)]"
    >
      <p className="text-[0.875rem] italic leading-[1.65] text-copy-primary">
        &ldquo;{item.content}&rdquo;
      </p>

      <div
        aria-hidden="true"
        className="mx-auto my-3.5 h-px w-6 bg-copy-muted/45"
      />

      <p className="text-sm font-semibold tracking-[-0.01em] text-copy-primary">
        {item.authorName}
      </p>

      <div
        className="mt-2 flex items-center justify-center gap-0.5"
        aria-label={
          ariaHidden
            ? undefined
            : `${ratingAriaPrefix} ${item.rating} ${ratingAriaOutOf}`
        }
      >
        {Array.from({ length: 5 }).map((_, starIndex) => {
          const filled = starIndex < item.rating;
          return (
            <Star
              key={starIndex}
              className={
                filled
                  ? "size-3.5 fill-accent text-accent"
                  : "size-3.5 text-surface-border"
              }
              strokeWidth={1.75}
              aria-hidden="true"
            />
          );
        })}
      </div>
    </article>
  );
}

export function LandingTestimonialsWall({
  items,
  reviewPageHref,
  copy,
}: LandingTestimonialsWallProps) {
  const prefersReducedMotion = useReducedMotion();
  const hasMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const columns = useMemo(() => buildMarqueeColumns(items), [items]);

  useEffect(() => {
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };

    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const shouldUseStaticGrid = hasMounted && Boolean(prefersReducedMotion);
  const isMarqueePaused = shouldUseStaticGrid || !isInView || !isTabVisible;

  const announcedIds = new Set<string>();

  return (
    <section
      id="chapter-06"
      aria-labelledby="testimonials-preview-heading"
      className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] border-t border-surface-border bg-surface py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <motion.div
            className="lg:col-span-4"
            initial="hidden"
            whileInView="visible"
            viewport={ROASTERY_VIEWPORT}
            variants={{
              hidden: {},
              visible: {
                transition: {
                  staggerChildren: 0.07,
                },
              },
            }}
          >
            <motion.div
              variants={{
                hidden: { opacity: 0, y: 10 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.4, ease: ROASTERY_EASE },
                },
              }}
            >
              <span className="inline-flex items-center rounded-full border border-surface-border bg-base px-4 py-1.5 text-xs font-semibold tracking-[0.02em] text-copy-primary shadow-[0_2px_8px_-3px_color-mix(in_srgb,var(--color-copy-primary)_14%,transparent)]">
                {copy.pillBadge}
              </span>
            </motion.div>

            <motion.h2
              id="testimonials-preview-heading"
              className="mt-5 text-balance font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary"
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.45, ease: ROASTERY_EASE },
                },
              }}
            >
              {copy.heading}
            </motion.h2>

            <motion.p
              className="mt-4 max-w-sm text-sm leading-relaxed text-copy-muted sm:text-[1rem]"
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.45, ease: ROASTERY_EASE },
                },
              }}
            >
              {copy.subtitle}
            </motion.p>

            <motion.div
              className="mt-7"
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.45, ease: ROASTERY_EASE },
                },
              }}
            >
              <Link
                href={reviewPageHref}
                className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground shadow-[0_10px_22px_-12px_color-mix(in_srgb,var(--color-brand)_60%,transparent)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
              >
                <span>{copy.viewAllCta}</span>
                <ArrowRight
                  className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Link>
            </motion.div>
          </motion.div>

          {/* Right Vertical Marquee Wall (or calm static grid for reduced motion; hydrated safely without SSR mismatch) */}
          <div className="lg:col-span-8">
            {shouldUseStaticGrid ? (
              <div
                aria-label={copy.marqueeAriaLabel}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {items.slice(0, 6).map((item) => (
                  <MarqueeTestimonialCard
                    key={item.id}
                    item={item}
                    ratingAriaPrefix={copy.ratingAriaPrefix}
                    ratingAriaOutOf={copy.ratingAriaOutOf}
                  />
                ))}
              </div>
            ) : (
              <div
                ref={stageRef}
                role="region"
                aria-label={copy.marqueeAriaLabel}
                data-paused={isMarqueePaused ? "true" : "false"}
                className="kr-marquee-stage kr-marquee-mask relative h-[420px] overflow-hidden sm:h-[480px] lg:h-[520px]"
              >
                <div className="grid h-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {columns.map((column, colIdx) => {
                    const trackStyle = {
                      "--marquee-duration": `${column.durationSec}s`,
                      animationDelay: `${column.delaySec}s`,
                    } as CSSProperties;

                    const trackDirectionClass =
                      column.direction === "up"
                        ? "kr-marquee-track-up"
                        : "kr-marquee-track-down";

                    return (
                      <div
                        key={column.id}
                        tabIndex={0}
                        role="group"
                        aria-label={`${copy.marqueeAriaLabel} (${colIdx + 1}/${columns.length})`}
                        className={`kr-marquee-column h-full overflow-hidden rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${column.visibilityClass}`}
                      >
                        <div
                          className={`kr-marquee-track flex flex-col ${trackDirectionClass}`}
                          style={trackStyle}
                        >
                          {/* Segment 1: Primary Track */}
                          <div className="flex flex-col">
                            {column.cards.map((card, cardIdx) => {
                              const alreadyAnnounced = announcedIds.has(card.id);
                              if (!alreadyAnnounced) {
                                announcedIds.add(card.id);
                              }

                              return (
                                <div
                                  key={`${column.id}-primary-${card.id}-${cardIdx}`}
                                  className="pb-4"
                                >
                                  <MarqueeTestimonialCard
                                    item={card}
                                    ratingAriaPrefix={copy.ratingAriaPrefix}
                                    ratingAriaOutOf={copy.ratingAriaOutOf}
                                    ariaHidden={alreadyAnnounced}
                                  />
                                </div>
                              );
                            })}
                          </div>

                          {/* Segment 2: Seamless Visual Loop Clone */}
                          <div className="flex flex-col" aria-hidden="true">
                            {column.cards.map((card, cardIdx) => (
                              <div
                                key={`${column.id}-clone-${card.id}-${cardIdx}`}
                                className="pb-4"
                              >
                                <MarqueeTestimonialCard
                                  item={card}
                                  ratingAriaPrefix={copy.ratingAriaPrefix}
                                  ratingAriaOutOf={copy.ratingAriaOutOf}
                                  ariaHidden
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
