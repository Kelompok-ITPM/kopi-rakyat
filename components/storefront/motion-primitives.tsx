"use client";

import type { ReactNode } from "react";
import { MotionConfig, motion } from "motion/react";
import { Star } from "lucide-react";

export const ROASTERY_EASE = [0.16, 1, 0.3, 1] as const;

export const ROASTERY_SCROLL_SPRING = {
  stiffness: 180,
  damping: 28,
  mass: 0.35,
} as const;

export const ROASTERY_VIEWPORT = {
  once: true,
  amount: "some" as const,
};

export function StorefrontMotionProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MotionConfig
      reducedMotion="user"
      transition={{ ease: ROASTERY_EASE, duration: 0.45 }}
    >
      {children}
    </MotionConfig>
  );
}

export function EditorialReveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={ROASTERY_VIEWPORT}
      transition={{
        duration: 0.45,
        delay,
        ease: ROASTERY_EASE,
      }}
    >
      {children}
    </motion.div>
  );
}

export function LatestDropGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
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
      {children}
    </motion.div>
  );
}

export function LatestDropItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.45,
            ease: ROASTERY_EASE,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function EditorialCurtainFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0.4,
        clipPath: "inset(6% 0% 0% 0% round 1.5rem)",
      }}
      whileInView={{
        opacity: 1,
        clipPath: "inset(0% 0% 0% 0% round 1.5rem)",
      }}
      viewport={ROASTERY_VIEWPORT}
      transition={{
        duration: 0.65,
        ease: ROASTERY_EASE,
      }}
    >
      <motion.div
        className="relative h-full w-full"
        initial={{ scale: 1.06 }}
        whileInView={{ scale: 1 }}
        viewport={ROASTERY_VIEWPORT}
        transition={{
          duration: 0.72,
          ease: ROASTERY_EASE,
        }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

export function PillarStaggerGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={ROASTERY_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
            delayChildren: 0.06,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function PillarStaggerItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.42,
            ease: ROASTERY_EASE,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function JourneyFlowGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className="relative mt-10"
      initial="hidden"
      whileInView="visible"
      viewport={ROASTERY_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.11,
          },
        },
      }}
    >
      {/* Desktop Bean-to-Bag Connecting Trace Rail (01 -> 02 -> 03) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[42px] right-[16%] left-[16%] z-0 hidden h-px overflow-hidden bg-surface-border/70 md:block"
      >
        <motion.div
          className="h-full w-full origin-left bg-accent/65"
          variants={{
            hidden: { scaleX: 0 },
            visible: {
              scaleX: 1,
              transition: {
                duration: 0.72,
                delay: 0.08,
                ease: ROASTERY_EASE,
              },
            },
          }}
        />
      </div>

      <div className={className}>{children}</div>
    </motion.div>
  );
}

export function JourneyStageCard({
  children,
  className,
  stageIndex,
}: {
  children: ReactNode;
  className?: string;
  stageIndex: number;
}) {
  return (
    <motion.article
      className={className}
      variants={{
        hidden: { opacity: 0, y: 14 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.48,
            ease: ROASTERY_EASE,
          },
        },
      }}
    >
      {/* Subtle sequential copper trace line along the top edge of each stage */}
      <motion.div
        aria-hidden="true"
        className="h-[2px] w-full origin-left bg-accent/55"
        variants={{
          hidden: { scaleX: 0 },
          visible: {
            scaleX: 1,
            transition: {
              duration: 0.45,
              delay: stageIndex * 0.11 + 0.1,
              ease: ROASTERY_EASE,
            },
          },
        }}
      />
      {children}
    </motion.article>
  );
}

export function TestimonialsStaggerGrid({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={ROASTERY_VIEWPORT}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
    >
      {children}
    </motion.div>
  );
}

export function TestimonialRevealCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.article
      className={className}
      variants={{
        hidden: { opacity: 0, y: 12 },
        visible: {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.42,
            ease: ROASTERY_EASE,
          },
        },
      }}
    >
      {children}
    </motion.article>
  );
}

export function AnimatedStarRating({
  rating,
  ariaLabel,
  cardIndex,
}: {
  rating: number;
  ariaLabel: string;
  cardIndex: number;
}) {
  return (
    <div className="flex items-center gap-0.5" aria-label={ariaLabel}>
      {Array.from({ length: 5 }).map((_, starIndex) => {
        const filled = starIndex < rating;

        return (
          <motion.span
            key={starIndex}
            className="inline-flex"
            initial={
              filled ? { opacity: 0.25, scale: 0.9 } : { opacity: 1, scale: 1 }
            }
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={ROASTERY_VIEWPORT}
            transition={{
              duration: 0.24,
              delay: filled ? cardIndex * 0.08 + 0.14 + starIndex * 0.035 : 0,
              ease: ROASTERY_EASE,
            }}
          >
            <Star
              className={
                filled
                  ? "size-4 fill-accent text-accent"
                  : "size-4 text-surface-border"
              }
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </motion.span>
        );
      })}
    </div>
  );
}
