"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AdminErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function AdminProtectedError({
  error,
  reset,
}: AdminErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section
      role="alert"
      className="mx-auto my-8 max-w-lg rounded-2xl border border-surface-border bg-surface p-6 text-center sm:p-8"
    >
      <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-xl bg-danger/10 text-danger">
        <AlertTriangle className="size-6" strokeWidth={1.75} aria-hidden="true" />
      </div>

      <h1 className="text-lg font-bold text-copy-primary sm:text-xl">
        Terjadi Kesalahan
      </h1>
      <p className="mt-2 text-sm text-copy-muted">
        Gagal memuat halaman panel admin. Silakan coba muat ulang bagian ini.
      </p>

      {error.digest ? (
        <p className="mt-3 font-mono text-xs text-copy-muted">
          Kode referensi: {error.digest}
        </p>
      ) : null}

      <div className="mt-6 flex justify-center">
        <Button
          type="button"
          onClick={() => reset()}
          className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Coba Lagi</span>
        </Button>
      </div>
    </section>
  );
}
