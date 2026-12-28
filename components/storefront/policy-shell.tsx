import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Clock,
  Coffee,
  FileText,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Video,
} from "lucide-react";
import { PolicyNav, type PolicyTab } from "@/components/storefront/policy-nav";
import {
  PolicyDesktopToc,
  PolicyMobileToc,
  type PolicyTocItem,
} from "@/components/storefront/policy-toc";
import {
  localePath,
  type Dictionary,
  type Locale,
  type PolicySection,
} from "@/lib/i18n";

export type PolicyIconKey =
  | "book"
  | "bag"
  | "shield"
  | "video"
  | "camera"
  | "clock"
  | "coffee"
  | "truck"
  | "package"
  | "mappin"
  | "file"
  | "rotate";

const POLICY_ICONS: Record<PolicyIconKey, typeof BookOpen> = {
  book: BookOpen,
  bag: ShoppingBag,
  shield: ShieldCheck,
  video: Video,
  camera: Camera,
  clock: Clock,
  coffee: Coffee,
  truck: Truck,
  package: Package,
  mappin: MapPin,
  file: FileText,
  rotate: RotateCcw,
};

export interface PolicyHighlightItem {
  title: string;
  detail: string;
  icon: PolicyIconKey;
}

interface PolicyPaginationTarget {
  label: string;
  title: string;
  href: string;
}

function getPolicyPagination(
  locale: Locale,
  activeTab: PolicyTab,
  policy: Dictionary["policy"],
): {
  previous: PolicyPaginationTarget | null;
  next: PolicyPaginationTarget;
} {
  if (activeTab === "overview") {
    return {
      previous: null,
      next: {
        label: policy.pagination.nextLabel,
        title: policy.tabs.refund,
        href: localePath(locale, "policy/refund"),
      },
    };
  }

  if (activeTab === "refund") {
    return {
      previous: {
        label: policy.pagination.previousLabel,
        title: policy.tabs.overview,
        href: localePath(locale, "policy"),
      },
      next: {
        label: policy.pagination.nextLabel,
        title: policy.tabs.shipping,
        href: localePath(locale, "policy/shipping"),
      },
    };
  }

  return {
    previous: {
      label: policy.pagination.previousLabel,
      title: policy.tabs.refund,
      href: localePath(locale, "policy/refund"),
    },
    next: {
      label: policy.pagination.backToOverviewLabel,
      title: policy.tabs.overview,
      href: localePath(locale, "policy"),
    },
  };
}

interface PolicyShellProps {
  locale: Locale;
  activeTab: PolicyTab;
  policy: Dictionary["policy"];
  title: string;
  subtitle: string;
  highlights: readonly PolicyHighlightItem[];
  sections: readonly PolicySection[];
  sectionIcons?: readonly PolicyIconKey[];
  beforeSections?: ReactNode;
  sectionFooters?: Readonly<Record<number, ReactNode>>;
  afterSections?: ReactNode;
}

