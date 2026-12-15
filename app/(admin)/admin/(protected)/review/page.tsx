import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ReviewManager } from "@/components/admin/review-manager";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminProductSelectOptions,
  getAdminTestimonials,
} from "@/lib/queries/admin";

export const metadata: Metadata = {
  title: "Kelola Testimoni",
};

function ReviewManagerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar testimoni admin"
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-48 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-4 w-80 animate-pulse rounded bg-surface-muted" />
        </div>
        <div className="h-10 w-40 animate-pulse rounded-xl bg-surface-muted" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-surface-border bg-surface">
        <div className="h-11 border-b border-surface-border bg-surface-muted/70" />
        <div className="divide-y divide-surface-border">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center justify-between gap-4 p-4">
              <div className="space-y-2">
                <div className="h-4 w-36 animate-pulse rounded bg-surface-muted" />
                <div className="h-3 w-20 animate-pulse rounded bg-surface-muted" />
              </div>
              <div className="hidden h-4 w-64 animate-pulse rounded bg-surface-muted md:block" />
              <div className="h-8 w-28 animate-pulse rounded-lg bg-surface-muted" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Memuat data testimoni Kopi Rakyat...</span>
    </div>
  );
}

async function ReviewManagerLoader() {
  await connection();
  await requireAdmin();
  const [testimonials, productOptions] = await Promise.all([
    getAdminTestimonials(),
    getAdminProductSelectOptions(),
  ]);

  return (
    <ReviewManager
      initialTestimonials={testimonials}
      productOptions={productOptions}
    />
  );
}

export default function AdminReviewPage() {
  return (
    <Suspense fallback={<ReviewManagerSkeleton />}>
      <ReviewManagerLoader />
    </Suspense>
  );
}
