"use client";

import { useLayoutEffect, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Coffee,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareQuote,
  User,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface AdminShellProps {
  username: string;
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
] as const;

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

function LogoutSubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-danger transition-colors hover:bg-danger/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-60"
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
      <span>{pending ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}

interface AdminNavListProps {
  pathname: string;
  onNavigate?: () => void;
}

function AdminNavList({ pathname, onNavigate }: AdminNavListProps) {
  return (
    <nav aria-label="Navigasi Admin" className="flex flex-1 flex-col gap-1 px-3 py-4">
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
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "bg-surface-muted font-semibold text-brand"
                    : "font-medium text-copy-muted hover:bg-surface-muted/60 hover:text-copy-primary",
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-brand" : "text-copy-muted",
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}

        <li className="pt-2">
          <Separator className="mb-2 bg-surface-border" />
          <form action={logoutAction}>
            <LogoutSubmitButton />
          </form>
        </li>
      </ul>
    </nav>
  );
}

export function AdminShell({ username, children }: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useLayoutEffect(() => {
    return () => setMobileOpen(false);
  }, []);

  const currentSectionTitle = getSectionTitle(pathname);

  return (
    <div className="flex min-h-screen bg-base text-copy-primary">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-surface-border bg-surface">
        <div className="flex h-16 items-center gap-3 border-b border-surface-border px-5">
          <Image
            src="/images/logo.png"
            alt="Logo Kopi Rakyat"
            width={185}
            height={108}
            priority
            className="h-9 w-auto object-contain"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-copy-primary">
              Kopi Rakyat
            </p>
            <p className="truncate text-xs text-copy-muted">Panel Admin</p>
          </div>
        </div>

        <AdminNavList pathname={pathname} />

        <div className="mt-auto border-t border-surface-border p-4">
          <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <User className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-copy-muted">
                Admin aktif
              </p>
              <p className="truncate text-sm font-semibold text-copy-primary">
                {username}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-surface-border bg-surface/95 px-4 backdrop-blur-xs sm:px-6">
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
              <SheetContent
                side="left"
                className="flex w-72 flex-col gap-0 border-r border-surface-border bg-surface p-0"
              >
                <SheetHeader className="border-b border-surface-border px-5 py-4 text-left">
                  <div className="flex items-center gap-3 pr-6">
                    <Image
                      src="/images/logo.png"
                      alt="Logo Kopi Rakyat"
                      width={185}
                      height={108}
                      className="h-9 w-auto object-contain"
                    />
                    <div className="min-w-0">
                      <SheetTitle className="truncate text-sm font-bold text-copy-primary">
                        Kopi Rakyat
                      </SheetTitle>
                      <SheetDescription className="truncate text-xs text-copy-muted">
                        Panel Administrasi
                      </SheetDescription>
                    </div>
                  </div>
                </SheetHeader>

                <AdminNavList
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />

                <div className="mt-auto border-t border-surface-border p-4">
                  <div className="flex items-center gap-3 rounded-xl bg-surface-muted/70 px-3 py-2.5">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
                      <User
                        className="size-4"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-copy-muted">
                        Admin aktif
                      </p>
                      <p className="truncate text-sm font-semibold text-copy-primary">
                        {username}
                      </p>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>

            <div className="flex min-w-0 items-center gap-2.5">
              <Image
                src="/images/logo.png"
                alt="Logo Kopi Rakyat"
                width={185}
                height={108}
                className="h-7 w-auto object-contain lg:hidden"
              />
              <span className="truncate text-sm font-semibold text-copy-primary sm:text-base">
                {currentSectionTitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex max-w-[180px] items-center gap-2 rounded-lg border border-surface-border bg-surface-muted/70 px-3 py-1.5 text-xs font-medium text-copy-primary sm:max-w-xs sm:text-sm">
              <User
                className="size-3.5 shrink-0 text-brand"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="truncate">{username}</span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
