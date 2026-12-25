"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Lock,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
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
      return "bg-success/15 text-success";
    case AuditStatus.FAILURE:
      return "bg-danger/10 text-danger";
    case AuditStatus.BLOCKED:
      return "bg-accent-dim text-brand";
    default:
      return "bg-surface-muted text-copy-muted";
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

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-surface-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[1rem] font-bold text-copy-primary">
              Log Aktivitas Admin
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-copy-muted">
              <Lock
                className="size-3.5 shrink-0 text-brand"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>
                Catatan forensik bersifat read-only (append-only) tanpa tombol
                edit atau hapus.
              </span>
            </p>
          </div>
          <span className="inline-flex items-center rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-copy-muted tabular-nums">
            Total {auditLogs.total} log
          </span>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 gap-3 md:grid-cols-12"
        >
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-copy-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <Input
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Cari aksi, email aktor, tipe/ID target..."
              aria-label="Cari log aktivitas"
              className="h-10 rounded-xl border-surface-border bg-base/50 pl-9 pr-9 text-sm"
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
                className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-copy-muted hover:bg-surface-muted hover:text-copy-primary"
              >
                <X className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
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
                className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
              >
                <SelectValue placeholder="Semua Kategori" />
              </SelectTrigger>
              <SelectContent>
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
                className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
              >
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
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
              className="h-10 flex-1 rounded-xl bg-brand px-3 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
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
                className="h-10 shrink-0 rounded-xl border-surface-border bg-surface px-3 text-xs font-semibold text-copy-primary hover:bg-surface-muted"
              >
                <RotateCcw
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="md:sr-only">Reset Filter</span>
              </Button>
            ) : null}
          </div>
        </form>
      </div>

      {/* Audit Table or Empty State */}
      {auditLogs.items.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface px-6 py-14 text-center">
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
            <FileText className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-[1rem] font-semibold text-copy-primary">
            {hasActiveFilters
              ? "Tidak ada log aktivitas yang cocok dengan filter."
              : "Belum ada catatan log aktivitas."}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-copy-muted">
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
                className="h-10 rounded-xl border-surface-border bg-surface px-4 text-sm font-semibold text-copy-primary hover:bg-surface-muted"
              >
                <RotateCcw
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Reset Filter</span>
              </Button>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className={cn(
            "overflow-hidden rounded-2xl border border-surface-border bg-surface transition-opacity",
            isNavigating ? "opacity-70" : "opacity-100",
          )}
        >
          <Table>
            <TableHeader className="bg-surface-muted/70">
              <TableRow className="border-surface-border hover:bg-transparent">
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                  Waktu
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                  Aksi &amp; Kategori
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                  Status
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                  Aktor
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                  Target
                </TableHead>
                <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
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
                    className="border-surface-border hover:bg-surface-muted/25"
                  >
                    <TableCell className="px-4 py-3.5 whitespace-nowrap text-xs font-medium text-copy-primary tabular-nums">
                      {formatDateTimeId(log.createdAt, true)}
                    </TableCell>

                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-copy-primary">
                          {formatAuditActionLabel(log.action)}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="secondary"
                            className="rounded-md bg-surface-muted px-2 py-0.5 text-[10px] font-semibold tracking-wide text-copy-muted"
                          >
                            {log.category}
                          </Badge>
                          <span className="font-mono text-[11px] text-copy-muted">
                            {log.action}
                          </span>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 whitespace-nowrap">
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

                    <TableCell className="px-4 py-3.5 whitespace-nowrap text-xs text-copy-primary">
                      {log.actorEmail ?? (
                        <span className="text-copy-muted">Sistem / Anonim</span>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      {log.targetType || log.targetId ? (
                        <div className="space-y-0.5">
                          {log.targetType ? (
                            <p className="text-xs font-medium text-copy-primary">
                              {log.targetType}
                            </p>
                          ) : null}
                          {log.targetId ? (
                            <p
                              title={log.targetId}
                              className="max-w-[160px] truncate font-mono text-[11px] text-copy-muted"
                            >
                              {log.targetId}
                            </p>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-xs text-copy-muted">—</span>
                      )}
                    </TableCell>

                    <TableCell className="max-w-xs px-4 py-3.5 whitespace-normal">
                      <div className="space-y-1">
                        <span className="inline-flex rounded-md bg-base px-2 py-0.5 font-mono text-[11px] text-copy-muted">
                          IP: {log.ipAddress?.trim() || "Akses Lokal"}
                        </span>
                        {metadataEntries.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {metadataEntries.map((entry) => (
                              <span
                                key={entry.key}
                                className="inline-flex rounded-md bg-surface-muted/70 px-1.5 py-0.5 text-[11px] text-copy-muted"
                              >
                                <span className="font-medium text-copy-primary">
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

          {/* Server-Side Pagination Controls */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-surface-border bg-base/40 px-4 py-3 sm:flex-row">
            <p className="text-xs font-medium text-copy-muted tabular-nums">
              Halaman{" "}
              <span className="font-semibold text-copy-primary">
                {auditLogs.page}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-copy-primary">
                {auditLogs.totalPages}
              </span>{" "}
              · Total{" "}
              <span className="font-semibold text-copy-primary">
                {auditLogs.total}
              </span>{" "}
              log
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={auditLogs.page <= 1 || isNavigating}
                onClick={() => navigateAudit({ page: auditLogs.page - 1 })}
                className="rounded-xl border-surface-border bg-surface text-xs font-semibold text-copy-primary hover:bg-surface-muted"
              >
                <ChevronLeft
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Sebelumnya</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={auditLogs.page >= auditLogs.totalPages || isNavigating}
                onClick={() => navigateAudit({ page: auditLogs.page + 1 })}
                className="rounded-xl border-surface-border bg-surface text-xs font-semibold text-copy-primary hover:bg-surface-muted"
              >
                <span>Berikutnya</span>
                <ChevronRight
                  className="size-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
