"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Trash2,
} from "lucide-react";
import {
  cleanupOrphanMediaAction,
  scanCloudinaryMediaAction,
  type CloudinaryMediaItem,
  type CloudinaryMediaScanData,
} from "@/app/actions/media";
import { AdminDestructiveConfirmDialog } from "@/components/admin/admin-confirm-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MAX_ORPHAN_CLEANUP_BATCH } from "@/lib/validators/media";

type MediaFilter = "ALL" | "USED" | "RECENT_PROTECTED" | "ORPHAN";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaCloudinaryTab() {
  const [scanData, setScanData] = useState<CloudinaryMediaScanData | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [filter, setFilter] = useState<MediaFilter>("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);

  async function handleScan() {
    if (isScanning) return;
    setIsScanning(true);
    setBanner(null);
    const res = await scanCloudinaryMediaAction();
    setIsScanning(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setScanData(res.data);
    setSelectedIds([]);

    if (!res.data.configured) {
      setBanner({
        type: "info",
        message:
          res.data.warning ||
          "Kredensial Cloudinary belum dikonfigurasi pada file .env. Pemindaian media dilewati.",
      });
      return;
    }

    setBanner({
      type: "success",
      message: `Pemindaian selesai: ${res.data.summary.total} aset ditemukan (${res.data.summary.orphan} orphan).`,
    });
  }

  const filteredItems = useMemo<CloudinaryMediaItem[]>(() => {
    if (!scanData) return [];
    if (filter === "ALL") return scanData.items;
    return scanData.items.filter((item) => item.status === filter);
  }, [scanData, filter]);

  const orphanItems = useMemo(
    () => (scanData?.items ?? []).filter((item) => item.deletable),
    [scanData],
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  function toggleSelect(item: CloudinaryMediaItem) {
    if (!item.deletable) return;
    setSelectedIds((prev) => {
      if (prev.includes(item.publicId)) {
        return prev.filter((id) => id !== item.publicId);
      }
      if (prev.length >= MAX_ORPHAN_CLEANUP_BATCH) {
        setBanner({
          type: "error",
          message: `Maksimal ${MAX_ORPHAN_CLEANUP_BATCH} media orphan dapat dibersihkan per eksekusi.`,
        });
        return prev;
      }
      return [...prev, item.publicId];
    });
  }

  function handleSelectAllOrphans() {
    const cap = orphanItems
      .slice(0, MAX_ORPHAN_CLEANUP_BATCH)
      .map((item) => item.publicId);
    setSelectedIds(cap);
  }

  async function handleConfirmCleanup(confirmationText: "HAPUS") {
    if (selectedIds.length === 0) return;
    setIsCleaning(true);
    const res = await cleanupOrphanMediaAction({
      publicIds: selectedIds,
      confirmationText,
    });
    setIsCleaning(false);
    setConfirmOpen(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setBanner({
      type: "success",
      message: `${res.data.deletedCount} media orphan dihapus permanen (${res.data.skippedReferencedCount} terpakai dilewati, ${res.data.skippedGracePeriodCount} dilindungi dilewati).`,
    });
    setSelectedIds([]);
    await handleScan();
  }

  return (
    <div className="space-y-5 rounded-2xl border border-admin-border bg-admin-surface p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1rem] font-semibold text-admin-fg">
            Kebersihan Media Cloudinary
          </h2>
          <p className="mt-0.5 text-xs text-admin-fg-muted">
            Memindai folder{" "}
            <span className="font-mono text-admin-cream">
              kopi-rakyat/products/
            </span>{" "}
            dan mencocokkan referensi gambar aktif di MariaDB.
          </p>
        </div>

        <Button
          type="button"
          disabled={isScanning}
          aria-busy={isScanning}
          onClick={() => void handleScan()}
          className="min-h-11 shrink-0 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
        >
          {isScanning ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Memindai...</span>
            </>
          ) : (
            <>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Pindai Media Orphan</span>
            </>
          )}
        </Button>
      </div>

      {banner ? (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          aria-live={banner.type === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
            banner.type === "success"
              ? "border-admin-success-border bg-admin-success-tint text-admin-success"
              : banner.type === "info"
                ? "border-admin-border-strong bg-admin-info-tint text-admin-info"
                : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
          )}
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : banner.type === "info" ? (
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{banner.message}</span>
        </div>
      ) : null}

      {!scanData ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-border-strong bg-admin-canvas px-6 py-14 text-center">
          <ImageIcon className="size-9 text-admin-fg-muted" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-semibold text-admin-fg">
            Belum ada hasil pemindaian
          </p>
          <p className="mt-1 max-w-md text-xs text-admin-fg-muted">
            Klik tombol <strong>Pindai Media Orphan</strong> untuk memeriksa
            aset yang masih digunakan, dilindungi (&lt; 30 menit), atau aman
            dibersihkan.
          </p>
        </div>
      ) : (
        <>
          {/* 4 Summary Metrics */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <p className="text-xs text-admin-fg-muted">Total Aset</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-admin-fg">
                {scanData.summary.total}
              </p>
            </div>
            <div className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <p className="text-xs text-admin-success">Terpakai di DB</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-admin-success">
                {scanData.summary.used}
              </p>
            </div>
            <div className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <p className="text-xs text-admin-info">
                Dilindungi &lt; {scanData.gracePeriodMinutes} Mnt
              </p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-admin-info">
                {scanData.summary.recentProtected}
              </p>
            </div>
            <div className="rounded-xl border border-admin-border bg-admin-canvas p-4">
              <p className="text-xs text-admin-warning">Media Orphan</p>
              <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-admin-warning">
                {scanData.summary.orphan}
              </p>
              <p className="mt-0.5 font-mono text-[11px] tabular-nums text-admin-fg-muted">
                {formatBytes(scanData.summary.orphanBytes)}
              </p>
            </div>
          </div>

          {/* Filter Chips & Bulk Cleanup Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "ALL", label: "Semua Media" },
                  { key: "USED", label: "Terpakai" },
                  { key: "RECENT_PROTECTED", label: "Dilindungi" },
                  { key: "ORPHAN", label: "Orphan Saja" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  aria-pressed={filter === chip.key}
                  onClick={() => setFilter(chip.key)}
                  className={cn(
                    "min-h-11 rounded-xl border px-3 text-xs font-semibold transition-colors",
                    filter === chip.key
                      ? "border-admin-copper bg-admin-subtle text-admin-fg"
                      : "border-admin-border bg-admin-canvas text-admin-fg-muted hover:text-admin-fg",
                  )}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {orphanItems.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSelectAllOrphans}
                  className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-3 text-xs font-semibold text-admin-fg"
                >
                  Pilih Semua Orphan (≤{MAX_ORPHAN_CLEANUP_BATCH})
                </Button>
                <Button
                  type="button"
                  disabled={selectedIds.length === 0 || isCleaning}
                  onClick={() => setConfirmOpen(true)}
                  className="min-h-11 rounded-xl bg-admin-danger-solid px-4 text-xs font-semibold text-admin-fg hover:bg-admin-danger-solid-hover disabled:opacity-45"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  <span>
                    Bersihkan Media Orphan Terpilih ({selectedIds.length})
                  </span>
                </Button>
              </div>
            ) : null}
          </div>

          {/* Media Grid */}
          {filteredItems.length === 0 ? (
            <p className="rounded-xl border border-dashed border-admin-border-strong bg-admin-canvas p-10 text-center text-xs text-admin-fg-muted">
              Tidak ada aset media pada kategori filter ini.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => {
                const checked = selectedSet.has(item.publicId);
                const shortId =
                  item.publicId.replace(/^kopi-rakyat\/products\//, "") ||
                  item.publicId;

                return (
                  <article
                    key={item.publicId}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-2xl border bg-admin-canvas",
                      checked ? "border-admin-copper" : "border-admin-border",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-admin-border px-2.5 py-2">
                      {item.deletable ? (
                        <label className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-admin-subtle">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(item)}
                            aria-label={`Pilih media orphan ${shortId}`}
                            className="size-4 accent-[#DF944D]"
                          />
                        </label>
                      ) : (
                        <span
                          title="Media terkunci dan tidak dapat dihapus"
                          className="inline-flex size-11 items-center justify-center text-admin-fg-muted"
                        >
                          <Lock className="size-4" aria-hidden="true" />
                        </span>
                      )}

                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                          item.status === "USED"
                            ? "bg-admin-success-tint text-admin-success"
                            : item.status === "RECENT_PROTECTED"
                              ? "bg-admin-info-tint text-admin-info"
                              : "bg-admin-warning-tint text-admin-warning",
                        )}
                      >
                        {item.status === "USED"
                          ? "Terpakai"
                          : item.status === "RECENT_PROTECTED"
                            ? "Dilindungi"
                            : "Orphan"}
                      </span>
                    </div>

                    {/* Museum-Mat #FFFFFF Frame */}
                    <div className="aspect-square w-full bg-[#FFFFFF] p-3">
                      <Image
                        src={item.secureUrl}
                        alt={shortId}
                        width={260}
                        height={260}
                        className="size-full object-contain"
                      />
                    </div>

                    <div className="space-y-1 p-3 text-[11px]">
                      <p className="truncate font-mono font-medium text-admin-fg" title={item.publicId}>
                        {shortId}
                      </p>
                      <p className="font-mono tabular-nums text-admin-fg-muted">
                        {item.width && item.height
                          ? `${item.width}×${item.height} · `
                          : ""}
                        {item.format.toUpperCase()} · {formatBytes(item.bytes)}
                      </p>
                      {item.linkedProducts.length > 0 ? (
                        <p className="truncate text-admin-success">
                          {item.linkedProducts.map((p) => p.name).join(", ")}
                        </p>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Level 2 Confirm: Cleanup Orphan Media (HAPUS) */}
      <AdminDestructiveConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Hapus Permanen ${selectedIds.length} Media Orphan?`}
        warningText="Tindakan ini permanen dan menghapus file gambar terpilih langsung dari Cloudinary setelah verifikasi ulang database."
        itemLabels={selectedIds.map((id) =>
          id.replace(/^kopi-rakyat\/products\//, ""),
        )}
        totalCount={selectedIds.length}
        confirmLabel="Bersihkan Permanen"
        isPending={isCleaning}
        onConfirm={handleConfirmCleanup}
      />
    </div>
  );
}
