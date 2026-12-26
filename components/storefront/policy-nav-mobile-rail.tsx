"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";

interface PolicyMobileNavRailProps {
  activeKey: string;
  children: ReactNode;
}

export function PolicyMobileNavRail({
  activeKey,
  children,
}: PolicyMobileNavRailProps) {
  const listRef = useRef<HTMLUListElement | null>(null);

  const centerActivePill = useCallback(() => {
    const container = listRef.current;
    if (!container || container.clientWidth === 0) {
      return;
    }

    const activeEl = container.querySelector<HTMLElement>(
      'a[aria-current="page"]',
    );
    if (!activeEl) {
      return;
    }

    const maxScrollLeft = Math.max(
      0,
      container.scrollWidth - container.clientWidth,
    );
    const desiredLeft =
      activeEl.offsetLeft -
      (container.clientWidth - activeEl.offsetWidth) / 2;
    const targetLeft = Math.min(maxScrollLeft, Math.max(0, desiredLeft));

    if (typeof container.scrollTo === "function") {
      container.scrollTo({ left: targetLeft, behavior: "auto" });
    } else {
      container.scrollLeft = targetLeft;
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const frameId = window.requestAnimationFrame(centerActivePill);
    window.addEventListener("resize", centerActivePill);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          centerActivePill();
        }
      });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", centerActivePill);
    };
  }, [activeKey, centerActivePill]);

  return (
    <ul
      ref={listRef}
      className="no-scrollbar relative -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1"
    >
      {children}
    </ul>
  );
}
