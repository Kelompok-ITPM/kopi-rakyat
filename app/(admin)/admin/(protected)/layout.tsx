import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: {
    default: "Admin Kopi Rakyat",
    template: "%s | Admin Kopi Rakyat",
  },
  robots: {
    index: false,
    follow: false,
  },
};

function AdminShellSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat panel admin"
      className="flex min-h-screen bg-base"
    >
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-surface-border bg-surface">
        <div className="flex h-16 items-center gap-3 border-b border-surface-border px-5">
          <div className="h-8 w-12 animate-pulse rounded-lg bg-surface-muted" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-24 animate-pulse rounded bg-surface-muted" />
            <div className="h-3 w-16 animate-pulse rounded bg-surface-muted" />
          </div>
        </div>
        <div className="space-y-2 px-3 py-4">
          <div className="h-10 w-full animate-pulse rounded-xl bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-surface-muted" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-surface-muted" />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-surface-border bg-surface px-4 sm:px-6">
          <div className="h-5 w-32 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-8 w-28 animate-pulse rounded-lg bg-surface-muted" />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-7 w-40 animate-pulse rounded-lg bg-surface-muted" />
              <div className="h-4 w-72 animate-pulse rounded-lg bg-surface-muted" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl border border-surface-border bg-surface p-5"
                />
              ))}
            </div>
          </div>
        </main>
      </div>
      <span className="sr-only">Memuat panel admin Kopi Rakyat...</span>
    </div>
  );
}

async function ProtectedAdminShell({ children }: { children: ReactNode }) {
  await connection();
  const session = await requireAdmin();

  return (
    <AdminShell username={session.user.name || session.user.email}>
      {children}
    </AdminShell>
  );
}

export default function AdminProtectedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <ProtectedAdminShell>{children}</ProtectedAdminShell>
    </Suspense>
  );
}
