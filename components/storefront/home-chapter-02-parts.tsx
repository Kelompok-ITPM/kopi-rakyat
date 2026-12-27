"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { normalizeRoastSpectrum } from "@/lib/roast";
import { cn } from "@/lib/utils";

/**
 * Shared building blocks for Home Chapter 02 "Living Studio" (desktop GSAP stage + mobile swipe stage).
 * Everything here is CSS-transition driven (transform / opacity / translate only) so it stays
 * cheap on 4GB RAM Android devices and collapses to a static state under prefers-reduced-motion.
 */

export type VariantAmbientKey =
  | "caramel"
  | "ember"
  | "citrus"
  | "molasses"
  | "honey";

/** Semantic ambient glow tokens defined in app/globals.css (decorative light only, never behind text). */
export const AMBIENT_COLOR_VAR: Record<VariantAmbientKey, string> = {
  caramel: "var(--color-ambient-caramel)",
  ember: "var(--color-ambient-ember)",
  citrus: "var(--color-ambient-citrus)",
  molasses: "var(--color-ambient-molasses)",
  honey: "var(--color-ambient-honey)",
};

export function ambientGlowBackground(
  ambient: VariantAmbientKey,
  position = "68% 54%",
  strength = 38,
): string {
  return `radial-gradient(58% 62% at ${position}, color-mix(in oklab, ${AMBIENT_COLOR_VAR[ambient]} ${strength}%, transparent) 0%, transparent 72%)`;
}

export function splitTastingNotes(notes: string): string[] {
  return notes
    .split(",")
    .map((note) => note.trim())
    .filter(Boolean)
    .slice(0, 4);
}

/** Maps the shared 4-step roast spectrum onto the 3-step Chapter 02 meter (Medium → Medium-Dark → Dark). */
export function roastMeterIndex(roastLevel: string): 0 | 1 | 2 {
  const { step } = normalizeRoastSpectrum(roastLevel);
  if (step <= 2) return 0;
  if (step === 3) return 1;
  return 2;
}

/**
 * Flips to true one animation frame after mount so CSS transitions can play their entrance.
 * Returns true immediately under prefers-reduced-motion (static, instantly legible).
 */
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

/** Direct matchMedia subscription (never null, unlike motion's hook) so reduced-motion is reliable on first client render. */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);
}

export function useMountArmed(): boolean {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setArmed(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return armed || Boolean(prefersReducedMotion);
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

/** Cursor-driven effects (tilt, spotlight, custom cursor, magnetic CTA) only run on fine pointers. */
export function useFinePointer(): boolean {
  return useSyncExternalStore(subscribeFinePointer, getFinePointer, () => false);
}

interface RoastMeterProps {
  roastLevel: string;
  label: string;
  stops: [string, string, string];
  visible: boolean;
  flowing?: boolean;
  className?: string;
}

export function RoastMeter({
  roastLevel,
  label,
  stops,
  visible,
  flowing = false,
  className,
}: RoastMeterProps) {
  const index = roastMeterIndex(roastLevel);
  const fill = visible ? (index + 1) / 3 : 0;
  const markerOffset = (fill - 1) * 100;

  return (
    <div
      role="img"
      aria-label={`${label}: ${stops[index]}`}
      className={cn("w-full max-w-sm", className)}
    >
      <div className="flex items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.1em]">
        <span className="text-studio-muted">{label}</span>
        <span className="text-studio-foreground">{stops[index]}</span>
      </div>

      <div className="relative mt-2.5 h-3">
        <div className="absolute inset-x-0 top-1/2 h-1.5 -translate-y-1/2 overflow-hidden rounded-full bg-studio-border">
          <div
            className={cn(
              "relative h-full w-full origin-left overflow-hidden rounded-full bg-accent transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
              flowing && "kr-roast-flow",
            )}
            style={{ transform: `scaleX(${fill})` }}
          />
        </div>

        <div
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          style={{ transform: `translateX(${markerOffset}%)` }}
        >
          <span className="absolute top-1/2 right-0 size-3 translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-studio bg-studio-foreground" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="mt-2 grid grid-cols-3 text-[10px] font-medium uppercase tracking-[0.08em]"
      >
        {stops.map((stop, stopIndex) => (
          <span
            key={stop}
            className={cn(
              "transition-colors duration-300",
              stopIndex === 1 && "text-center",
              stopIndex === 2 && "text-right",
              stopIndex === index ? "text-studio-foreground" : "text-studio-muted/70",
            )}
          >
            {stop}
          </span>
        ))}
      </div>
    </div>
  );
}

interface NoteChipsProps {
  notes: string;
  label: string;
  ambient: VariantAmbientKey;
  visible: boolean;
  className?: string;
}

export function NoteChips({
  notes,
  label,
  ambient,
  visible,
  className,
}: NoteChipsProps) {
  const items = splitTastingNotes(notes);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className={className}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-studio-muted">
        {label}
      </p>
      <ul className="mt-2.5 flex flex-wrap gap-2">
        {items.map((note, index) => (
          <li
            key={note}
            style={{ transitionDelay: visible ? `${140 + index * 90}ms` : "0ms" }}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border border-studio-border-strong bg-studio-elevated px-3 py-1.5 text-xs font-medium text-studio-foreground transition-[opacity,translate,scale] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
              visible
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-2 scale-95 opacity-0",
            )}
          >
            <span
              aria-hidden="true"
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: AMBIENT_COLOR_VAR[ambient] }}
            />
            {note}
          </li>
        ))}
      </ul>
    </div>
  );
}
