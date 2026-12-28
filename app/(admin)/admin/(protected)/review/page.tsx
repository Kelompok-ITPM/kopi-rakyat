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

interface AdminReviewPageProps {
  searchParams: Promise<{
    new?: string;
  }>;
}

function ReviewManagerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat daftar testimoni admin"
      className="space-y-6 animate-pulse"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-lg bg-admin-subtle" />
          <div className="h-4 w-80 rounded bg-admin-subtle" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-28 rounded-xl bg-admin-subtle" />
          <div className="h-11 w-40 rounded-xl bg-admin-subtle" />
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
              <div className="space-y-2">
                <div className="h-4 w-36 rounded bg-admin-subtle" />
                <div className="h-3 w-20 rounded bg-admin-subtle" />
              </div>
              <div className="hidden h-4 w-64 rounded bg-admin-subtle md:block" />
              <div className="h-9 w-28 rounded-lg bg-admin-subtle" />
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Memuat data testimoni Kopi Rakyat...</span>
    </div>
  );
}

async function ReviewManagerLoader({ searchParams }: AdminReviewPageProps) {
  await connection();
  await requireAdmin();
  const [testimonials, productOptions, resolvedParams] = await Promise.all([
    getAdminTestimonials(),
    getAdminProductSelectOptions(),
    searchParams,
  ]);

  return (
    <ReviewManager
      initialTestimonials={testimonials}
      productOptions={productOptions}
      initialOpenNew={resolvedParams.new === "1"}
    />
  );
}

export default function AdminReviewPage({ searchParams }: AdminReviewPageProps) {
  return (
    <Suspense fallback={<ReviewManagerSkeleton />}>
      <ReviewManagerLoader searchParams={searchParams} />
    </Suspense>
  );
}
