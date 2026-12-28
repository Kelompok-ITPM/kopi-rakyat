"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, Globe, Menu } from "lucide-react";
import { useHomeScrollState } from "@/components/storefront/home-scroll-store";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  LOCALES,
  localePath,
  switchLocalePath,
  type Dictionary,
  type Locale,
} from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface PublicNavbarProps {
  locale: Locale;
  nav: Dictionary["nav"];
}

interface NavItem {
  key: "home" | "catalog" | "about" | "reviews" | "policy";
  label: string;
  href: string;
}

function isRouteActive(
  pathname: string,
  item: NavItem,
  locale: Locale,
): boolean {
  if (item.key === "home") {
    return pathname === item.href;
  }
  if (item.key === "catalog") {
    const productPrefix = localePath(locale, "produk");
    return (
      pathname === item.href ||
      pathname.startsWith(`${item.href}/`) ||
      pathname === productPrefix ||
      pathname.startsWith(`${productPrefix}/`)
    );
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

interface LanguageSwitcherProps {
  locale: Locale;
  pathname: string;
  nav: Dictionary["nav"];
  compact?: boolean;
  isStudio?: boolean;
}

function LanguageSwitcher({
  locale,
  pathname,
  nav,
  compact = false,
  isStudio = false,
}: LanguageSwitcherProps) {
  const activeLabel = compact
    ? nav.languages[locale].short
    : nav.languages[locale].full;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={nav.languageSwitcherAriaLabel}
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2",
            compact
              ? "min-h-11 px-3 text-xs font-semibold"
              : "h-9 px-3 text-sm font-medium",
            isStudio
              ? "border-studio-border-strong bg-studio-elevated/75 text-studio-foreground hover:bg-studio-elevated focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
              : "border-surface-border bg-surface text-copy-primary hover:bg-surface-muted focus-visible:ring-brand",
          )}
        >
          {!compact && (
            <Globe
              className={cn(
                "size-4 shrink-0 transition-colors duration-200",
                isStudio ? "text-studio-muted" : "text-copy-muted",
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{activeLabel}</span>
          <ChevronDown
            className={cn(
              "size-3.5 shrink-0 transition-colors duration-200",
              isStudio ? "text-studio-muted" : "text-copy-muted",
            )}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>

      {/* Dropdown content stays Light Roastery for effortless scanning */}
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className={cn(
          "rounded-xl border border-surface-border bg-surface p-1 text-copy-primary shadow-sm ring-0",
          compact ? "min-w-28" : "min-w-44",
        )}
      >
        {LOCALES.map((optionLocale) => {
          const selected = optionLocale === locale;
          const targetHref = switchLocalePath(pathname, optionLocale);
          const optionLabel = compact
            ? nav.languages[optionLocale].short
            : nav.languages[optionLocale].full;

          return (
            <DropdownMenuItem
              key={optionLocale}
              asChild
              className={cn(
                "cursor-pointer justify-between rounded-lg px-2.5 py-2 text-sm transition-colors duration-150 focus:bg-surface-muted focus:text-copy-primary",
                selected
                  ? "bg-surface-muted/70 font-semibold text-brand"
                  : "font-medium text-copy-primary",
              )}
            >
              <Link
                href={targetHref}
                hrefLang={optionLocale}
                aria-current={selected ? "true" : undefined}
              >
                <span>{optionLabel}</span>
                {selected && (
                  <Check
                    className="size-4 shrink-0 text-brand"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
              </Link>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function PublicNavbar({ locale, nav }: PublicNavbarProps) {
  const pathname = usePathname() || localePath(locale);
  const { navbarZone } = useHomeScrollState();
  const [mobileOpen, setMobileOpen] = useState(false);

  const normalizedPathname = pathname.replace(/\/+$/, "") || "/";
  const isHomeRoute = LOCALES.some((l) => normalizedPathname === `/${l}`);
  const isStudioVisual = isHomeRoute && navbarZone !== "cream";

  const homeHref = localePath(locale);
  const navItems: readonly NavItem[] = [
    { key: "home", label: nav.home, href: homeHref },
    { key: "catalog", label: nav.catalog, href: localePath(locale, "katalog") },
    { key: "about", label: nav.about, href: localePath(locale, "about-us") },
    { key: "reviews", label: nav.reviews, href: localePath(locale, "review") },
    { key: "policy", label: nav.policy, href: localePath(locale, "policy") },
  ];

  const closeMobileMenu = () => setMobileOpen(false);

  const headerClasses = isHomeRoute
    ? cn(
        "fixed inset-x-0 top-[var(--kr-announcement-h,0px)] z-40 transition-[background-color,border-color,color] duration-300 ease-out motion-reduce:transition-none",
        navbarZone === "studio-top" &&
          "border-b border-transparent bg-transparent text-studio-foreground",
        navbarZone === "studio-scrolled" &&
          "border-b border-studio-border/60 bg-studio/92 text-studio-foreground",
        navbarZone === "cream" &&
          "border-b border-surface-border bg-base/98 text-copy-primary md:bg-base/95 md:backdrop-blur-sm",
      )
    : "sticky top-[var(--kr-announcement-h,0px)] z-40 border-b border-surface-border bg-base/98 text-copy-primary md:bg-base/95 md:backdrop-blur-sm";

  const logoFocusClass = isStudioVisual
    ? "focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
    : "focus-visible:ring-brand";

  return (
    <header className={headerClasses}>
      {/* Luminance-to-alpha white knockout SVG filter so RGB logo.png renders with true transparent background over dark studio without stacking-context black box */}
      <svg
        aria-hidden="true"
        focusable="false"
        className="pointer-events-none fixed h-0 w-0 overflow-hidden"
      >
        <defs>
          <filter
            id="kr-logo-studio-white"
            x="0%"
            y="0%"
            width="100%"
            height="100%"
            colorInterpolationFilters="sRGB"
          >
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -1.15 0 0 1.10 0"
            />
          </filter>
        </defs>
      </svg>

      <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12">
        {/* Desktop 3-Zone Header (>= 768px) */}
        <div className="hidden h-20 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center md:gap-4">
          <div className="flex items-center justify-self-start">
            <Link
              href={homeHref}
              aria-label={nav.logoAriaLabel}
              className={cn(
                "inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2",
                logoFocusClass,
              )}
            >
              <Image
                src="/images/logo.png"
                alt="Kopi Rakyat"
                width={185}
                height={108}
                priority
                style={
                  isStudioVisual
                    ? { filter: "url(#kr-logo-studio-white)" }
                    : undefined
                }
                className={cn(
                  "h-12 w-auto object-contain transition-[filter] duration-300 motion-reduce:transition-none lg:h-14",
                  isStudioVisual
                    ? "mix-blend-screen"
                    : "mix-blend-multiply",
                )}
              />
            </Link>
          </div>

          <nav aria-label={nav.mainNavAriaLabel} className="justify-self-center">
            <ul className="flex items-center gap-1 lg:gap-2">
              {navItems.map((item) => {
                const active = isRouteActive(normalizedPathname, item, locale);

                return (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex items-center rounded-xl px-3 py-2 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2",
                        isStudioVisual
                          ? cn(
                              "focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio",
                              active
                                ? "bg-studio-elevated/85 font-semibold text-studio-foreground"
                                : "font-medium text-studio-foreground/85 hover:bg-studio-elevated/60 hover:text-studio-foreground",
                            )
                          : cn(
                              "focus-visible:ring-brand",
                              active
                                ? "bg-surface-muted/80 font-semibold text-brand"
                                : "font-medium text-copy-muted hover:bg-surface-muted/50 hover:text-copy-primary",
                            ),
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="flex items-center justify-self-end">
            <LanguageSwitcher
              locale={locale}
              pathname={pathname}
              nav={nav}
              isStudio={isStudioVisual}
            />
          </div>
        </div>

        {/* Mobile 3-Zone Header (< 768px) */}
        <div className="grid h-16 grid-cols-3 items-center md:hidden">
          <div className="justify-self-start">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={nav.openMenuAriaLabel}
                  className={cn(
                    "min-h-11 min-w-11 size-11 rounded-xl focus-visible:ring-2",
                    isStudioVisual
                      ? "border border-studio-border-strong bg-studio-elevated/75 text-studio-foreground hover:bg-studio-elevated hover:text-studio-foreground focus-visible:ring-studio-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-studio"
                      : "text-copy-primary hover:bg-surface-muted focus-visible:ring-brand",
                  )}
                >
                  <Menu
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </Button>
              </SheetTrigger>

              {/* Mobile drawer stays Light Roastery for effortless scanning */}
              <SheetContent
                side="left"
                className="flex w-72 flex-col gap-0 border-r border-surface-border bg-base p-0 text-copy-primary"
              >
                <SheetHeader className="border-b border-surface-border px-5 py-4 text-left">
                  <div className="flex items-center gap-3 pr-8">
                    <Image
                      src="/images/logo.png"
                      alt="Kopi Rakyat"
                      width={185}
                      height={108}
                      className="h-8 w-auto object-contain mix-blend-multiply"
                    />
                  </div>
                  <SheetTitle className="sr-only">
                    {nav.mobileMenuTitle}
                  </SheetTitle>
                  <SheetDescription className="sr-only">
                    {nav.mobileMenuDescription}
                  </SheetDescription>
                </SheetHeader>

                <nav
                  aria-label={nav.mobileNavAriaLabel}
                  className="flex-1 px-3 py-4"
                >
                  <ul className="space-y-1">
                    {navItems.map((item) => {
                      const active = isRouteActive(
                        normalizedPathname,
                        item,
                        locale,
                      );

                      return (
                        <li key={item.key}>
                          <Link
                            href={item.href}
                            onClick={closeMobileMenu}
                            onNavigate={closeMobileMenu}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-11 items-center rounded-xl px-3.5 py-2.5 text-sm transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                              active
                                ? "bg-surface-muted font-semibold text-brand"
                                : "font-medium text-copy-muted hover:bg-surface-muted/60 hover:text-copy-primary",
                            )}
                          >
                            {item.label}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </SheetContent>
            </Sheet>
          </div>

          <div className="justify-self-center">
            <Link
              href={homeHref}
              aria-label={nav.logoAriaLabel}
              className={cn(
                "inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2",
                logoFocusClass,
              )}
            >
              <Image
                src="/images/logo.png"
                alt="Kopi Rakyat"
                width={185}
                height={108}
                priority
                style={
                  isStudioVisual
                    ? { filter: "url(#kr-logo-studio-white)" }
                    : undefined
                }
                className={cn(
                  "h-10 w-auto object-contain transition-[filter] duration-300 motion-reduce:transition-none",
                  isStudioVisual
                    ? "mix-blend-screen"
                    : "mix-blend-multiply",
                )}
              />
            </Link>
          </div>

          <div className="justify-self-end">
            <LanguageSwitcher
              locale={locale}
              pathname={pathname}
              nav={nav}
              compact
              isStudio={isStudioVisual}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
