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
          <div className="space-y-3.5">
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-11 w-24 animate-pulse rounded-full bg-surface-muted sm:h-9"
                  />
                ))}
              </div>
              <div className="flex items-center justify-between gap-3 lg:justify-end">
                <div className="h-5 w-32 animate-pulse rounded bg-surface-muted" />
                <div className="h-11 w-40 animate-pulse rounded-xl bg-surface-muted sm:h-9" />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-11 w-28 animate-pulse rounded-full bg-surface-muted sm:h-8"
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col overflow-hidden rounded-2xl border border-surface-border bg-surface"
              >
                <div className="aspect-square w-full border-b border-surface-border/75 bg-surface p-3 sm:p-4">
                  <div className="h-full w-full animate-pulse rounded-xl bg-surface-muted/75" />
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3.5 w-28 animate-pulse rounded bg-surface-muted" />
                    <div className="h-3.5 w-20 animate-pulse rounded bg-surface-muted" />
                  </div>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
                    <div className="h-5 w-2/3 animate-pulse rounded bg-surface-muted" />
                  </div>
                  <div className="mt-2.5 h-3.5 w-11/12 animate-pulse rounded bg-surface-muted" />
                  <div className="mt-auto pt-4">
                    <div className="flex items-end justify-between gap-3 border-t border-surface-border/75 pt-3">
                      <div className="space-y-1.5">
                        <div className="h-3 w-24 animate-pulse rounded bg-surface-muted" />
                        <div className="h-5 w-28 animate-pulse rounded bg-surface-muted" />
                      </div>
                      <div className="size-9 animate-pulse rounded-full bg-surface-muted" />
                    </div>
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
