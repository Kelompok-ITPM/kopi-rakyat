import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminSession, isAdminSurface } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Masuk Admin",
  robots: {
    index: false,
    follow: false,
  },
};

function LoginCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman masuk admin"
      className="w-full max-w-md animate-pulse rounded-2xl border border-surface-border bg-surface p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col items-center gap-3">
        <div className="h-14 w-24 rounded-xl bg-surface-muted" />
        <div className="h-6 w-56 rounded-lg bg-surface-muted" />
        <div className="h-4 w-64 rounded-lg bg-surface-muted" />
      </div>
      <div className="space-y-4">
        <div className="space-y-2">
          <div className="h-4 w-20 rounded bg-surface-muted" />
          <div className="h-10 w-full rounded-lg bg-surface-muted" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 rounded bg-surface-muted" />
          <div className="h-10 w-full rounded-lg bg-surface-muted" />
        </div>
        <div className="h-11 w-full rounded-xl bg-surface-muted" />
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
    <section className="w-full max-w-md rounded-2xl border border-surface-border bg-surface p-6 sm:p-8">
      <div className="mb-6 flex flex-col items-center text-center">
        <Image
          src="/images/logo.png"
          alt="Logo Kopi Rakyat"
          width={185}
          height={108}
          priority
          className="mb-4 h-14 w-auto object-contain"
        />
        <span className="mb-1.5 inline-flex items-center rounded-lg bg-accent-dim px-2.5 py-0.5 text-xs font-semibold text-accent">
          Panel Administrasi
        </span>
        <h1 className="text-xl font-bold tracking-tight text-copy-primary sm:text-2xl">
          Masuk Admin Kopi Rakyat
        </h1>
        <p className="mt-1.5 text-sm text-copy-muted">
          Kelola katalog kopi dan testimoni pelanggan Kopi Rakyat.
        </p>
      </div>

      <LoginForm />
    </section>
  );
}

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-base px-4 py-10">
      <Suspense fallback={<LoginCardSkeleton />}>
        <AdminLoginGate />
      </Suspense>
    </main>
  );
}
