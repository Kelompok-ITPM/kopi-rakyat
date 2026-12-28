import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { CheckCircle2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSession, isAdminSurface } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Masuk Admin",
  robots: {
    index: false,
    follow: false,
  },
};

const OPERATIONAL_POINTS = [
  {
    icon: CheckCircle2,
    text: "Sinkronisasi real-time katalog, harga ukuran, dan testimoni ke etalase publik",
  },
  {
    icon: ShieldCheck,
    text: "Proteksi 2FA TOTP, manajemen sesi aktif, dan Audit Log append-only",
  },
  {
    icon: SlidersHorizontal,
    text: "CMS profil toko, banner pengumuman dwibahasa, dan pembersihan media Cloudinary",
  },
] as const;

function LoginSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman masuk admin"
      className="mx-auto w-full max-w-md animate-pulse space-y-6"
    >
      <div className="space-y-2.5 text-center lg:text-left">
        <div className="mx-auto h-4 w-36 rounded bg-admin-subtle lg:mx-0" />
        <div className="mx-auto h-8 w-64 rounded-lg bg-admin-subtle lg:mx-0" />
        <div className="mx-auto h-4 w-72 rounded bg-admin-subtle lg:mx-0" />
      </div>
      <div className="space-y-4 rounded-2xl border border-admin-border bg-admin-surface p-6 sm:p-8">
        <div className="space-y-2">
          <div className="h-4 w-24 rounded bg-admin-subtle" />
          <div className="h-11 w-full rounded-xl bg-admin-subtle" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 rounded bg-admin-subtle" />
          <div className="h-11 w-full rounded-xl bg-admin-subtle" />
        </div>
        <div className="h-11 w-full rounded-xl bg-admin-subtle" />
      </div>
      <span className="sr-only">Memuat formulir masuk admin...</span>
    </div>
  );
}

async function AdminLoginGate() {
  await connection();

  if (!isAdminSurface()) {
    notFound();
  }

  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  return (
    <div className="w-full max-w-md">
      {/* Mobile-only logo */}
      <div className="mb-6 flex justify-center lg:hidden">
        <Image
          src="/images/logo.png"
          alt="Logo Kopi Rakyat"
          width={185}
          height={108}
          priority
          style={{ filter: "url(#kr-admin-logo-white)" }}
          className="h-12 w-auto object-contain mix-blend-screen"
        />
      </div>

      <div className="mb-6 text-center lg:text-left">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-admin-cream">
          Panel Administrasi
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold leading-[1.14] tracking-[-0.02em] text-admin-fg sm:text-[1.875rem]">
          Masuk Admin Kopi Rakyat
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-admin-fg-muted">
          Kelola katalog kopi, testimoni pelanggan, pengaturan toko, dan
          keamanan panel admin.
        </p>
      </div>

      <section className="rounded-2xl border border-admin-border bg-admin-surface p-6 sm:p-8">
        <LoginForm />
      </section>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="grid min-h-screen bg-admin-canvas lg:grid-cols-12">
      {/* Desktop Split-Editorial Panel */}
      <aside className="hidden flex-col justify-between border-r border-admin-border bg-admin-surface p-10 lg:col-span-5 lg:flex xl:col-span-6 xl:p-14">
        <div className="space-y-2.5">
          <Image
            src="/images/logo.png"
            alt="Logo Kopi Rakyat"
            width={185}
            height={108}
            priority
            style={{ filter: "url(#kr-admin-logo-white)" }}
            className="h-12 w-auto object-contain mix-blend-screen"
          />
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-admin-cream">
            Roastery Operations Console · Malang
          </p>
        </div>

        <div className="my-8 space-y-6">
          <div className="overflow-hidden rounded-2xl border border-admin-border bg-admin-canvas">
            <Image
              src="/images/about/about-roastery-interior.jpg"
              alt="Suasana interior roastery Kopi Rakyat Malang"
              width={1200}
              height={750}
              priority
              sizes="(min-width: 1280px) 44vw, (min-width: 1024px) 40vw, 100vw"
              className="aspect-[16/10] w-full object-cover object-center"
            />
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold leading-[1.16] tracking-[-0.02em] text-admin-fg xl:text-3xl">
              Kendali Katalog, Etalase &amp; Keamanan Kopi Rakyat.
            </h2>

            <ul className="space-y-3">
              {OPERATIONAL_POINTS.map((point) => {
                const Icon = point.icon;
                return (
                  <li
                    key={point.text}
                    className="flex items-start gap-3 text-sm leading-relaxed text-admin-fg-muted"
                  >
                    <Icon
                      className="mt-0.5 size-4 shrink-0 text-admin-copper"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{point.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="border-t border-admin-border pt-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-admin-fg-muted">
            PORT 3001 · ISOLATED ADMIN SURFACE · WIB (UTC+7)
          </p>
        </div>
      </aside>

      {/* Authentication Form Column */}
      <div className="flex flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-7 xl:col-span-6">
        <Suspense fallback={<LoginSkeleton />}>
          <AdminLoginGate />
        </Suspense>
      </div>
    </main>
  );
}
