"use client";

import { ArrowUp } from "lucide-react";
import { scrollHomeTo } from "@/components/storefront/home-scroll-store";

interface FooterBackToTopButtonProps {
  label: string;
  ariaLabel: string;
}

export function FooterBackToTopButton({
  label,
  ariaLabel,
}: FooterBackToTopButtonProps) {
  return (
    <button
      type="button"
      onClick={() => scrollHomeTo(0)}
      aria-label={ariaLabel}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-studio-border-strong bg-studio-elevated px-3.5 py-2 text-xs font-semibold text-studio-foreground transition-colors duration-150 ease-out hover:border-accent-dim hover:bg-accent-dim hover:text-studio focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
    >
      <span>{label}</span>
      <ArrowUp
        className="size-3.5 shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
    </button>
  );
}
