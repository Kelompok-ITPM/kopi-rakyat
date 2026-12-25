"use client";

import { useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareQuote,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  children: ReactNode;
}

interface AdminNavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    label: "Ringkasan",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Produk",
    href: "/admin/product",
    icon: Coffee,
  },
  {
    label: "Testimoni",
    href: "/admin/review",
    icon: MessageSquareQuote,
  },
  {
    label: "Keamanan",
    href: "/admin/security",
    icon: ShieldCheck,
  },
] as const;

const STOREFRONT_URL = process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000/id";
const SIDEBAR_COLLAPSED_STORAGE_KEY = "kr_admin_sidebar_collapsed";
const SIDEBAR_COLLAPSED_EVENT = "kr-admin-sidebar-collapsed-change";

let fallbackCollapsedState = false;

function subscribeSidebarCollapsed(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SIDEBAR_COLLAPSED_STORAGE_KEY) {
      callback();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(SIDEBAR_COLLAPSED_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(SIDEBAR_COLLAPSED_EVENT, callback);
  };
}

function getSidebarCollapsedSnapshot(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY);
    if (stored === "true" || stored === "false") {
      return stored === "true";
    }
    return fallbackCollapsedState;
  } catch {
    return fallbackCollapsedState;
  }
}

function getSidebarCollapsedServerSnapshot(): boolean {
  return false;
}

function setSidebarCollapsedPreference(next: boolean): void {
  fallbackCollapsedState = next;
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(next));
  } catch {
    // Fallback to in-memory preference when localStorage is unavailable
  }
  window.dispatchEvent(new Event(SIDEBAR_COLLAPSED_EVENT));
}

function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/admin") {
    return pathname === "/admin";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getSectionTitle(pathname: string): string {
  const activeItem = ADMIN_NAV_ITEMS.find((item) => isNavItemActive(pathname, item.href));
  return activeItem?.label ?? "Panel Admin";
}

function CollapsedTooltip({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 -translate-x-1 whitespace-nowrap rounded-lg bg-copy-primary px-2.5 py-1.5 text-xs font-medium text-brand-foreground opacity-0 shadow-md transition-all duration-150 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
    >
      <span
        aria-hidden="true"
        className="absolute -left-1 top-1/2 size-2 -translate-y-1/2 rotate-45 bg-copy-primary"
      />
      {label}
    </span>
  );
}

function LogoutSubmitButton({ collapsed = false }: { collapsed?: boolean }) {
  const { pending } = useFormStatus();
  const label = pending ? "Keluar..." : "Keluar";

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      aria-label={collapsed ? label : undefined}
      className={cn(
        "group relative flex items-center rounded-xl text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-60",
        collapsed ? "mx-auto size-10 justify-center" : "w-full gap-3 px-3 py-2.5 text-left",
      )}
    >
      {pending ? (
        <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <LogOut className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      )}
      {collapsed ? <CollapsedTooltip label={label} /> : <span>{label}</span>}
    </button>
  );
}

interface AdminNavListProps {
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}

