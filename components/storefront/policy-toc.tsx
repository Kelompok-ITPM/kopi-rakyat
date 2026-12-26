"use client";

import {
  useEffect,
  useId,
  useState,
  type MouseEvent,
} from "react";
import { ChevronDown, List } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PolicyTocItem {
  id: string;
  number: string;
  title: string;
}

function jumpToPolicySection(sectionId: string) {
  if (typeof window === "undefined") {
    return;
  }

  const target = document.getElementById(sectionId);
  if (!target) {
    return;
  }

  const prefersReduced =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  target.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });

  window.history.replaceState(null, "", `#${sectionId}`);
}

interface PolicyDesktopTocProps {
  items: readonly PolicyTocItem[];
  heading: string;
}

export function PolicyDesktopToc({ items, heading }: PolicyDesktopTocProps) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    if (items.length === 0 || typeof IntersectionObserver === "undefined") {
      return;
    }

    const elements = items
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => node !== null);

    if (elements.length === 0) {
      return;
    }

    const intersectingIds = new Set<string>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            intersectingIds.add(entry.target.id);
          } else {
            intersectingIds.delete(entry.target.id);
          }
        }

        if (intersectingIds.size > 0) {
          const firstVisible = items.find((item) =>
            intersectingIds.has(item.id),
          );
          if (firstVisible) {
            setActiveId(firstVisible.id);
          }
          return;
        }

        // Keep top item active when scrolled above the first observed threshold
        if (window.scrollY < 160 && items[0]) {
          setActiveId(items[0].id);
        }
      },
      {
        rootMargin: "-18% 0px -65% 0px",
        threshold: 0,
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [items]);

  const handleLinkClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    setActiveId(sectionId);
    jumpToPolicySection(sectionId);
  };

  if (items.length === 0) {
    return null;
  }

  return (
    <div>
      <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-muted">
        {heading}
      </p>

      <nav aria-label={heading} className="mt-3">
        <ol className="space-y-1 border-l border-surface-border">
          {items.map((item) => {
            const isActive = activeId === item.id;

            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={(event) => handleLinkClick(event, item.id)}
                  className={cn(
                    "relative flex min-h-10 items-start gap-2.5 rounded-r-lg py-2 pr-2.5 pl-3 text-xs leading-snug transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                    isActive
                      ? "bg-base/80 font-semibold text-brand"
                      : "font-medium text-copy-muted hover:bg-surface-muted/50 hover:text-copy-primary",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-1.5 bottom-1.5 -left-px w-0.5 rounded-full transition-colors duration-150",
                      isActive ? "bg-brand" : "bg-transparent",
                    )}
                  />
                  <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums">
                    {item.number}
                  </span>
                  <span>{item.title}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}

interface PolicyMobileTocProps {
  items: readonly PolicyTocItem[];
  toggleLabel: string;
}

export function PolicyMobileToc({ items, toggleLabel }: PolicyMobileTocProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingSectionId, setPendingSectionId] = useState<string | null>(null);
  const panelId = useId();

  useEffect(() => {
    if (isOpen || !pendingSectionId) {
      return;
    }

    const targetId = pendingSectionId;
    const frameId = window.requestAnimationFrame(() => {
      jumpToPolicySection(targetId);
      setPendingSectionId(null);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isOpen, pendingSectionId]);

  if (items.length === 0) {
    return null;
  }

  const handleItemClick = (
    event: MouseEvent<HTMLAnchorElement>,
    sectionId: string,
  ) => {
    event.preventDefault();
    setPendingSectionId(sectionId);
    setIsOpen(false);
  };

  return (
    <div className="mt-5 lg:hidden">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => {
          setPendingSectionId(null);
          setIsOpen((prev) => !prev);
        }}
        className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface px-4 py-3 text-left text-sm font-semibold text-copy-primary transition-colors duration-150 hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <span className="inline-flex items-center gap-2.5">
          <List
            className="size-4 shrink-0 text-brand"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{toggleLabel}</span>
          <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-copy-muted tabular-nums">
            {items.length}
          </span>
        </span>

        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-copy-muted transition-transform duration-150 motion-reduce:transition-none",
            isOpen && "rotate-180",
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      {isOpen ? (
        <nav
          id={panelId}
          aria-label={toggleLabel}
          className="mt-2 rounded-2xl border border-surface-border bg-surface p-2"
        >
          <ol className="space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onClick={(event) => handleItemClick(event, item.id)}
                  className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-copy-muted transition-colors duration-150 hover:bg-surface-muted hover:text-copy-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg bg-accent-dim font-mono text-xs font-bold text-brand tabular-nums">
                    {item.number}
                  </span>
                  <span className="leading-snug text-copy-primary">
                    {item.title}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : null}
    </div>
  );
}
