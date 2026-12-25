"use client";

import { useSyncExternalStore } from "react";
import type Lenis from "lenis";

export type HomeNavbarZone = "studio-top" | "studio-scrolled" | "cream";
export type HomeChapterNumber = 1 | 2 | 3 | 4 | 5 | 6;

interface HomeScrollState {
  navbarZone: HomeNavbarZone;
  activeChapter: HomeChapterNumber;
  desktopCurtainCream: boolean;
}

const DEFAULT_STATE: HomeScrollState = {
  navbarZone: "studio-top",
  activeChapter: 1,
  desktopCurtainCream: false,
};

let currentState: HomeScrollState = { ...DEFAULT_STATE };
let activeLenis: Lenis | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeHomeScroll(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getHomeScrollSnapshot(): HomeScrollState {
  return currentState;
}

export function getHomeScrollServerSnapshot(): HomeScrollState {
  return DEFAULT_STATE;
}

export function useHomeScrollState(): HomeScrollState {
  return useSyncExternalStore(
    subscribeHomeScroll,
    getHomeScrollSnapshot,
    getHomeScrollServerSnapshot,
  );
}

export function setHomeNavbarZone(zone: HomeNavbarZone): void {
  if (currentState.navbarZone === zone) {
    return;
  }
  currentState = { ...currentState, navbarZone: zone };
  emit();
}

export function setHomeActiveChapter(chapter: HomeChapterNumber): void {
  if (currentState.activeChapter === chapter) {
    return;
  }
  currentState = { ...currentState, activeChapter: chapter };
  emit();
}

export function setHomeDesktopCurtainCream(isCream: boolean): void {
  if (currentState.desktopCurtainCream === isCream) {
    return;
  }
  const nextZone: HomeNavbarZone = isCream
    ? "cream"
    : typeof window !== "undefined" && window.scrollY > 36
      ? "studio-scrolled"
      : "studio-top";

  currentState = {
    ...currentState,
    desktopCurtainCream: isCream,
    navbarZone: nextZone,
  };
  emit();
}

export function resetHomeScrollState(): void {
  if (
    currentState.navbarZone === DEFAULT_STATE.navbarZone &&
    currentState.activeChapter === DEFAULT_STATE.activeChapter &&
    currentState.desktopCurtainCream === DEFAULT_STATE.desktopCurtainCream
  ) {
    return;
  }
  currentState = { ...DEFAULT_STATE };
  emit();
}

export function registerHomeLenis(instance: Lenis | null): void {
  activeLenis = instance;
}

export function scrollHomeTo(
  target: number | string | HTMLElement,
  options?: { immediate?: boolean; offset?: number },
): void {
  if (typeof window === "undefined") {
    return;
  }

  const prefersReduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const immediate = Boolean(options?.immediate || prefersReduced);
  const offset = options?.offset ?? 0;

  if (activeLenis) {
    activeLenis.scrollTo(target, {
      offset,
      immediate,
      duration: immediate ? 0 : 0.9,
    });
    return;
  }

  if (typeof target === "number") {
    window.scrollTo({
      top: Math.max(0, target + offset),
      behavior: immediate ? "auto" : "smooth",
    });
    return;
  }

  const element =
    typeof target === "string"
      ? document.querySelector<HTMLElement>(target)
      : target;

  if (!element) {
    return;
  }

  const top = element.getBoundingClientRect().top + window.scrollY + offset;
  window.scrollTo({
    top: Math.max(0, top),
    behavior: immediate ? "auto" : "smooth",
  });
}

let desktopCinematicListeners: Set<() => void> | null = null;
let desktopCinematicMedia: MediaQueryList | null = null;
let reducedMotionMedia: MediaQueryList | null = null;

function getDesktopCinematicValue(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }
  if (!desktopCinematicMedia) {
    desktopCinematicMedia = window.matchMedia("(min-width: 1024px)");
  }
  if (!reducedMotionMedia) {
    reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
  }
  return desktopCinematicMedia.matches && !reducedMotionMedia.matches;
}

function subscribeDesktopCinematic(callback: () => void): () => void {
  if (typeof window === "undefined" || !window.matchMedia) {
    return () => {};
  }

  if (!desktopCinematicMedia) {
    desktopCinematicMedia = window.matchMedia("(min-width: 1024px)");
  }
  if (!reducedMotionMedia) {
    reducedMotionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
  }

  if (!desktopCinematicListeners) {
    desktopCinematicListeners = new Set();
    const notifyAll = () => {
      desktopCinematicListeners?.forEach((fn) => fn());
    };
    desktopCinematicMedia.addEventListener("change", notifyAll);
    reducedMotionMedia.addEventListener("change", notifyAll);
  }

  desktopCinematicListeners.add(callback);
  return () => {
    desktopCinematicListeners?.delete(callback);
  };
}

/**
 * Returns true ONLY on desktop (>= 1024px) when prefers-reduced-motion is NOT reduce.
 * Server snapshot is false so SSR & mobile (< 1024px) avoid pinned scroll tracks cleanly.
 */
export function useDesktopCinematicMode(): boolean {
  return useSyncExternalStore(
    subscribeDesktopCinematic,
    getDesktopCinematicValue,
    () => false,
  );
}
