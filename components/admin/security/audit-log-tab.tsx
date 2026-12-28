"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Lock,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import { AdminConfirmDialog } from "@/components/admin/admin-confirm-dialog";
import {
  formatAuditActionLabel,
  formatDateTimeId,
  formatSafeMetadataEntries,
  type AuditCategoryFilter,
  type AuditLogFilterState,
  type AuditStatusFilter,
  type SerializedAuditLogPage,
} from "@/components/admin/security/security-types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AuditCategory, AuditStatus } from "@/generated/prisma/enums";
import { downloadAdminExport } from "@/lib/admin-export-client";
import { cn } from "@/lib/utils";

interface AuditLogTabProps {
  auditLogs: SerializedAuditLogPage;
  filters: AuditLogFilterState;
}

const AUDIT_CATEGORY_OPTIONS: Array<{
  value: AuditCategoryFilter;
  label: string;
}> = [
  { value: "ALL", label: "Semua Kategori" },
  { value: AuditCategory.AUTH, label: "AUTH" },
  { value: AuditCategory.SECURITY, label: "SECURITY" },
  { value: AuditCategory.PRODUCT, label: "PRODUCT" },
  { value: AuditCategory.TESTIMONIAL, label: "TESTIMONIAL" },
  { value: AuditCategory.MEDIA, label: "MEDIA" },
  { value: AuditCategory.SETTINGS, label: "SETTINGS" },
  { value: AuditCategory.EXPORT, label: "EXPORT" },
];

const AUDIT_STATUS_OPTIONS: Array<{
  value: AuditStatusFilter;
  label: string;
}> = [
  { value: "ALL", label: "Semua Status" },
  { value: AuditStatus.SUCCESS, label: "SUCCESS (Berhasil)" },
  { value: AuditStatus.FAILURE, label: "FAILURE (Gagal)" },
  { value: AuditStatus.BLOCKED, label: "BLOCKED (Diblokir)" },
];

function getStatusBadgeClass(status: AuditStatus): string {
  switch (status) {
    case AuditStatus.SUCCESS:
      return "bg-admin-success-tint text-admin-success";
    case AuditStatus.FAILURE:
      return "bg-admin-danger-tint text-admin-danger";
    case AuditStatus.BLOCKED:
      return "bg-admin-warning-tint text-admin-warning";
    default:
      return "bg-admin-subtle text-admin-fg-muted";
  }
}

function getStatusLabel(status: AuditStatus): string {
  switch (status) {
    case AuditStatus.SUCCESS:
      return "Berhasil";
    case AuditStatus.FAILURE:
      return "Gagal";
    case AuditStatus.BLOCKED:
      return "Diblokir";
    default:
      return status;
  }
}

function buildAuditUrl(params: {
  category: AuditCategoryFilter;
  status: AuditStatusFilter;
  search: string;
  page: number;
}): string {
  const qs = new URLSearchParams();
  qs.set("tab", "audit");
  if (params.category !== "ALL") {
    qs.set("category", params.category);
  }
  if (params.status !== "ALL") {
    qs.set("status", params.status);
  }
  const trimmedSearch = params.search.trim();
  if (trimmedSearch) {
    qs.set("q", trimmedSearch);
  }
  if (params.page > 1) {
    qs.set("page", String(params.page));
  }
  return `/admin/security?${qs.toString()}`;
}

