import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
      className="flex min-h-screen bg-admin-canvas"
    >
      <aside className="hidden border-r border-admin-border bg-admin-surface lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-admin-border px-4">
          <div className="h-8 w-12 animate-pulse rounded-lg bg-admin-subtle" />
          <div className="space-y-1.5">
            <div className="h-3.5 w-24 animate-pulse rounded bg-admin-subtle" />
            <div className="h-3 w-16 animate-pulse rounded bg-admin-subtle" />
          </div>
        </div>
        <div className="space-y-2 px-3 py-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-11 w-full animate-pulse rounded-xl bg-admin-subtle"
            />
          ))}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="flex h-16 items-center justify-between border-b border-admin-border bg-admin-surface px-4 sm:px-6">
          <div className="h-5 w-32 animate-pulse rounded-lg bg-admin-subtle" />
          <div className="flex gap-2">
            <div className="h-11 w-44 animate-pulse rounded-xl bg-admin-subtle" />
            <div className="h-11 w-24 animate-pulse rounded-xl bg-admin-subtle" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="h-7 w-40 animate-pulse rounded-lg bg-admin-subtle" />
              <div className="h-4 w-72 animate-pulse rounded-lg bg-admin-subtle" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-28 animate-pulse rounded-2xl border border-admin-border bg-admin-surface p-5"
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

  const productSummaries = await prisma.product.findMany({
    orderBy: [{ name: "asc" }],
    take: 100,
    select: {
      id: true,
      name: true,
      slug: true,
      isActive: true,
    },
  });

  return (
    <AdminShell
      adminName={session.user.name || session.user.email}
      adminEmail={session.user.email}
      twoFactorEnabled={session.user.twoFactorEnabled}
      productSummaries={productSummaries}
    >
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
