import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Coffee,
  MessageSquareQuote,
  MousePointerClick,
  Plus,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  XCircle,
} from "lucide-react";
import { AnalyticsClickChart } from "@/components/admin/analytics-click-chart";
import {
  formatAuditActionLabel,
  formatDateTimeId,
} from "@/components/admin/security/security-types";
import { Button } from "@/components/ui/button";
import { getAdminCommandCenterData } from "@/lib/queries/analytics";
import { normalizeAnalyticsRange } from "@/lib/validators/analytics";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Ringkasan",
};

interface AdminDashboardPageProps {
  searchParams: Promise<{ range?: string }>;
}

function DashboardContentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat ringkasan dashboard admin"
      className="space-y-6 animate-pulse"
    >
      <div className="h-16 rounded-2xl border border-admin-border bg-admin-surface" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-admin-border bg-admin-surface"
          />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-8" />
        <div className="h-80 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-4" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-60 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-4" />
        <div className="h-60 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-4" />
        <div className="h-60 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-4" />
      </div>
      <span className="sr-only">Memuat metrik dashboard admin...</span>
    </div>
  );
}

async function DashboardOverviewContent({
  searchParams,
}: AdminDashboardPageProps) {
  await connection();
  const resolved = await searchParams;
  const rangeDays = normalizeAnalyticsRange(resolved.range);
  const data = await getAdminCommandCenterData(rangeDays);

  const healthAlertsTotal =
    data.catalogHealth.noImageCount +
    data.catalogHealth.noTokopediaCount +
    data.catalogHealth.incompleteSizesCount;

  const maxTopClicks = data.analytics.topProducts[0]?.totalClicks ?? 1;
  const totalProductsForCat = Math.max(1, data.catalogHealth.totalProducts);
  const totalRatings = Math.max(1, data.testimonialSummary.total);

  const healthRows = [
    {
      label: "Produk tanpa foto",
      count: data.catalogHealth.noImageCount,
      href: "/admin/product?health=no-image",
    },
    {
      label: "Tanpa tautan Tokopedia",
      count: data.catalogHealth.noTokopediaCount,
      href: "/admin/product?health=no-tokopedia",
    },
    {
      label: "Harga ukuran belum lengkap",
      count: data.catalogHealth.incompleteSizesCount,
      href: "/admin/product?health=incomplete-sizes",
    },
    {
      label: "Produk berstatus nonaktif",
      count: data.catalogHealth.inactiveCount,
      href: "/admin/product?status=INACTIVE",
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Status 2FA Bar */}
      {!data.twoFactorEnabled ? (
        <section
          aria-label="Rekomendasi Keamanan Akun"
          className="flex flex-col gap-4 rounded-2xl border border-admin-warning-border bg-admin-warning-tint p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-admin-canvas text-admin-warning">
              <ShieldAlert
                className="size-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1">
              <h2 className="text-[1rem] font-semibold text-admin-fg">
                Aktifkan Autentikasi Dua Faktor (2FA)
              </h2>
              <p className="text-sm text-admin-fg-muted">
                Lindungi panel admin dengan verifikasi TOTP 6 digit dan 10 kode
                cadangan sekali pakai.
              </p>
            </div>
          </div>

          <Button
            asChild
            className="min-h-11 shrink-0 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            <Link href="/admin/security">
              <ShieldCheck
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Aktifkan 2FA</span>
            </Link>
          </Button>
        </section>
      ) : (
        <section
          aria-label="Status Keamanan Akun"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-admin-success-border bg-admin-success-tint px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-sm">
            <ShieldCheck
              className="size-4 shrink-0 text-admin-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="font-semibold text-admin-success">
              Proteksi 2FA TOTP Aktif
            </span>
            <span className="hidden text-admin-fg-muted sm:inline">
              · Akun admin dilindungi verifikasi dua faktor.
            </span>
          </div>
          <Link
            href="/admin/security"
            className="inline-flex min-h-11 items-center rounded-lg px-2 text-xs font-semibold text-admin-cream underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            Kelola keamanan →
          </Link>
        </section>
      )}

      {/* 4 Primary KPI Cards */}
      <section
        aria-label="Indikator Utama"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <article className="rounded-2xl border border-admin-border bg-admin-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-admin-fg-muted">
              Total Klik Outbound ({rangeDays}H)
            </p>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-admin-subtle text-admin-copper">
              <MousePointerClick
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-admin-fg tabular-nums sm:text-[2.125rem]">
            {data.analytics.totals.all.toLocaleString("id-ID")}
          </p>
          <p className="mt-1.5 text-xs text-admin-fg-muted">
            {data.analytics.totals.all === 0
              ? "0 klik tercatat pada rentang ini"
              : `Shopee ${data.analytics.totals.shopeePdp} · Tokped ${data.analytics.totals.tokopediaPdp}`}
          </p>
        </article>

        <article className="rounded-2xl border border-admin-border bg-admin-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-admin-fg-muted">
              Produk Aktif
            </p>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-admin-success-tint text-admin-success">
              <Coffee
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-admin-fg tabular-nums sm:text-[2.125rem]">
            {data.catalogHealth.activeProducts}
          </p>
          <p className="mt-1.5 text-xs text-admin-fg-muted tabular-nums">
            {data.catalogHealth.activeProducts} aktif ·{" "}
            {data.catalogHealth.inactiveCount} nonaktif
          </p>
        </article>

        <article className="rounded-2xl border border-admin-border bg-admin-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-admin-fg-muted">
              Testimoni Dipublikasikan
            </p>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-admin-info-tint text-admin-info">
              <MessageSquareQuote
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.02em] text-admin-fg tabular-nums sm:text-[2.125rem]">
            {data.testimonialSummary.published}
          </p>
          <p className="mt-1.5 text-xs text-admin-fg-muted tabular-nums">
            {data.testimonialSummary.published} tayang · Rata-rata{" "}
            {data.testimonialSummary.averageRating.toFixed(1)} / 5
          </p>
        </article>

        <article className="rounded-2xl border border-admin-border bg-admin-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-admin-fg-muted">
              Kesehatan Katalog
            </p>
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                healthAlertsTotal > 0
                  ? "bg-admin-warning-tint text-admin-warning"
                  : "bg-admin-success-tint text-admin-success",
              )}
            >
              {healthAlertsTotal > 0 ? (
                <AlertTriangle
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <CheckCircle2
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </span>
          </div>
          <p
            className={cn(
              "mt-3 font-display text-3xl font-semibold tracking-[-0.02em] tabular-nums sm:text-[2.125rem]",
              healthAlertsTotal > 0
                ? "text-admin-warning"
                : "text-admin-success",
            )}
          >
            {healthAlertsTotal > 0 ? healthAlertsTotal : "100%"}
          </p>
          <p className="mt-1.5 text-xs text-admin-fg-muted">
            {healthAlertsTotal > 0
              ? `${healthAlertsTotal} item perlu dilengkapi`
              : "Semua data produk lengkap"}
          </p>
        </article>
      </section>

      {/* Main Analytics Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <AnalyticsClickChart
            rangeDays={data.analytics.rangeDays}
            totals={data.analytics.totals}
            dailySeries={data.analytics.dailySeries}
          />
        </div>

        {/* Top 5 Products */}
        <section
          aria-labelledby="top-products-heading"
          className="rounded-2xl border border-admin-border bg-admin-surface p-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="top-products-heading"
              className="text-[1rem] font-semibold text-admin-fg"
            >
              Top Produk Diminati
            </h2>
            <span className="font-mono text-[11px] text-admin-fg-muted">
              {rangeDays}H
            </span>
          </div>

          {data.analytics.topProducts.length === 0 ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-admin-border-strong bg-admin-canvas px-4 py-10 text-center">
              <Coffee
                className="size-7 text-admin-fg-muted"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <p className="mt-2.5 text-sm font-medium text-admin-fg">
                Belum ada data klik produk
              </p>
              <p className="mt-1 text-xs text-admin-fg-muted">
                Produk terpopuler akan diurutkan berdasarkan klik Shopee dan
                Tokopedia.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.analytics.topProducts.map((product, index) => {
                const pct = Math.max(
                  8,
                  Math.round((product.totalClicks / maxTopClicks) * 100),
                );
                return (
                  <li key={product.productId}>
                    <Link
                      href={`/admin/product?edit=${encodeURIComponent(product.productId)}`}
                      className="group block rounded-xl border border-transparent p-2 transition-colors hover:border-admin-border hover:bg-admin-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-4 shrink-0 font-mono text-xs text-admin-fg-muted tabular-nums">
                          {index + 1}.
                        </span>
                        {/* Museum-Mat White Frame */}
                        <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-admin-border bg-[#FFFFFF] p-1">
                          {product.primaryImageUrl ? (
                            <Image
                              src={product.primaryImageUrl}
                              alt={product.name}
                              width={40}
                              height={40}
                              className="size-full object-contain"
                            />
                          ) : (
                            <Coffee
                              className="size-4 text-[#63564B]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="truncate text-sm font-medium text-admin-fg group-hover:text-admin-copper-hover">
                              {product.name}
                            </p>
                            <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-admin-cream">
                              {product.totalClicks}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-admin-subtle">
                            <div
                              className="h-full rounded-full bg-admin-copper"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="mt-1 font-mono text-[11px] tabular-nums text-admin-fg-muted">
                            S: {product.shopeeClicks} · T:{" "}
                            {product.tokopediaClicks}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Operational 3-Column Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Catalog Health */}
        <section
          aria-labelledby="catalog-health-heading"
          className="rounded-2xl border border-admin-border bg-admin-surface p-5 lg:col-span-4"
        >
          <h2
            id="catalog-health-heading"
            className="text-[1rem] font-semibold text-admin-fg"
          >
            Kesehatan Katalog
          </h2>
          <p className="mt-0.5 text-xs text-admin-fg-muted">
            Klik baris untuk langsung memfilter daftar produk.
          </p>

          <ul className="mt-4 space-y-1.5">
            {healthRows.map((row) => (
              <li key={row.href}>
                <Link
                  href={row.href}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-admin-border bg-admin-canvas px-3.5 py-2 text-sm transition-colors hover:border-admin-border-strong hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                >
                  <span className="text-admin-fg">{row.label}</span>
                  <span
                    className={cn(
                      "inline-flex min-w-[2rem] items-center justify-center rounded-lg px-2 py-0.5 font-mono text-xs font-semibold tabular-nums",
                      row.count > 0
                        ? "bg-admin-warning-tint text-admin-warning"
                        : "bg-admin-success-tint text-admin-success",
                    )}
                  >
                    {row.count}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Category & Rating Distribution */}
        <section
          aria-labelledby="distribution-heading"
          className="rounded-2xl border border-admin-border bg-admin-surface p-5 lg:col-span-4"
        >
          <h2
            id="distribution-heading"
            className="text-[1rem] font-semibold text-admin-fg"
          >
            Distribusi Kategori &amp; Rating
          </h2>

          <div className="mt-4 space-y-2.5">
            {data.categoryDistribution.map((item) => {
              const pct = Math.round((item.count / totalProductsForCat) * 100);
              return (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-admin-fg">
                      {item.category}
                    </span>
                    <span className="font-mono tabular-nums text-admin-fg-muted">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-admin-subtle">
                    <div
                      className="h-full rounded-full bg-admin-copper"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="my-4 border-t border-admin-border" />

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-admin-fg-muted">
              Sebaran Rating Testimoni
            </span>
            <span className="inline-flex items-center gap-1 font-display text-sm font-semibold tabular-nums text-admin-warning">
              <Star className="size-3.5 fill-current" aria-hidden="true" />
              {data.testimonialSummary.averageRating.toFixed(1)} / 5.0
            </span>
          </div>

          <div className="mt-3 space-y-1.5">
            {data.ratingDistribution.map((item) => {
              const pct = Math.round((item.count / totalRatings) * 100);
              return (
                <div
                  key={item.rating}
                  className="flex items-center gap-2 text-xs font-mono tabular-nums"
                >
                  <span className="w-6 shrink-0 text-admin-warning">
                    {item.rating}★
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-admin-subtle">
                    <div
                      className="h-full rounded-full bg-admin-warning"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-7 shrink-0 text-right text-admin-fg-muted">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent 5 Activity Feed */}
        <section
          aria-labelledby="recent-activity-heading"
          className="flex flex-col rounded-2xl border border-admin-border bg-admin-surface p-5 lg:col-span-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="recent-activity-heading"
              className="text-[1rem] font-semibold text-admin-fg"
            >
              5 Aktivitas Terbaru
            </h2>
            <Activity
              className="size-4 text-admin-fg-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>

          {data.recentAuditLogs.length === 0 ? (
            <p className="mt-6 text-center text-xs text-admin-fg-muted">
              Belum ada aktivitas audit tercatat.
            </p>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {data.recentAuditLogs.map((log) => {
                const isSuccess = log.status === "SUCCESS";
                return (
                  <li
                    key={log.id}
                    className="flex items-start gap-2.5 rounded-xl border border-admin-border bg-admin-canvas p-3"
                  >
                    {isSuccess ? (
                      <CheckCircle2
                        className="mt-0.5 size-4 shrink-0 text-admin-success"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      <XCircle
                        className="mt-0.5 size-4 shrink-0 text-admin-danger"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-admin-fg">
                        {formatAuditActionLabel(log.action)}
                      </p>
                      <p className="mt-0.5 truncate font-mono text-[11px] tabular-nums text-admin-fg-muted">
                        {formatDateTimeId(log.createdAt.toISOString())}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <Link
            href="/admin/security?tab=audit"
            className="mt-auto inline-flex min-h-11 items-center gap-1.5 pt-3 text-xs font-semibold text-admin-copper-hover underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper rounded-lg"
          >
            <span>Lihat semua log</span>
            <ArrowRight className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </section>
      </div>
    </div>
  );
}

export default function AdminDashboardPage({
  searchParams,
}: AdminDashboardPageProps) {
  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-admin-fg sm:text-[1.75rem]">
            Ringkasan
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted">
            Pantau analitik klik outbound, kesehatan katalog, testimoni, dan
            aktivitas keamanan Kopi Rakyat.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            asChild
            variant="outline"
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-surface px-4 text-sm font-semibold text-admin-fg hover:bg-admin-subtle hover:text-admin-fg"
          >
            <Link href="/admin/settings">
              <SlidersHorizontal
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Pengaturan Toko</span>
            </Link>
          </Button>
          <Button
            asChild
            className="min-h-11 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            <Link href="/admin/product?new=1">
              <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah Produk</span>
            </Link>
          </Button>
        </div>
      </section>

      <Suspense fallback={<DashboardContentSkeleton />}>
        <DashboardOverviewContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