export function AuditLogTab({ auditLogs, filters }: AuditLogTabProps) {
  const router = useRouter();
  const [isNavigating, startTransition] = useTransition();
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const [pendingExportFormat, setPendingExportFormat] = useState<"csv" | "json" | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const hasActiveFilters =
    filters.category !== "ALL" ||
    filters.status !== "ALL" ||
    filters.search.trim() !== "";

  function navigateAudit(next: {
    category?: AuditCategoryFilter;
    status?: AuditStatusFilter;
    search?: string;
    page?: number;
  }) {
    const targetUrl = buildAuditUrl({
      category: next.category ?? filters.category,
      status: next.status ?? filters.status,
      search: next.search ?? filters.search,
      page: next.page ?? 1,
    });
    startTransition(() => {
      router.push(targetUrl, { scroll: false });
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateAudit({ search: searchDraft, page: 1 });
  }

  function handleResetFilters() {
    setSearchDraft("");
    navigateAudit({
      category: "ALL",
      status: "ALL",
      search: "",
      page: 1,
    });
  }

  async function handleConfirmExport() {
    if (!pendingExportFormat) return;
    setIsExporting(true);
    const res = await downloadAdminExport({
      resource: "audit",
      format: pendingExportFormat,
      q: filters.search.trim() || undefined,
      category: filters.category,
      status: filters.status,
    });
    setIsExporting(false);
    setPendingExportFormat(null);

    if (res.ok) {
      setBanner({
        type: "success",
        message: `Log audit berhasil diekspor: ${res.filename}`,
      });
    } else {
      setBanner({ type: "error", message: res.error });
    }
  }

  return (
    <div className="space-y-4">
      {banner ? (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          aria-live={banner.type === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start justify-between gap-2.5 rounded-2xl border px-4 py-3 text-sm",
            banner.type === "success"
              ? "border-admin-success-border bg-admin-success-tint text-admin-success"
              : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
          )}
        >
          <div className="flex items-start gap-2.5">
            {banner.type === "success" ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Tutup pemberitahuan"
            className="flex size-8 items-center justify-center rounded-lg hover:bg-black/20"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-admin-border bg-admin-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[1rem] font-semibold text-admin-fg">
              Log Aktivitas Admin
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-admin-fg-muted">
              <Lock
                className="size-3.5 shrink-0 text-admin-copper"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                Catatan forensik bersifat read-only (append-only) tanpa tombol
                edit atau hapus.
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              role="status"
              aria-live="polite"
              className="inline-flex min-h-9 items-center rounded-lg bg-admin-subtle px-2.5 py-1 font-mono text-xs font-semibold text-admin-cream tabular-nums"
            >
              Total {auditLogs.total} log
            </span>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-3.5 text-xs font-semibold text-admin-fg hover:bg-admin-subtle hover:text-admin-fg"
                >
                  <Download className="size-4" aria-hidden="true" />
                  <span>Ekspor</span>
                  <ChevronDown className="size-4" aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="admin-console-dark rounded-xl border border-admin-border-strong bg-admin-surface text-admin-fg"
              >
                <DropdownMenuItem
                  onSelect={() => setPendingExportFormat("csv")}
                  className="min-h-11 cursor-pointer rounded-lg text-sm focus:bg-admin-subtle focus:text-admin-fg"
                >
                  Ekspor CSV (mengikuti filter)
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => setPendingExportFormat("json")}
                  className="min-h-11 cursor-pointer rounded-lg text-sm focus:bg-admin-subtle focus:text-admin-fg"
                >
                  Ekspor JSON (mengikuti filter)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 gap-3 md:grid-cols-12"
        >
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-admin-fg-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Cari aksi, email aktor, tipe/ID target..."
              aria-label="Cari log aktivitas"
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas pl-10 pr-12 text-sm text-admin-fg placeholder:text-admin-placeholder"
            />
            {searchDraft ? (
              <button
                type="button"
                onClick={() => {
                  setSearchDraft("");
                  if (filters.search) {
                    navigateAudit({ search: "", page: 1 });
                  }
                }}
                aria-label="Hapus kata kunci pencarian"
                className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-admin-fg-muted hover:text-admin-fg"
              >
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {/* Category Select */}
          <div className="md:col-span-3">
            <Select
              value={filters.category}
              onValueChange={(value) =>
                navigateAudit({
                  category: value as AuditCategoryFilter,
                  page: 1,
                })
              }
              disabled={isNavigating}
            >
              <SelectTrigger
                aria-label="Filter kategori log"
                className="min-h-11 w-full rounded-xl border-admin-border-strong bg-admin-canvas text-sm text-admin-fg"
              >
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                {AUDIT_CATEGORY_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Select */}
          <div className="md:col-span-2">
            <Select
              value={filters.status}
              onValueChange={(value) =>
                navigateAudit({
                  status: value as AuditStatusFilter,
                  page: 1,
                })
              }
              disabled={isNavigating}
            >
              <SelectTrigger
                aria-label="Filter status log"
                className="min-h-11 w-full rounded-xl border-admin-border-strong bg-admin-canvas text-sm text-admin-fg"
              >
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                {AUDIT_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Submit / Reset */}
          <div className="flex items-center gap-2 md:col-span-2">
            <Button
              type="submit"
              disabled={isNavigating}
              className="min-h-11 flex-1 rounded-xl bg-admin-copper px-3 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
            >
              Cari
            </Button>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="outline"
                disabled={isNavigating}
                onClick={handleResetFilters}
                title="Reset Filter"
                aria-label="Reset Filter"
                className="min-h-11 shrink-0 rounded-xl border-admin-border-strong bg-admin-canvas px-3 text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
              >
                <RotateCcw
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="md:sr-only">Reset</span>
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      {/* Audit Table / Mobile Cards or Empty State */}
      {auditLogs.items.length === 0 ? (
        <div className="rounded-2xl border border-admin-border bg-admin-surface px-6 py-14 text-center">
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-admin-subtle text-admin-copper">
            <FileText className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-admin-fg">
            {hasActiveFilters
              ? "Tidak ada log aktivitas yang cocok dengan filter."
              : "Belum ada catatan log aktivitas."}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-admin-fg-muted">
            {hasActiveFilters
              ? "Coba ubah kata kunci pencarian, kategori, atau status untuk melihat entri lainnya."
              : "Aktivitas autentikasi, perubahan keamanan, serta pengelolaan produk dan testimoni akan tampil otomatis di sini."}
          </p>
          {hasActiveFilters ? (
            <div className="mt-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleResetFilters}
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-sm font-semibold text-admin-fg hover:bg-admin-subtle"
              >
                <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Reset Filter</span>
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "space-y-3 transition-opacity",
            isNavigating ? "opacity-70" : "opacity-100",
          )}
        >
          {/* Desktop Table (md+) */}
          <div className="hidden overflow-hidden rounded-2xl border border-admin-border bg-admin-surface md:block">
            <Table>
              <TableHeader className="bg-admin-subtle">
                <TableRow className="border-admin-border hover:bg-transparent">
                  <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Waktu
                  </TableHead>
                  <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Aksi &amp; Kategori
                  </TableHead>
                  <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Status
                  </TableHead>
                  <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Aktor
                  </TableHead>
                  <TableHead className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Target
                  </TableHead>
                  <TableHead className="min-w-[200px] px-3 py-3 text-xs font-semibold uppercase tracking-wider text-admin-fg-muted">
                    Detail / IP
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.items.map((log) => {
                  const metadataEntries = formatSafeMetadataEntries(log.metadata);

                  return (
                    <TableRow
                      key={log.id}
                      className="border-admin-border hover:bg-admin-subtle/40"
                    >
                      <TableCell className="whitespace-nowrap px-3 py-3 font-mono text-xs font-medium tabular-nums text-admin-cream">
                        {formatDateTimeId(log.createdAt, true)}
                      </TableCell>

                      <TableCell className="max-w-[230px] whitespace-normal px-3 py-3">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-admin-fg">
                            {formatAuditActionLabel(log.action)}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="secondary"
                              className="rounded-md bg-admin-subtle px-2 py-0.5 text-[10px] font-semibold tracking-wide text-admin-cream"
                            >
                              {log.category}
                            </Badge>
                            <span className="break-all font-mono text-[11px] text-admin-fg-muted">
                              {log.action}
                            </span>
                          </div>
                        </div>
                      </TableCell>

                      <TableCell className="whitespace-nowrap px-3 py-3">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "rounded-lg px-2.5 py-0.5 text-xs font-semibold",
                            getStatusBadgeClass(log.status),
                          )}
                        >
                          {getStatusLabel(log.status)}
                        </Badge>
                      </TableCell>

                      <TableCell className="max-w-[170px] whitespace-normal break-all px-3 py-3 text-xs text-admin-fg">
                        {log.actorEmail ?? (
                          <span className="text-admin-fg-muted">
                            Sistem / Anonim
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="max-w-[130px] whitespace-normal px-3 py-3">
                        {log.targetType || log.targetId ? (
                          <div className="space-y-0.5">
                            {log.targetType ? (
                              <p className="truncate text-xs font-medium text-admin-fg">
                                {log.targetType}
                              </p>
                            ) : null}
                            {log.targetId ? (
                              <p
                                title={log.targetId}
                                className="max-w-[130px] truncate font-mono text-[11px] text-admin-fg-muted"
                              >
                                {log.targetId}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-xs text-admin-fg-muted">—</span>
                        )}
                      </TableCell>

                      <TableCell className="min-w-[200px] whitespace-normal px-3 py-3">
                        <div className="space-y-1">
                          <span className="inline-flex rounded-md bg-admin-canvas px-2 py-0.5 font-mono text-[11px] text-admin-fg-muted">
                            IP: {log.ipAddress?.trim() || "Akses Lokal"}
                          </span>
                          {metadataEntries.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {metadataEntries.map((entry) => (
                                <span
                                  key={entry.key}
                                  className="inline-flex max-w-full flex-wrap break-all rounded-md bg-admin-subtle px-1.5 py-0.5 text-[11px] text-admin-fg-muted"
                                >
                                  <span className="font-medium text-admin-fg">
                                    {entry.key}:
                                  </span>
                                  &nbsp;{entry.value}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card List (< 768px) */}
          <div className="space-y-3 md:hidden">
            {auditLogs.items.map((log) => (
              <article
                key={log.id}
                className="space-y-2.5 rounded-2xl border border-admin-border bg-admin-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-admin-subtle px-2 py-0.5 text-[10px] font-semibold text-admin-cream"
                  >
                    {log.category}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "rounded-lg px-2 py-0.5 text-[11px] font-semibold",
                      getStatusBadgeClass(log.status),
                    )}
                  >
                    {getStatusLabel(log.status)}
                  </Badge>
                </div>
                <p className="text-sm font-semibold text-admin-fg">
                  {formatAuditActionLabel(log.action)}
                </p>
                <p className="font-mono text-[11px] text-admin-fg-muted">
                  {log.action}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-admin-border pt-2 font-mono text-[11px] text-admin-fg-muted">
                  <span>{formatDateTimeId(log.createdAt, true)}</span>
                  <span>IP: {log.ipAddress?.trim() || "Lokal"}</span>
                </div>
              </article>
            ))}
          </div>

          {/* Server-Side Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-admin-border bg-admin-surface px-4 py-3 sm:flex-row">
            <p className="text-xs font-medium text-admin-fg-muted tabular-nums">
              Halaman{" "}
              <span className="font-semibold text-admin-fg">
                {auditLogs.page}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-admin-fg">
                {auditLogs.totalPages}
              </span>{" "}
              · Total{" "}
              <span className="font-semibold text-admin-fg">
                {auditLogs.total}
              </span>{" "}
              log
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={auditLogs.page <= 1 || isNavigating}
                onClick={() => navigateAudit({ page: auditLogs.page - 1 })}
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
              >
                <ChevronLeft
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Sebelumnya</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={auditLogs.page >= auditLogs.totalPages || isNavigating}
                onClick={() => navigateAudit({ page: auditLogs.page + 1 })}
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
              >
                <span>Berikutnya</span>
                <ChevronRight
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Level 1 Confirm: Export Audit Log */}
      <AdminConfirmDialog
        open={Boolean(pendingExportFormat)}
        onOpenChange={(open) => !open && setPendingExportFormat(null)}
        title={`Ekspor Log Aktivitas (${pendingExportFormat?.toUpperCase() ?? ""})?`}
        description="File akan mengunduh catatan audit sesuai filter pencarian, kategori, dan status saat ini."
        confirmLabel="Unduh Ekspor"
        isPending={isExporting}
        onConfirm={handleConfirmExport}
      />
    </div>
  );
}
