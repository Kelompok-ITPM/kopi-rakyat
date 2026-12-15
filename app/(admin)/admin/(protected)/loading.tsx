export default function AdminProtectedLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat ringkasan admin"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-40 rounded-lg bg-surface-muted" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-surface-muted" />
      </div>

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

      <div className="rounded-2xl border border-surface-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="h-5 w-28 rounded bg-surface-muted" />
            <div className="h-4 w-72 max-w-full rounded bg-surface-muted" />
          </div>
          <div className="flex gap-3">
            <div className="h-10 w-36 rounded-xl bg-surface-muted" />
            <div className="h-10 w-40 rounded-xl bg-surface-muted" />
          </div>
        </div>
      </div>

      <div className="h-20 rounded-2xl border border-surface-border bg-surface-muted/70" />
      <span className="sr-only">Memuat halaman ringkasan admin...</span>
    </div>
  );
}
