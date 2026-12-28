import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductManager } from "@/components/admin/product-manager";
import { requireAdmin } from "@/lib/auth";
import { getAdminProducts } from "@/lib/queries/admin";

export const metadata: Metadata = {
  title: "Kelola Produk",
};

interface AdminProductPageProps {
  searchParams: Promise<{
    health?: string;
    status?: string;
    new?: string;
    edit?: string;
  }>;
}

function ProductManagerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar produk admin"
      className="space-y-6 animate-pulse"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-lg bg-admin-subtle" />
          <div className="h-4 w-80 rounded bg-admin-subtle" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-28 rounded-xl bg-admin-subtle" />
          <div className="h-11 w-36 rounded-xl bg-admin-subtle" />
        </div>
      </div>

      <div className="h-24 rounded-2xl border border-admin-border bg-admin-surface" />

      <div className="overflow-hidden rounded-2xl border border-admin-border bg-admin-surface">
        <div className="h-11 border-b border-admin-border bg-admin-subtle" />
        <div className="divide-y divide-admin-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center justify-between gap-4 p-4"
            >
              <div className="flex items-center gap-3">
                <div className="size-12 rounded-xl bg-admin-subtle" />
                <div className="space-y-2">
                  <div className="h-4 w-44 rounded bg-admin-subtle" />
                  <div className="h-3 w-32 rounded bg-admin-subtle" />
                </div>
              </div>
              <div className="hidden h-5 w-48 rounded bg-admin-subtle md:block" />
              <div className="h-9 w-28 rounded-lg bg-admin-subtle" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Memuat data produk Kopi Rakyat...</span>
    </div>
  );
}

async function ProductManagerLoader({ searchParams }: AdminProductPageProps) {
  await connection();
  await requireAdmin();
  const [products, resolvedParams] = await Promise.all([
    getAdminProducts(),
    searchParams,
  ]);

  const initialHealth =
    resolvedParams.health === "no-image" ||
    resolvedParams.health === "no-tokopedia" ||
    resolvedParams.health === "incomplete-sizes"
      ? resolvedParams.health
      : "ALL";

  const initialStatus =
    resolvedParams.status === "ACTIVE" || resolvedParams.status === "INACTIVE"
      ? resolvedParams.status
      : "ALL";

  return (
    <ProductManager
      initialProducts={products}
      initialHealthFilter={initialHealth}
      initialStatusFilter={initialStatus}
      initialOpenNew={resolvedParams.new === "1"}
      initialEditId={resolvedParams.edit ?? null}
    />
  );
}

export default function AdminProductPage({ searchParams }: AdminProductPageProps) {
  return (
    <Suspense fallback={<ProductManagerSkeleton />}>
      <ProductManagerLoader searchParams={searchParams} />
    </Suspense>
  );
}
