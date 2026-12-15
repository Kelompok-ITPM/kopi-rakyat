import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductManager } from "@/components/admin/product-manager";
import { requireAdmin } from "@/lib/auth";
import { getAdminProducts } from "@/lib/queries/admin";

export const metadata: Metadata = {
  title: "Kelola Produk",
};

function ProductManagerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar produk admin"
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-44 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-surface-muted" />
        </div>
        <div className="h-10 w-36 animate-pulse rounded-xl bg-surface-muted" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-surface-border bg-surface">
        <div className="h-11 border-b border-surface-border bg-surface-muted/70" />
        <div className="divide-y divide-surface-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-3">
                <div className="size-12 animate-pulse rounded-xl bg-surface-muted" />
                <div className="space-y-2">
                  <div className="h-4 w-44 animate-pulse rounded bg-surface-muted" />
                  <div className="h-3 w-32 animate-pulse rounded bg-surface-muted" />
                </div>
              </div>
              <div className="hidden h-5 w-48 animate-pulse rounded bg-surface-muted md:block" />
              <div className="h-8 w-28 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Memuat data produk Kopi Rakyat...</span>
    </div>
  );
}

async function ProductManagerLoader() {
  await connection();
  await requireAdmin();
  const products = await getAdminProducts();

  return <ProductManager initialProducts={products} />;
}

export default function AdminProductPage() {
  return (
    <Suspense fallback={<ProductManagerSkeleton />}>
      <ProductManagerLoader />
    </Suspense>
  );
}
