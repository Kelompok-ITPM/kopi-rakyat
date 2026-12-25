"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { ChapterProgressRail } from "@/components/storefront/chapter-progress-rail";
import {
  getHomeScrollSnapshot,
  registerHomeLenis,
  resetHomeScrollState,
  setHomeActiveChapter,
  setHomeNavbarZone,
  type HomeChapterNumber,
} from "@/components/storefront/home-scroll-store";
import type { Dictionary, Locale } from "@/lib/i18n";

const CHAPTER_IDS = [
  "chapter-01",
  "chapter-02",
  "chapter-03",
  "chapter-04",
  "chapter-05",
  "chapter-06",
] as const;

interface HomeScrollShellProps {
  locale: Locale;
  chaptersCopy: Dictionary["landing"]["chapters"];
  children: ReactNode;
}

export function HomeScrollShell({
  locale,
  chaptersCopy,
  children,
}: HomeScrollShellProps) {
  // Desktop-only Lenis Smooth Scroll:
  // Active strictly on (min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }

    const desktopFineQuery = window.matchMedia(
      "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    );

    let lenisInstance: Lenis | null = null;
    let rafId = 0;

    const stopRaf = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startRaf = () => {
      if (!lenisInstance || rafId || document.hidden) {
        return;
      }
      const tick = (time: number) => {
        if (!lenisInstance || document.hidden) {
          rafId = 0;
          return;
        }
        lenisInstance.raf(time);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const destroyLenis = () => {
      stopRaf();
      if (lenisInstance) {
        lenisInstance.destroy();
        lenisInstance = null;
      }
      registerHomeLenis(null);
    };

    const syncLenis = () => {
      if (desktopFineQuery.matches) {
        if (!lenisInstance) {
          lenisInstance = new Lenis({
            lerp: 0.1,
            smoothWheel: true,
            syncTouch: false,
          });
          registerHomeLenis(lenisInstance);
        }
        startRaf();
      } else {
        destroyLenis();
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopRaf();
      } else {
        startRaf();
      }
    };

    syncLenis();
    desktopFineQuery.addEventListener("change", syncLenis);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      desktopFineQuery.removeEventListener("change", syncLenis);
      document.removeEventListener("visibilitychange", handleVisibility);
      destroyLenis();
    };
  }, []);

  // Track active chapter (01–06) and Adaptive Navbar studio/cream zone
  // Emits store updates ONLY on discrete state transitions (zero per-frame React re-renders)
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    let pendingRaf = 0;

    const evaluateZones = () => {
      pendingRaf = 0;
      const scrollY = window.scrollY;
      const viewportHeight = window.innerHeight || 800;
      const navHeight = window.innerWidth >= 768 ? 80 : 64;
      const probeY = viewportHeight * 0.42;

      // 1. Active chapter detection (ignores hidden Next.js Suspense template placeholders with 0x0 bounds)
      let detectedChapter: HomeChapterNumber = 1;
      for (let i = 0; i < CHAPTER_IDS.length; i += 1) {
        const el = document.getElementById(CHAPTER_IDS[i]);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0 && rect.width === 0) continue;
        if (rect.top <= probeY) {
          detectedChapter = (i + 1) as HomeChapterNumber;
        }
      }
      setHomeActiveChapter(detectedChapter);

      // 2. Adaptive Navbar studio vs. cream zone detection (+6px tolerance avoids 1px border gap on mobile anchor landing)
      const snapshot = getHomeScrollSnapshot();
      const creamBoundary = document.getElementById("home-cream-boundary");
      const crossedCreamBoundary = creamBoundary
        ? creamBoundary.getBoundingClientRect().top <= navHeight + 6
        : false;

      if (snapshot.desktopCurtainCream || crossedCreamBoundary) {
        setHomeNavbarZone("cream");
      } else if (scrollY > 36) {
        setHomeNavbarZone("studio-scrolled");
      } else {
        setHomeNavbarZone("studio-top");
      }
    };

    const scheduleEvaluate = () => {
      if (!pendingRaf) {
        pendingRaf = window.requestAnimationFrame(evaluateZones);
      }
    };

    evaluateZones();
    const postHydrateRaf = window.requestAnimationFrame(evaluateZones);
    window.addEventListener("scroll", scheduleEvaluate, { passive: true });
    window.addEventListener("resize", scheduleEvaluate, { passive: true });

    // Re-sync deep hash anchor after desktop pinned layouts settle on initial load
    const initialHash = window.location.hash;
    let hashTimer = 0;
    if (initialHash && CHAPTER_IDS.some((id) => `#${id}` === initialHash)) {
      hashTimer = window.setTimeout(() => {
        const target = document.querySelector<HTMLElement>(initialHash);
        if (target) {
          const isLower =
            initialHash === "#chapter-04" ||
            initialHash === "#chapter-05" ||
            initialHash === "#chapter-06";
          const offset = isLower ? (window.innerWidth >= 768 ? -80 : -64) : 0;
          const top = target.getBoundingClientRect().top + window.scrollY + offset;
          window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
        }
        evaluateZones();
      }, 120);
    }

    return () => {
      window.cancelAnimationFrame(postHydrateRaf);
      if (pendingRaf) {
        window.cancelAnimationFrame(pendingRaf);
      }
      if (hashTimer) {
        window.clearTimeout(hashTimer);
      }
      window.removeEventListener("scroll", scheduleEvaluate);
      window.removeEventListener("resize", scheduleEvaluate);
      resetHomeScrollState();
    };
  }, []);

  return (
    <div className="relative overflow-x-clip">
      <ChapterProgressRail locale={locale} copy={chaptersCopy} />
      {children}
    </div>
  );
}
