export default function ReviewLoading() {
  return (
    <section
      role="status"
      aria-label="Memuat testimoni pelanggan"
      className="bg-base py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 pb-8 sm:pb-10">
          <div className="h-3.5 w-32 animate-pulse rounded bg-surface-muted" />
          <div className="h-9 w-72 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-4 w-full max-w-lg animate-pulse rounded bg-surface-muted" />
        </div>

        <div className="space-y-8">
          <div className="h-11 w-72 animate-pulse rounded-2xl bg-surface-muted" />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-52 flex-col justify-between rounded-2xl border border-surface-border bg-surface p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="h-4 w-24 animate-pulse rounded bg-surface-muted" />
                  <div className="h-5 w-16 animate-pulse rounded-lg bg-surface-muted" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
                </div>
                <div className="h-4 w-32 animate-pulse rounded bg-surface-muted" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Memuat testimoni pelanggan Kopi Rakyat...</span>
    </section>
  );
}
