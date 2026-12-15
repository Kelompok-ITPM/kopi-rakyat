export default function CatalogLoading() {
  return (
    <section
      role="status"
      aria-label="Memuat katalog kopi"
      className="bg-base py-12 sm:py-16"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-3 pb-8 sm:pb-10">
          <div className="h-3.5 w-28 animate-pulse rounded bg-surface-muted" />
          <div className="h-9 w-72 animate-pulse rounded-lg bg-surface-muted" />
          <div className="h-4 w-full max-w-lg animate-pulse rounded bg-surface-muted" />
        </div>

        <div className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-9 w-24 animate-pulse rounded-xl bg-surface-muted"
                />
              ))}
            </div>
            <div className="h-5 w-36 animate-pulse rounded bg-surface-muted" />
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="overflow-hidden rounded-2xl border border-surface-border bg-surface"
              >
                <div className="aspect-[4/5] w-full animate-pulse bg-surface-muted" />
                <div className="space-y-3 p-5">
                  <div className="h-4 w-28 animate-pulse rounded bg-surface-muted" />
                  <div className="h-5 w-3/4 animate-pulse rounded bg-surface-muted" />
                  <div className="h-4 w-full animate-pulse rounded bg-surface-muted" />
                  <div className="pt-3">
                    <div className="h-5 w-32 animate-pulse rounded bg-surface-muted" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Memuat daftar katalog Kopi Rakyat...</span>
    </section>
  );
}
