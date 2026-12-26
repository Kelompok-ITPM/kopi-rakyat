import Link from "next/link";
import { FileText, RotateCcw, Truck } from "lucide-react";
import { PolicyMobileNavRail } from "@/components/storefront/policy-nav-mobile-rail";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type PolicyTab = "overview" | "refund" | "shipping";

interface PolicyNavProps {
  locale: Locale;
  activeTab: PolicyTab;
  policy: Dictionary["policy"];
  variant?: "mobile" | "sidebar";
}

export function PolicyNav({
  locale,
  activeTab,
  policy,
  variant = "mobile",
}: PolicyNavProps) {
  const items: readonly {
    key: PolicyTab;
    label: string;
    href: string;
    icon: typeof FileText;
  }[] = [
    {
      key: "overview",
      label: policy.tabs.overview,
      href: localePath(locale, "policy"),
      icon: FileText,
    },
    {
      key: "refund",
      label: policy.tabs.refund,
      href: localePath(locale, "policy/refund"),
      icon: RotateCcw,
    },
    {
      key: "shipping",
      label: policy.tabs.shipping,
      href: localePath(locale, "policy/shipping"),
      icon: Truck,
    },
  ];

  if (variant === "sidebar") {
    return (
      <div>
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-copy-muted">
          {policy.sidebarRoutesHeading}
        </p>

        <nav aria-label={policy.navAriaLabel} className="mt-3">
          <ul className="space-y-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = item.key === activeTab;

              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                      active
                        ? "bg-brand font-semibold text-brand-foreground"
                        : "font-medium text-copy-muted hover:bg-surface-muted hover:text-copy-primary",
                    )}
                  >
                    <Icon
                      className={cn(
                        "size-4 shrink-0",
                        active ? "text-brand-foreground" : "text-copy-muted",
                      )}
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span className="leading-snug">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    );
  }

  return (
    <nav aria-label={policy.navAriaLabel} className="mt-6 lg:hidden">
      <PolicyMobileNavRail activeKey={activeTab}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeTab;

          return (
            <li key={item.key} className="shrink-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "border-brand bg-brand font-semibold text-brand-foreground"
                    : "border-surface-border bg-surface font-medium text-copy-muted hover:border-brand/40 hover:text-copy-primary",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-brand-foreground" : "text-copy-muted",
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="whitespace-nowrap">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </PolicyMobileNavRail>
    </nav>
  );
}
