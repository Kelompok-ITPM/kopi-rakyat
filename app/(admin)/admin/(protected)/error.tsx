"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[AdminDashboardError]", error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-center rounded-2xl border border-admin-danger/45 bg-admin-surface px-6 py-12 text-center"
    >
      <div className="flex size-12 items-center justify-center rounded-2xl bg-admin-danger-tint text-admin-danger">
        <AlertCircle className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </div>
      <h1 className="mt-4 font-display text-xl font-semibold text-admin-fg">
        Gagal Memuat Data Admin
      </h1>
      <p className="mt-2 text-sm text-admin-fg-muted">
        Terjadi kesalahan saat mengambil data dari database. Silakan coba lagi
        atau periksa koneksi layanan database Anda.
      </p>
      <Button
        type="button"
        onClick={reset}
        className="mt-6 min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
      >
        <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
        <span>Coba Lagi</span>
      </Button>
    </div>
  );
}
