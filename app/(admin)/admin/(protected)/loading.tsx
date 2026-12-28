export default function AdminDashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat halaman admin"
      className="space-y-6 animate-pulse"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <div className="h-8 w-44 rounded-lg bg-admin-subtle" />
          <div className="h-4 w-72 rounded-lg bg-admin-subtle" />
        </div>
        <div className="flex gap-2">
          <div className="h-11 w-36 rounded-xl bg-admin-subtle" />
          <div className="h-11 w-36 rounded-xl bg-admin-subtle" />
        </div>
      </div>

      <div className="h-14 rounded-2xl border border-admin-border bg-admin-surface" />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-32 rounded-2xl border border-admin-border bg-admin-surface p-5"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="h-80 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-8" />
        <div className="h-80 rounded-2xl border border-admin-border bg-admin-surface lg:col-span-4" />
      </div>
      <span className="sr-only">Memuat konten admin Kopi Rakyat...</span>
    </div>
  );
}
