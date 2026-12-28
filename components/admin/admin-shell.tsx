"use client";

import {
  useEffect,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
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
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Store,
  User,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import {
  AdminCommandPalette,
  type CommandPaletteProductSummary,
} from "@/components/admin/admin-command-palette";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  adminName: string;
  adminEmail: string;
  twoFactorEnabled: boolean;
  productSummaries: CommandPaletteProductSummary[];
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
    label: "Pengaturan Toko",
    href: "/admin/settings",
    icon: SlidersHorizontal,
  },
  {
    label: "Keamanan",
    href: "/admin/security",
    icon: ShieldCheck,
  },
] as const;

const STOREFRONT_URL =
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000/id";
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
  const activeItem = ADMIN_NAV_ITEMS.find((item) =>
    isNavItemActive(pathname, item.href),
  );
  return activeItem?.label ?? "Panel Admin";
}

function CollapsedTooltip({ label }: { label: string }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 -translate-x-1 whitespace-nowrap rounded-lg border border-admin-border-strong bg-admin-canvas px-2.5 py-1.5 text-xs font-medium text-admin-fg opacity-0 shadow-xl transition-all duration-150 ease-out group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
    >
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
        "group relative flex min-h-11 items-center rounded-xl text-sm font-medium text-admin-danger transition-colors hover:bg-admin-danger-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper disabled:pointer-events-none disabled:opacity-60",
        collapsed
          ? "mx-auto size-11 justify-center"
          : "w-full gap-3 px-3 py-2.5 text-left",
      )}
    >
      {pending ? (
        <Loader2
          className="size-4 shrink-0 animate-spin"
          strokeWidth={1.75}
          aria-hidden="true"
        />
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

function AdminNavList({
  pathname,
  collapsed = false,
  onNavigate,
}: AdminNavListProps) {
  return (
    <nav
      aria-label="Navigasi Admin"
      className={cn("flex flex-1 flex-col py-4", collapsed ? "px-2" : "px-3")}
    >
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
                  "group relative flex min-h-11 items-center rounded-xl text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                  collapsed
                    ? "mx-auto size-11 justify-center"
                    : "gap-3 px-3 py-2.5",
                  active
                    ? "bg-admin-subtle font-semibold text-admin-fg"
                    : "font-medium text-admin-fg-muted hover:bg-admin-subtle/60 hover:text-admin-fg",
                )}
              >
                {active ? (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-admin-copper"
                  />
                ) : null}
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active
                      ? "text-admin-copper"
                      : "text-admin-fg-muted group-hover:text-admin-fg",
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {collapsed ? (
                  <CollapsedTooltip label={item.label} />
                ) : (
                  <span className="truncate">{item.label}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mt-auto space-y-1 pt-4">
        <Separator className="mb-2 bg-admin-border" />

        <a
          href={STOREFRONT_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          aria-label={collapsed ? "Lihat Toko" : undefined}
          className={cn(
            "group relative flex min-h-11 items-center rounded-xl text-sm font-medium text-admin-fg-muted transition-colors hover:bg-admin-subtle/60 hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
            collapsed
              ? "mx-auto size-11 justify-center"
              : "w-full gap-3 px-3 py-2.5",
          )}
        >
          <Store
            className="size-4 shrink-0 text-admin-fg-muted group-hover:text-admin-fg"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          {collapsed ? (
            <CollapsedTooltip label="Lihat Toko" />
          ) : (
            <>
              <span className="truncate">Lihat Toko</span>
              <ExternalLink
                className="ml-auto size-3.5 shrink-0 text-admin-fg-muted"
                strokeWidth={1.75}
                aria-hidden="true"
              />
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
  twoFactorEnabled,
  productSummaries,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const collapsed = useSyncExternalStore(
    subscribeSidebarCollapsed,
    getSidebarCollapsedSnapshot,
    getSidebarCollapsedServerSnapshot,
  );

  useLayoutEffect(() => {
    return () => setMobileOpen(false);
  }, []);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    }

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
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
    <div className="flex min-h-screen bg-admin-canvas text-admin-fg">
      {/* Skip Link (WCAG 2.2 SC 2.4.1) */}
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:inline-flex focus:min-h-11 focus:items-center focus:rounded-xl focus:bg-admin-copper focus:px-4 focus:text-sm focus:font-semibold focus:text-admin-copper-fg focus:outline-none focus:ring-2 focus:ring-admin-fg"
      >
        Lewati ke konten utama
      </a>

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-admin-border bg-admin-surface transition-[width] duration-200 ease-out motion-reduce:transition-none lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:flex lg:flex-col",
          collapsed ? "lg:w-[72px]" : "lg:w-64",
        )}
      >
        <div
          className={cn(
            "relative flex h-16 shrink-0 items-center border-b border-admin-border",
            collapsed ? "justify-center px-2" : "gap-3 px-4",
          )}
        >
          <Image
            src="/images/logo.png"
            alt="Logo Kopi Rakyat"
            width={185}
            height={108}
            priority
            style={{ filter: "url(#kr-admin-logo-white)" }}
            className={cn(
              "w-auto shrink-0 object-contain mix-blend-screen transition-all duration-200 motion-reduce:transition-none",
              collapsed ? "h-7" : "h-9",
            )}
          />
          {!collapsed ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-admin-fg">
                Kopi Rakyat
              </p>
              <p className="truncate font-mono text-[11px] text-admin-cream">
                Panel Admin
              </p>
            </div>
          ) : null}

          <button
            type="button"
            onClick={handleToggleSidebar}
            aria-label={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Perluas sidebar" : "Perkecil sidebar"}
            className="absolute -right-5 top-1/2 z-50 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-admin-fg-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            <span className="flex size-7 items-center justify-center rounded-full border border-admin-border-strong bg-admin-surface text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg">
              {collapsed ? (
                <ChevronRight
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <ChevronLeft
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </span>
          </button>
        </div>

        <AdminNavList pathname={pathname} collapsed={collapsed} />

        <div
          className={cn(
            "shrink-0 border-t border-admin-border",
            collapsed ? "p-2.5" : "p-3.5",
          )}
        >
          {collapsed ? (
            <button
              type="button"
              aria-label={collapsedAdminTooltip}
              className="group relative mx-auto flex size-11 cursor-default items-center justify-center rounded-xl border border-admin-border bg-admin-subtle/80 transition-colors hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-admin-copper text-admin-copper-fg">
                <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <CollapsedTooltip label={collapsedAdminTooltip} />
            </button>
          ) : (
            <div className="flex items-center gap-3 rounded-xl border border-admin-border bg-admin-subtle/80 px-3 py-2.5">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-admin-copper text-admin-copper-fg">
                <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-admin-fg-muted">
                  Admin aktif
                </p>
                <p className="truncate text-sm font-semibold text-admin-fg">
                  {adminName}
                </p>
                {showSeparateEmail ? (
                  <p className="truncate font-mono text-[11px] text-admin-fg-muted">
                    {adminEmail}
                  </p>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-200 ease-out motion-reduce:transition-none",
          collapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        {/* Solid Topbar — ZERO backdrop-filter, NO duplicate username pill */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-admin-border bg-admin-surface px-4 sm:px-6 lg:px-7">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Buka menu navigasi admin"
                  className="size-11 shrink-0 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle hover:text-admin-fg lg:hidden"
                >
                  <Menu className="size-5" strokeWidth={1.75} aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent
                side="left"
                showCloseButton={false}
                className="admin-console-dark flex flex-col gap-0 border-r border-admin-border bg-admin-surface p-0 text-admin-fg data-[side=left]:w-72! data-[side=left]:sm:max-w-xs!"
              >
                <SheetHeader className="relative shrink-0 border-b border-admin-border px-5 py-4 pr-16 text-left">
                  <div className="flex items-center gap-3">
                    <Image
                      src="/images/logo.png"
                      alt="Logo Kopi Rakyat"
                      width={185}
                      height={108}
                      style={{ filter: "url(#kr-admin-logo-white)" }}
                      className="h-9 w-auto object-contain mix-blend-screen"
                    />
                    <div className="min-w-0">
                      <SheetTitle className="truncate text-sm font-bold text-admin-fg">
                        Kopi Rakyat
                      </SheetTitle>
                      <SheetDescription className="truncate font-mono text-[11px] text-admin-cream">
                        Panel Admin
                      </SheetDescription>
                    </div>
                  </div>
                  <SheetClose asChild>
                    <button
                      type="button"
                      aria-label="Tutup panel"
                      className="absolute right-3 top-3 inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                    >
                      <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </SheetClose>
                </SheetHeader>

                <AdminNavList
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />

                <div className="shrink-0 border-t border-admin-border p-4">
                  <div className="flex items-center gap-3 rounded-xl border border-admin-border bg-admin-subtle/80 px-3 py-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-admin-copper text-admin-copper-fg">
                      <User
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-admin-fg-muted">
                        Admin aktif
                      </p>
                      <p className="truncate text-sm font-semibold text-admin-fg">
                        {adminName}
                      </p>
                      {showSeparateEmail ? (
                        <p className="truncate font-mono text-[11px] text-admin-fg-muted">
                          {adminEmail}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <Image
              src="/images/logo.png"
              alt="Logo Kopi Rakyat"
              width={185}
              height={108}
              style={{ filter: "url(#kr-admin-logo-white)" }}
              className="h-7 w-auto shrink-0 object-contain mix-blend-screen lg:hidden"
            />

            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-admin-fg-muted lg:inline">
                Panel Admin
              </span>
              <span
                aria-hidden="true"
                className="hidden text-admin-border-strong lg:inline"
              >
                /
              </span>
              <span className="truncate font-semibold text-admin-fg">
                {currentSectionTitle}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Desktop Command Palette trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Buka Command Palette (Cari cepat)"
              className="hidden min-h-11 items-center gap-3 rounded-xl border border-admin-border-strong bg-admin-canvas px-3.5 text-sm text-admin-fg-muted transition-colors hover:border-admin-copper/80 hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper sm:inline-flex"
            >
              <Search
                className="size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="hidden md:inline">Cari aksi atau halaman...</span>
              <span className="md:hidden">Cari...</span>
              <kbd className="rounded-md border border-admin-border bg-admin-subtle px-1.5 py-0.5 font-mono text-[11px] font-medium text-admin-cream">
                Ctrl K
              </kbd>
            </button>

            {/* Mobile Command Palette trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Buka Command Palette (Cari cepat)"
              className="inline-flex size-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper sm:hidden"
            >
              <Search className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>

            {/* Compact 2FA status indicator */}
            <Link
              href="/admin/security"
              aria-label={
                twoFactorEnabled
                  ? "Status 2FA Aktif — Kelola keamanan"
                  : "Status 2FA Nonaktif — Aktifkan keamanan"
              }
              className={cn(
                "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                twoFactorEnabled
                  ? "border-admin-success-border bg-admin-success-tint text-admin-success hover:brightness-110"
                  : "border-admin-warning-border bg-admin-warning-tint text-admin-warning hover:brightness-110",
              )}
            >
              {twoFactorEnabled ? (
                <ShieldCheck
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="size-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span className="hidden sm:inline">
                {twoFactorEnabled ? "2FA Aktif" : "2FA Nonaktif"}
              </span>
            </Link>
          </div>
        </header>

        <main
          id="admin-main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 p-4 focus:outline-none sm:p-6"
        >
          {children}
        </main>
      </div>

      <AdminCommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        products={productSummaries}
      />
    </div>
  );
}
