export default function ReviewLoading() {
  return (
    <section
      role="status"
      aria-label="Memuat testimoni pelanggan"
      className="bg-base py-14 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-2xl flex-col items-center space-y-3 pb-8 text-center sm:pb-10">
          <div className="h-10 w-72 animate-pulse rounded-xl bg-surface-muted" />
          <div className="h-4 w-full max-w-md animate-pulse rounded bg-surface-muted" />
        </div>

        <div className="space-y-10">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-64 animate-pulse rounded-full bg-surface-muted" />
            <div className="h-11 w-80 max-w-full animate-pulse rounded-full bg-surface-muted" />
          </div>

          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex h-60 flex-col justify-between rounded-3xl border border-surface-border bg-surface p-6 sm:p-7"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="size-11 animate-pulse rounded-full bg-surface-muted" />
                    <div className="space-y-2">
                      <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
                      <div className="h-3 w-20 animate-pulse rounded bg-surface-muted" />
                    </div>
                  </div>
                  <div className="h-4 w-20 animate-pulse rounded bg-surface-muted" />
                </div>

                <div className="space-y-2">
                  <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-5/6 animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-2/3 animate-pulse rounded bg-surface-muted" />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="h-6 w-24 animate-pulse rounded-full bg-surface-muted" />
                  <div className="h-6 w-32 animate-pulse rounded-full bg-surface-muted" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Memuat testimoni pelanggan Kopi Rakyat...</span>
    </section>
  );
}