export function PolicyShell({
  locale,
  activeTab,
  policy,
  title,
  subtitle,
  highlights,
  sections,
  sectionIcons,
  beforeSections,
  sectionFooters,
  afterSections,
}: PolicyShellProps) {
  const tocItems: PolicyTocItem[] = sections.map((section, index) => {
    const number = String(index + 1).padStart(2, "0");
    return {
      id: `pasal-${number}`,
      number,
      title: section.title,
    };
  });

  const pagination = getPolicyPagination(locale, activeTab, policy);

  return (
    <div className="bg-base pt-10 pb-14 sm:pt-14 sm:pb-16 lg:pt-16 lg:pb-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Unified Editorial Header */}
        <header className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-brand">
            {policy.eyebrow}
          </p>
          <h1 className="mt-2.5 font-display text-display-page font-semibold leading-[1.12] tracking-[-0.02em] text-copy-primary">
            {title}
          </h1>
          <p className="mt-3 max-w-prose text-[1rem] leading-relaxed text-copy-muted">
            {subtitle}
          </p>
        </header>

        {/* Mobile Single-Row Horizontal 3-Route Pill Nav (< lg) */}
        <PolicyNav
          locale={locale}
          activeTab={activeTab}
          policy={policy}
          variant="mobile"
        />

        {/* At-a-Glance Factual Highlight Strip (3 Cards) */}
        <ul className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {highlights.map((item) => {
            const Icon = POLICY_ICONS[item.icon] ?? BookOpen;

            return (
              <li
                key={item.title}
                className="flex items-start gap-3 rounded-2xl border border-surface-border bg-surface px-4 py-3.5"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-brand">
                  <Icon
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug text-copy-primary">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-copy-muted">
                    {item.detail}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Mobile Collapsible Table of Contents (Closed by default, < lg) */}
        <PolicyMobileToc
          items={tocItems}
          toggleLabel={policy.mobileTocToggle}
        />

        {/* Desktop 2-Column Editorial Read-Mode */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Left Sticky Solid Sidebar (lg+, ZERO backdrop-filter) */}
          <aside className="hidden lg:sticky lg:top-[calc(6rem+var(--kr-announcement-h,0px))] lg:col-span-4 lg:block">
            <div className="rounded-2xl border border-surface-border bg-surface p-5">
              <PolicyNav
                locale={locale}
                activeTab={activeTab}
                policy={policy}
                variant="sidebar"
              />

              <hr className="my-5 border-surface-border" />

              <PolicyDesktopToc
                items={tocItems}
                heading={policy.tocHeading}
              />
            </div>
          </aside>

          {/* Right Main Reading Column */}
          <div className="max-w-3xl lg:col-span-8">
            {beforeSections ? <div className="mb-6">{beforeSections}</div> : null}

            <div className="space-y-6">
              {sections.map((section, index) => {
                const number = String(index + 1).padStart(2, "0");
                const iconKey = sectionIcons?.[index];
                const SectionIcon = iconKey ? POLICY_ICONS[iconKey] : null;
                const extraFooter = sectionFooters?.[index];

                return (
                  <section
                    key={section.title}
                    id={`pasal-${number}`}
                    className="scroll-mt-[calc(5rem+var(--kr-announcement-h,0px))] rounded-2xl border border-surface-border bg-surface p-6 sm:p-8 lg:scroll-mt-[calc(6rem+var(--kr-announcement-h,0px))]"
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim font-mono text-xs font-bold text-brand tabular-nums">
                        {number}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="font-display text-xl font-semibold leading-snug tracking-[-0.015em] text-copy-primary sm:text-2xl">
                            {section.title}
                          </h2>
                          {SectionIcon ? (
                            <SectionIcon
                              className="mt-1 hidden size-4 shrink-0 text-brand/75 sm:block"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>

                        <div className="mt-3 max-w-prose space-y-3 text-[1rem] leading-[1.7] text-copy-muted">
                          {section.paragraphs.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                          ))}
                        </div>

                        {section.bullets && section.bullets.length > 0 ? (
                          <ul className="mt-4 space-y-2.5 border-t border-surface-border pt-4 text-sm leading-relaxed text-copy-primary">
                            {section.bullets.map((bullet) => (
                              <li
                                key={bullet}
                                className="flex items-start gap-2.5"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-2 size-1.5 shrink-0 rounded-full bg-accent"
                                />
                                <span>{bullet}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}

                        {extraFooter ?? null}
                      </div>
                    </div>
                  </section>
                );
              })}
            </div>

            {afterSections ? <div className="mt-8">{afterSections}</div> : null}

            {/* Prev / Next Policy Pagination */}
            <nav
              aria-label={`${policy.pagination.previousLabel} / ${policy.pagination.nextLabel}`}
              className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-2"
            >
              {pagination.previous ? (
                <Link
                  href={pagination.previous.href}
                  className="group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface p-4 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand transition-colors duration-150 group-hover:bg-accent-dim">
                    <ArrowLeft
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 flex-1 text-left">
                    <span className="block text-xs font-medium text-copy-muted">
                      {pagination.previous.label}
                    </span>
                    <span className="mt-0.5 block truncate font-display text-[1rem] font-semibold text-copy-primary transition-colors duration-150 group-hover:text-brand">
                      {pagination.previous.title}
                    </span>
                  </span>
                </Link>
              ) : null}

              <Link
                href={pagination.next.href}
                className={
                  pagination.previous
                    ? "group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface p-4 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    : "group flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface p-4 transition-colors duration-150 ease-out hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand sm:col-start-2"
                }
              >
                <span className="min-w-0 flex-1 text-left">
                  <span className="block text-xs font-medium text-copy-muted">
                    {pagination.next.label}
                  </span>
                  <span className="mt-0.5 block truncate font-display text-[1rem] font-semibold text-copy-primary transition-colors duration-150 group-hover:text-brand">
                    {pagination.next.title}
                  </span>
                </span>
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand transition-colors duration-150 group-hover:bg-accent-dim">
                  <ArrowRight
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </nav>

            {/* Footer Contact Direction Aside */}
            <aside className="mt-6 rounded-2xl border border-surface-border bg-surface-muted/75 p-5 text-sm leading-relaxed text-copy-muted">
              {policy.footerContactHint}
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}
