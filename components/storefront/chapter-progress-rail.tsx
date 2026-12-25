"use client";

import Link from "next/link";
import { Coffee } from "lucide-react";
import {
  scrollHomeTo,
  useHomeScrollState,
  type HomeChapterNumber,
} from "@/components/storefront/home-scroll-store";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ChapterProgressRailProps {
  locale: Locale;
  copy: Dictionary["landing"]["chapters"];
}

export function ChapterProgressRail({
  locale,
  copy,
}: ChapterProgressRailProps) {
  const { activeChapter, navbarZone } = useHomeScrollState();
  const isStudio = navbarZone !== "cream";

  const handleJump = (chapterId: string, chapterNum: HomeChapterNumber) => {
    // Chapters 01–03 start flush under the fixed navbar; 04–06 clear the 80px desktop header
    const offset = chapterNum <= 3 ? 0 : -80;
    scrollHomeTo(`#${chapterId}`, { offset });
  };

  return (
    <nav
      aria-label={copy.railAriaLabel}
      className="fixed top-1/2 right-5 z-30 hidden -translate-y-1/2 flex-col items-center xl:flex"
    >
      <div
        className={cn(
          "flex flex-col items-center gap-1.5 rounded-full border p-1.5 transition-[background-color,border-color,box-shadow] duration-300 ease-out motion-reduce:transition-none",
          isStudio
            ? "border-studio-border-strong bg-studio-elevated/90"
            : "border-surface-border bg-surface/95 shadow-[0_10px_28px_-14px_color-mix(in_srgb,var(--color-copy-primary)_20%,transparent)]",
        )}
      >
        <ul className="flex flex-col items-center gap-1">
          {copy.items.map((item, idx) => {
            const chapterNum = (idx + 1) as HomeChapterNumber;
            const isActive = activeChapter === chapterNum;

            return (
              <li key={item.id} className="relative">
                <button
                  type="button"
                  onClick={() => handleJump(item.id, chapterNum)}
                  aria-label={item.ariaLabel}
                  aria-current={isActive ? "location" : undefined}
                  className={cn(
                    "group relative flex size-9 cursor-pointer items-center justify-center rounded-full font-mono text-[11px] font-semibold tracking-[0.02em] tabular-nums transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2",
                    isStudio
                      ? cn(
                          "focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                          isActive
                            ? "bg-base text-copy-primary font-bold"
                            : "text-studio-muted hover:bg-studio hover:text-studio-foreground",
                        )
                      : cn(
                          "focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
                          isActive
                            ? "bg-brand text-brand-foreground font-bold"
                            : "text-copy-muted hover:bg-surface-muted hover:text-copy-primary",
                        ),
                  )}
                >
                  <span>{item.number}</span>

                  {/* Left-side hover/focus label tooltip */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg border px-2.5 py-1 font-sans text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100",
                      isStudio
                        ? "border-studio-border-strong bg-studio-elevated text-studio-foreground"
                        : "border-surface-border bg-surface text-copy-primary shadow-sm",
                    )}
                  >
                    {item.label}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <span
          aria-hidden="true"
          className={cn(
            "my-0.5 h-px w-5 transition-colors duration-300",
            isStudio ? "bg-studio-border-strong/80" : "bg-surface-border",
          )}
        />

        <Link
          href={localePath(locale, "katalog")}
          aria-label={copy.catalogShortcutAriaLabel}
          className={cn(
            "group relative flex size-9 items-center justify-center rounded-full transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2",
            isStudio
              ? "text-accent-dim hover:bg-base hover:text-copy-primary focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
              : "text-brand hover:bg-brand hover:text-brand-foreground focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
          )}
        >
          <Coffee className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute right-full mr-3 whitespace-nowrap rounded-lg border px-2.5 py-1 font-sans text-xs font-semibold opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100",
              isStudio
                ? "border-studio-border-strong bg-studio-elevated text-studio-foreground"
                : "border-surface-border bg-surface text-copy-primary shadow-sm",
            )}
          >
            {copy.catalogShortcutLabel}
          </span>
        </Link>
      </div>
    </nav>
  );
}
