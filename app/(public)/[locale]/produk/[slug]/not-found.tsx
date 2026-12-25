"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Coffee } from "lucide-react";
import {
  DEFAULT_LOCALE,
  getDictionary,
  isValidLocale,
  localePath,
} from "@/lib/i18n";

export default function ProductNotFound() {
  const params = useParams<{ locale?: string }>();
  const locale =
    typeof params?.locale === "string" && isValidLocale(params.locale)
      ? params.locale
      : DEFAULT_LOCALE;
  const copy = getDictionary(locale).productDetail;

  return (
    <section className="bg-base py-20 sm:py-28">
      <div className="mx-auto max-w-xl px-4 text-center sm:px-6">
        <div className="mx-auto inline-flex size-14 items-center justify-center rounded-full border border-surface-border bg-surface-muted text-brand">
          <Coffee className="size-6" strokeWidth={1.75} aria-hidden="true" />
        </div>

        <h1 className="mt-5 font-display text-display-section font-semibold leading-[1.14] tracking-[-0.02em] text-copy-primary">
          {copy.notFoundTitle}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-copy-muted sm:text-[1rem]">
          {copy.notFoundDescription}
        </p>

        <div className="mt-7">
          <Link
            href={localePath(locale, "katalog")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-6 py-3 text-sm font-semibold text-brand-foreground transition-colors duration-150 hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-base"
          >
            <ArrowLeft
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{copy.backToCatalogCta}</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
