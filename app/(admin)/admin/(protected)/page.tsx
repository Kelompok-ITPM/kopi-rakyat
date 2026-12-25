import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import {
  Archive,
  CheckCircle2,
  Info,
  MessageSquareQuote,
  PackageCheck,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdminDashboardMetrics } from "@/lib/queries/admin";

export const metadata: Metadata = {
  title: "Ringkasan",
};

function DashboardContentSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat ringkasan dashboard admin"
      className="space-y-6 animate-pulse"
    >
      <div className="h-20 rounded-2xl border border-surface-border bg-surface p-5" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-surface-border bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-32 rounded bg-surface-muted" />
              <div className="size-9 rounded-xl bg-surface-muted" />
            </div>
            <div className="mt-4 h-9 w-16 rounded-lg bg-surface-muted" />
            <div className="mt-2 h-3.5 w-36 rounded bg-surface-muted" />
          </div>
        ))}
      </div>

      <div className="h-28 rounded-2xl border border-surface-border bg-surface p-5 sm:p-6" />
      <span className="sr-only">Memuat metrik dashboard admin...</span>
    </div>
  );
}

async function DashboardOverviewContent() {
  await connection();
  const metrics = await getAdminDashboardMetrics();

  const cards = [
    {
      label: "Total Produk Aktif",
      value: metrics.activeProducts,
      description: "Tampil di katalog etalase publik",
      icon: PackageCheck,
      iconWrapperClass: "bg-success/10 text-success",
    },
    {
      label: "Produk Nonaktif",
      value: metrics.inactiveProducts,
      description: "Disembunyikan dari etalase publik",
      icon: Archive,
      iconWrapperClass: "bg-surface-muted text-copy-muted",
    },
    {
      label: "Testimoni Dipublikasikan",
      value: metrics.publishedTestimonials,
      description: "Tampil di bagian ulasan pelanggan",
      icon: CheckCircle2,
      iconWrapperClass: "bg-accent-dim text-accent",
    },
    {
      label: "Total Testimoni",
      value: metrics.totalTestimonials,
      description: "Seluruh testimoni tersimpan",
      icon: MessageSquareQuote,
      iconWrapperClass: "bg-surface-muted text-brand",
    },
  ] as const;

  return (
    <>
      {!metrics.twoFactorEnabled ? (
        <section
          aria-label="Rekomendasi Keamanan Akun"
          className="flex flex-col gap-4 rounded-2xl border border-accent/35 bg-accent-dim/75 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
              <ShieldAlert
                className="size-5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[1rem] font-bold text-copy-primary">
                  Aktifkan Autentikasi Dua Faktor (2FA)
                </h2>
                <Badge
                  variant="secondary"
                  className="rounded-lg bg-surface px-2 py-0.5 text-[11px] font-semibold text-accent"
                >
                  Direkomendasikan
                </Badge>
              </div>
              <p className="text-sm text-copy-muted">
                Lindungi akun admin Kopi Rakyat dengan verifikasi TOTP 6 digit
                dan kode cadangan agar akses panel tetap aman.
              </p>
            </div>
          </div>

          <Button
            asChild
            className="h-10 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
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
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/25 bg-success/10 px-4 py-3"
        >
          <div className="flex items-center gap-2.5 text-sm">
            <ShieldCheck
              className="size-4 shrink-0 text-success"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span className="font-semibold text-success">
              Proteksi 2FA TOTP Aktif
            </span>
            <span className="hidden text-copy-muted sm:inline">
              · Akun admin dilindungi verifikasi dua faktor.
            </span>
          </div>
          <Link
            href="/admin/security"
            className="text-xs font-semibold text-brand underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
          >
            Kelola keamanan
          </Link>
        </section>
      )}

      <section
        aria-label="Ringkasan Data"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <article
              key={card.label}
              className="rounded-2xl border border-surface-border bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-copy-muted">
                  {card.label}
                </p>
                <div
                  className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${card.iconWrapperClass}`}
                >
                  <Icon
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>
              </div>
              <p className="mt-3 text-3xl font-bold tracking-tight text-copy-primary tabular-nums">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-copy-muted">
                {card.description}
              </p>
            </article>
          );
        })}
      </section>

      <section
        aria-labelledby="quick-actions-heading"
        className="rounded-2xl border border-surface-border bg-surface p-5 sm:p-6"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <h2
              id="quick-actions-heading"
              className="text-[1rem] font-semibold text-copy-primary"
            >
              Aksi Cepat
            </h2>
            <p className="mt-1 text-sm text-copy-muted">
              Akses langsung pengelolaan katalog produk kopi, ulasan pelanggan,
              dan pengaturan keamanan akun.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
            <Button
              asChild
              className="h-10 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
            >
              <Link href="/admin/product">
                <Plus
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Tambah Produk</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-10 rounded-xl border-surface-border bg-surface px-4 text-sm font-semibold text-copy-primary hover:bg-surface-muted"
            >
              <Link href="/admin/review">
                <MessageSquareQuote
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Kelola Testimoni</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="outline"
              className="h-10 rounded-xl border-surface-border bg-surface px-4 text-sm font-semibold text-copy-primary hover:bg-surface-muted"
            >
              <Link href="/admin/security">
                <ShieldCheck
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Pengaturan Keamanan</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-copy-primary">
          Ringkasan
        </h1>
        <p className="text-sm text-copy-muted">
          Pantau status katalog produk, testimoni, dan keamanan panel admin Kopi
          Rakyat dalam satu tampilan.
        </p>
      </section>

      <Suspense fallback={<DashboardContentSkeleton />}>
        <DashboardOverviewContent />
      </Suspense>

      <aside
        aria-label="Informasi Pembaruan Etalase"
        className="flex items-start gap-3 rounded-2xl border border-accent/25 bg-accent-dim/60 p-4"
      >
        <Info
          className="mt-0.5 size-5 shrink-0 text-accent"
          strokeWidth={1.75}
          aria-hidden="true"
        />
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-copy-primary">
            Perubahan langsung tayang di etalase publik
          </p>
          <p className="text-copy-muted">
            Setiap pembaruan pada produk, harga varian, status aktif, maupun
            publikasi testimoni akan otomatis tampil di situs publik Kopi Rakyat
            segera setelah disimpan.
          </p>
        </div>
      </aside>
    </div>
  );
}