function AdminNavList({ pathname, collapsed = false, onNavigate }: AdminNavListProps) {
  return (
    <nav aria-label="Navigasi Admin" className={cn("flex flex-1 flex-col py-4", collapsed ? "px-2" : "px-3")}>
      <ul className="space-y-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                onClick={onNavigate}
                onNavigate={onNavigate}
                aria-current={active ? "page" : undefined}
                aria-label={collapsed ? item.label : undefined}
                className={cn(
                  "group relative flex items-center rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  collapsed ? "mx-auto size-10 justify-center" : "gap-3 px-3 py-2.5",
                  active
                    ? "bg-surface-muted font-semibold text-brand"
                    : "font-medium text-copy-muted hover:bg-surface-muted/60 hover:text-copy-primary",
                )}
              >
                <Icon className={cn("size-4 shrink-0", active ? "text-brand" : "text-copy-muted")} strokeWidth={1.75} aria-hidden="true" />
                {collapsed ? <CollapsedTooltip label={item.label} /> : <span className="truncate">{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto space-y-1 pt-4">
        <Separator className="mb-2 bg-surface-border" />

        <a
          href={STOREFRONT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          aria-label={collapsed ? "Lihat Toko" : undefined}
          className={cn(
            "group relative flex items-center rounded-xl text-sm font-medium text-copy-muted transition-colors hover:bg-surface-muted/60 hover:text-copy-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
            collapsed ? "mx-auto size-10 justify-center" : "w-full gap-3 px-3 py-2.5",
          )}
        >
          <Store className="size-4 shrink-0 text-copy-muted group-hover:text-copy-primary" strokeWidth={1.75} aria-hidden="true" />
          {collapsed ? (
            <CollapsedTooltip label="Lihat Toko" />
          ) : (
            <>
              <span className="truncate">Lihat Toko</span>
              <ExternalLink className="ml-auto size-3.5 shrink-0 text-copy-muted/70" strokeWidth={1.75} aria-hidden="true" />
            </>
          )}
        </a>

        <form action={logoutAction}>
          <LogoutSubmitButton collapsed={collapsed} />
        </form>
      </div>
    </nav>
  );
}

export function AdminShell({
  adminName,
  adminEmail,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot,
  );

  useLayoutEffect(() => {
    return () => setMobileOpen(false);
  }, []);

  const currentSectionTitle = getSectionTitle(pathname);
  const showSeparateEmail =
    Boolean(adminEmail) &&
    adminEmail.trim().toLowerCase() !== adminName.trim().toLowerCase();
  const collapsedAdminTooltip = showSeparateEmail
    ? `Admin aktif: ${adminName} (${adminEmail})`
    : `Admin aktif: ${adminName}`;

  const handleToggleSidebar = () => {
    setSidebarCollapsedPreference(!collapsed);
  };

  return (
    <div className="flex min-h-screen bg-base text-copy-primary">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-surface-border bg-surface transition-[width] duration-200 ease-out lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:flex-col",
          collapsed ? "lg:w-[72px]" : "lg:w-64",
        )}
      >
        <div
          className={cn(
            "relative flex h-16 shrink-0 items-center border-b border-surface-border",
            collapsed ? "justify-center px-2" : "gap-3 px-5",
          )}
        >
          <Image
            src="/images/logo.png"
            alt="Logo Kopi Rakyat"
            width={185}
            height={108}
            priority
            className={cn("w-auto shrink-0 object-contain transition-all duration-200", collapsed ? "h-7" : "h-9")}
          />
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-copy-primary">Kopi Rakyat</p>
              <p className="truncate text-xs text-copy-muted">Panel Admin</p>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleToggleSidebar}
            aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            className="absolute -right-3.5 top-1/2 z-50 flex size-7 -translate-y-1/2 items-center justify-center rounded-full border border-surface-border bg-surface text-copy-muted shadow-xs transition-colors hover:bg-surface-muted hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            {collapsed ? (
              <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>

        <AdminNavList pathname={pathname} collapsed={collapsed} />

        <div className={cn("shrink-0 border-t border-surface-border", collapsed ? "p-3" : "p-4")}>
          {collapsed ? (
            <button
              type="button"
              aria-label={collapsedAdminTooltip}
              className="group relative mx-auto flex size-10 cursor-default items-center justify-center rounded-xl bg-surface-muted/70 transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <CollapsedTooltip label={collapsedAdminTooltip} />
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-copy-muted">Admin aktif</p>
                <p className="truncate text-sm font-semibold text-copy-primary">{adminName}</p>
                {showSeparateEmail ? (
                  <p className="truncate text-[11px] text-copy-muted">{adminEmail}</p>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out",
          collapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-surface-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6 lg:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Buka menu navigasi admin"
                  className="size-9 rounded-lg border-surface-border bg-surface text-copy-primary hover:bg-surface-muted lg:hidden"
                >
                  <Menu className="size-4" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="flex w-72 flex-col gap-0 border-r border-surface-border bg-surface p-0">
                <SheetHeader className="shrink-0 border-b border-surface-border px-5 py-4 text-left">
                  <div className="flex items-center gap-3 pr-6">
                    <Image src="/images/logo.png" alt="Logo Kopi Rakyat" width={185} height={108} className="h-9 w-auto object-contain" />
                    <div className="min-w-0">
                      <SheetTitle className="truncate text-sm font-bold text-copy-primary">Kopi Rakyat</SheetTitle>
                      <SheetDescription className="truncate text-xs text-copy-muted">Panel Admin</SheetDescription>
                    </div>
                  </div>
                </SheetHeader>

                <AdminNavList pathname={pathname} onNavigate={() => setMobileOpen(false)} />

                <div className="shrink-0 border-t border-surface-border p-4">
                  <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                      <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-copy-muted">Admin aktif</p>
                      <p className="truncate text-sm font-semibold text-copy-primary">{adminName}</p>
                      {showSeparateEmail ? (
                        <p className="truncate text-[11px] text-copy-muted">{adminEmail}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex min-w-0 items-center gap-2.5">
              <Image src="/images/logo.png" alt="Logo Kopi Rakyat" width={185} height={108} className="h-7 w-auto object-contain lg:hidden" />
              <span className="truncate text-sm font-semibold text-copy-primary sm:text-[1rem]">{currentSectionTitle}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
