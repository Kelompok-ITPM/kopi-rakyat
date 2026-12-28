"use client";

import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { AnnouncementTone } from "@/generated/prisma/enums";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface AnnouncementBarProps {
  locale: Locale;
  enabled: boolean;
  tone: AnnouncementTone;
  textId: string | null;
  textEn: string | null;
  href: string | null;
  ctaId: string | null;
  ctaEn: string | null;
  updatedAt: string;
}

const DISMISS_EVENT = "kr-announcement-dismiss-change";

function getDismissKey(updatedAt: string): string {
  return `kr_announcement_dismissed:${updatedAt}`;
}

function subscribeDismiss(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith("kr_announcement_dismissed:")) {
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(DISMISS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(DISMISS_EVENT, callback);
  };
}

function resolveAnnouncementHref(href: string, locale: Locale): {
  resolved: string;
  isExternal: boolean;
} {
  if (href.startsWith("https://")) {
    return { resolved: href, isExternal: true };
  }
  if (href.startsWith("/id") || href.startsWith("/en")) {
    return { resolved: href, isExternal: false };
  }
  const normalized = href.startsWith("/") ? href : `/${href}`;
  return { resolved: `/${locale}${normalized}`, isExternal: false };
}

export function AnnouncementBar({
  locale,
  enabled,
  tone,
  textId,
  textEn,
  href,
  ctaId,
  ctaEn,
  updatedAt,
}: AnnouncementBarProps) {
  const pathname = usePathname();
  const barRef = useRef<HTMLDivElement | null>(null);
  const dismissKey = getDismissKey(updatedAt);

  const message = (locale === "en" ? textEn : textId)?.trim() || "";
  const ctaLabel = (locale === "en" ? ctaEn : ctaId)?.trim() || "";

  const isDismissed = useSyncExternalStore(
    subscribeDismiss,
    () => {
      if (typeof window === "undefined") return false;
      try {
        return window.sessionStorage.getItem(dismissKey) === "1";
      } catch {
        return false;
      }
    },
    () => false,
  );

  const visible = enabled && message.length > 0 && !isDismissed;
  const isHomeRoute = pathname === "/id" || pathname === "/en";

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!visible) {
      root.style.setProperty("--kr-announcement-h", "0px");
      return;
    }

    const node = barRef.current;
    if (!node) {
      return;
    }

    const syncHeight = () => {
      const h = Math.round(node.getBoundingClientRect().height);
      root.style.setProperty("--kr-announcement-h", `${h}px`);
    };

    syncHeight();

    if (typeof ResizeObserver === "undefined") {
      return () => {
        root.style.setProperty("--kr-announcement-h", "0px");
      };
    }

    const observer = new ResizeObserver(syncHeight);
    observer.observe(node);

    return () => {
      observer.disconnect();
      root.style.setProperty("--kr-announcement-h", "0px");
    };
  }, [visible, message, ctaLabel]);

  if (!visible) {
    return null;
  }

  function handleDismiss() {
    try {
      window.sessionStorage.setItem(dismissKey, "1");
    } catch {
      // Ignore storage failures
    }
    document.documentElement.style.setProperty("--kr-announcement-h", "0px");
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }

  const isCopper = tone === AnnouncementTone.COPPER;
  const resolvedLink = href ? resolveAnnouncementHref(href, locale) : null;

  return (
    <div
      ref={barRef}
      role="region"
      aria-label={locale === "en" ? "Store announcement" : "Pengumuman toko"}
      className={cn(
        "inset-x-0 top-0 z-50 flex min-h-10 w-full items-center justify-between gap-2 px-3 py-1 text-xs sm:px-6 lg:px-10 xl:px-12",
        isHomeRoute ? "fixed" : "sticky",
        isCopper
          ? "border-b border-[#5C3A21] bg-[#DF944D] text-[#1C1613]"
          : "border-b border-[#3B302A] bg-[#261F1B] text-[#FAF7F2]",
      )}
    >
      <div className="hidden w-11 shrink-0 sm:block" aria-hidden="true" />

      <div className="flex flex-1 flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-center leading-snug">
        <span className="font-medium">{message}</span>
        {resolvedLink && ctaLabel ? (
          resolvedLink.isExternal ? (
            <a
              href={resolvedLink.resolved}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2",
                isCopper
                  ? "decoration-[#1C1613] focus-visible:ring-[#1C1613]"
                  : "text-[#F6E6D4] decoration-[#DF944D] focus-visible:ring-[#FAF7F2]",
              )}
            >
              {ctaLabel} →
            </a>
          ) : (
            <Link
              href={resolvedLink.resolved}
              className={cn(
                "font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2",
                isCopper
                  ? "decoration-[#1C1613] focus-visible:ring-[#1C1613]"
                  : "text-[#F6E6D4] decoration-[#DF944D] focus-visible:ring-[#FAF7F2]",
              )}
            >
              {ctaLabel} →
            </Link>
          )
        ) : null}
      </div>

      <button
        type="button"
        onClick={handleDismiss}
        aria-label={
          locale === "en" ? "Dismiss announcement" : "Tutup pengumuman"
        }
        className={cn(
          "inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-2",
          isCopper
            ? "text-[#1C1613] hover:bg-[#1C1613]/10 focus-visible:ring-[#1C1613]"
            : "text-[#FAF7F2] hover:bg-[#302722] focus-visible:ring-[#FAF7F2]",
        )}
      >
        <span
          className={cn(
            "flex size-7 items-center justify-center rounded-lg border",
            isCopper ? "border-[#5C3A21]/60" : "border-[#78685C]",
          )}
        >
          <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
