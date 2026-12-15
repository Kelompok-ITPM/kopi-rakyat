import Link from "next/link";
import { FileText, RotateCcw, Truck } from "lucide-react";
import { localePath, type Dictionary, type Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type PolicyTab = "overview" | "refund" | "shipping";

interface PolicyNavProps {
  locale: Locale;
  activeTab: PolicyTab;
  policy: Dictionary["policy"];
}

export function PolicyNav({ locale, activeTab, policy }: PolicyNavProps) {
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

  return (
    <nav aria-label={policy.navAriaLabel} className="mt-8">
      <ul className="flex flex-wrap gap-2 rounded-2xl border border-surface-border bg-surface-muted p-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = item.key === activeTab;

          return (
            <li key={item.key} className="flex-1 sm:flex-none">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "bg-brand font-semibold text-brand-foreground"
                    : "font-medium text-copy-muted hover:bg-surface hover:text-copy-primary",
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
      </ul>
    </nav>
  );
}
