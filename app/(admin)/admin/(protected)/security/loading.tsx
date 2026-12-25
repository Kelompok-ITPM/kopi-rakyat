export default function AdminSecurityLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman keamanan dan audit"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-52 rounded-lg bg-surface-muted" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-surface-muted" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-surface-border bg-surface p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-28 rounded bg-surface-muted" />
              <div className="size-9 rounded-xl bg-surface-muted" />
            </div>
            <div className="mt-4 h-8 w-24 rounded-lg bg-surface-muted" />
            <div className="mt-2 h-3.5 w-40 rounded bg-surface-muted" />
          </div>
        ))}
      </div>

      <div className="h-10 w-80 max-w-full rounded-xl bg-surface-muted" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-2xl border border-surface-border bg-surface p-6" />
        <div className="h-72 rounded-2xl border border-surface-border bg-surface p-6" />
      </div>

      <span className="sr-only">Memuat halaman keamanan dan log aktivitas...</span>
    </div>
  );
}
