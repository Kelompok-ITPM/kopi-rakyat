export default function AdminSettingsLoading() {
  return (
    <div
      role="status"
      aria-label="Memuat pengaturan toko admin"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-8 w-52 rounded-lg bg-admin-subtle" />
        <div className="h-4 w-80 rounded bg-admin-subtle" />
      </div>
      <div className="flex gap-2">
        <div className="h-11 w-36 rounded-xl bg-admin-subtle" />
        <div className="h-11 w-44 rounded-xl bg-admin-subtle" />
        <div className="h-11 w-40 rounded-xl bg-admin-subtle" />
      </div>
      <div className="h-96 rounded-2xl border border-admin-border bg-admin-surface p-6" />
      <span className="sr-only">Memuat pengaturan toko Kopi Rakyat...</span>
    </div>
  );
}
