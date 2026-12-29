"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  bulkDeleteTestimonialsAction,
  bulkToggleTestimonialsAction,
  createTestimonialAction,
  deleteTestimonialAction,
  toggleTestimonialPublishAction,
  updateTestimonialAction,
} from "@/app/actions/testimonials";
import {
  AdminConfirmDialog,
  AdminDestructiveConfirmDialog,
} from "@/components/admin/admin-confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import type { TestimonialSource } from "@/generated/prisma/enums";
import { downloadAdminExport } from "@/lib/admin-export-client";
import type {
  AdminProductSelectOption,
  AdminTestimonialItem,
} from "@/lib/queries/admin";
import { cn } from "@/lib/utils";
import { MAX_BULK_BATCH_SIZE } from "@/lib/validators/product";

type SourceFilter = "ALL" | TestimonialSource;
type RatingFilter = "ALL" | "5" | "4" | "low";
type StatusFilter = "ALL" | "PUBLISHED" | "HIDDEN";
type SortOption = "newest" | "rating-desc" | "rating-asc" | "author-asc";

const SOURCE_OPTIONS: readonly TestimonialSource[] = [
  "Shopee",
  "WhatsApp",
  "Google",
  "Lainnya",
];

interface ReviewManagerProps {
  initialTestimonials: AdminTestimonialItem[];
  productOptions: AdminProductSelectOption[];
  initialOpenNew?: boolean;
}

interface ReviewFormState {
  authorName: string;
  source: TestimonialSource;
  rating: number;
  productId: string;
  content: string;
  isPublished: boolean;
}

function createEmptyFormState(): ReviewFormState {
  return {
    authorName: "",
    source: "Shopee",
    rating: 5,
    productId: "",
    content: "",
    isPublished: true,
  };
}

export function ReviewManager({
  initialTestimonials,
  productOptions,
  initialOpenNew = false,
}: ReviewManagerProps) {
  const router = useRouter();
  const [testimonials, setTestimonials] =
    useState<AdminTestimonialItem[]>(initialTestimonials);
  const [prevInitialTestimonials, setPrevInitialTestimonials] =
    useState<AdminTestimonialItem[]>(initialTestimonials);
  if (prevInitialTestimonials !== initialTestimonials) {
    setPrevInitialTestimonials(initialTestimonials);
    setTestimonials(initialTestimonials);
  }

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("ALL");
  const [ratingFilter, setRatingFilter] = useState<RatingFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortOption, setSortOption] = useState<SortOption>("newest");

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Feedback
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Confirmations & export
  const [pendingExportFormat, setPendingExportFormat] = useState<"csv" | "json" | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminTestimonialItem | null>(null);
  const [isDeletingSingle, setIsDeletingSingle] = useState(false);
  const [bulkLevel1Action, setBulkLevel1Action] = useState<null | "publish" | "hide">(null);
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  // Slide-over drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminTestimonialItem | null>(null);
  const [form, setForm] = useState<ReviewFormState>(createEmptyFormState);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const deepLinkRef = useRef(false);
  useEffect(() => {
    if (deepLinkRef.current) return;
    if (initialOpenNew) {
      deepLinkRef.current = true;
      openCreateDrawer();
    }
  }, [initialOpenNew]);

  function openCreateDrawer() {
    setEditingItem(null);
    setForm(createEmptyFormState());
    setFormError(null);
    setFieldErrors({});
    setMobilePreviewOpen(false);
    setDrawerOpen(true);
  }

  function openEditDrawer(item: AdminTestimonialItem) {
    setEditingItem(item);
    setForm({
      authorName: item.authorName,
      source: item.source,
      rating: item.rating,
      productId: item.productId ?? "",
      content: item.content,
      isPublished: item.isPublished,
    });
    setFormError(null);
    setFieldErrors({});
    setMobilePreviewOpen(false);
    setDrawerOpen(true);
  }

  const summary = useMemo(() => {
    const published = testimonials.filter((t) => t.isPublished).length;
    const avg =
      testimonials.length > 0
        ? testimonials.reduce((acc, t) => acc + t.rating, 0) / testimonials.length
        : 0;
    return {
      published,
      hidden: testimonials.length - published,
      average: avg.toFixed(1),
      total: testimonials.length,
    };
  }, [testimonials]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = testimonials.filter((item) => {
      if (q) {
        const hay = [item.authorName, item.content, item.product?.name ?? ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (sourceFilter !== "ALL" && item.source !== sourceFilter) return false;
      if (ratingFilter === "5" && item.rating !== 5) return false;
      if (ratingFilter === "4" && item.rating !== 4) return false;
      if (ratingFilter === "low" && item.rating > 3) return false;
      if (statusFilter === "PUBLISHED" && !item.isPublished) return false;
      if (statusFilter === "HIDDEN" && item.isPublished) return false;
      return true;
    });

    const sorted = [...list];
    if (sortOption === "rating-desc") {
      sorted.sort((a, b) => b.rating - a.rating);
    } else if (sortOption === "rating-asc") {
      sorted.sort((a, b) => a.rating - b.rating);
    } else if (sortOption === "author-asc") {
      sorted.sort((a, b) => a.authorName.localeCompare(b.authorName, "id"));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    return sorted;
  }, [testimonials, searchQuery, sourceFilter, ratingFilter, statusFilter, sortOption]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    sourceFilter !== "ALL" ||
    ratingFilter !== "ALL" ||
    statusFilter !== "ALL";

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedItems = useMemo(
    () => testimonials.filter((t) => selectedSet.has(t.id)),
    [testimonials, selectedSet],
  );
  const selectableFilteredIds = useMemo(
    () => filteredItems.slice(0, MAX_BULK_BATCH_SIZE).map((t) => t.id),
    [filteredItems],
  );
  const allFilteredSelected =
    selectableFilteredIds.length > 0 &&
    selectableFilteredIds.every((id) => selectedSet.has(id));

  function toggleSelectAll() {
    setSelectedIds(allFilteredSelected ? [] : selectableFilteredIds);
  }

  function toggleSelectRow(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_BULK_BATCH_SIZE) {
        setBanner({
          type: "error",
          message: `Maksimal ${MAX_BULK_BATCH_SIZE} testimoni dapat dipilih sekaligus.`,
        });
        return prev;
      }
      return [...prev, id];
    });
  }

  function resetFilters() {
    setSearchQuery("");
    setSourceFilter("ALL");
    setRatingFilter("ALL");
    setStatusFilter("ALL");
    setSortOption("newest");
  }

  async function handleConfirmExport() {
    if (!pendingExportFormat) return;
    setIsExporting(true);
    const res = await downloadAdminExport({
      resource: "testimonials",
      format: pendingExportFormat,
      q: searchQuery.trim() || undefined,
      source: sourceFilter,
      rating: ratingFilter,
      status: statusFilter,
      sort: sortOption,
    });
    setIsExporting(false);
    setPendingExportFormat(null);
    if (res.ok) {
      setBanner({
        type: "success",
        message: `File ekspor berhasil diunduh: ${res.filename}`,
      });
    } else {
      setBanner({ type: "error", message: res.error });
    }
  }

  async function handleQuickToggle(item: AdminTestimonialItem) {
    setBusyRowId(item.id);
    const nextValue = !item.isPublished;
    const res = await toggleTestimonialPublishAction({
      id: item.id,
      isPublished: nextValue,
    });
    setBusyRowId(null);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setTestimonials((prev) =>
      prev.map((t) => (t.id === item.id ? { ...t, isPublished: nextValue } : t)),
    );
    setBanner({
      type: "success",
      message: `Testimoni "${item.authorName}" ${nextValue ? "dipublikasikan" : "disembunyikan"}.`,
    });
    router.refresh();
  }

  async function handleConfirmDeleteSingle() {
    if (!deleteTarget) return;
    setIsDeletingSingle(true);
    const res = await deleteTestimonialAction({ id: deleteTarget.id });
    setIsDeletingSingle(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      setDeleteTarget(null);
      return;
    }

    setTestimonials((prev) => prev.filter((t) => t.id !== deleteTarget.id));
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setBanner({
      type: "success",
      message: `Testimoni dari "${deleteTarget.authorName}" berhasil dihapus.`,
    });
    setDeleteTarget(null);
    router.refresh();
  }

  async function handleBulkLevel1Confirm() {
    if (!bulkLevel1Action || selectedIds.length === 0) return;
    setIsBulkRunning(true);
    const isPublished = bulkLevel1Action === "publish";
    const res = await bulkToggleTestimonialsAction({
      ids: selectedIds,
      isPublished,
    });
    setIsBulkRunning(false);
    setBulkLevel1Action(null);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setTestimonials((prev) =>
      prev.map((t) => (selectedSet.has(t.id) ? { ...t, isPublished } : t)),
    );
    setSelectedIds([]);
    setBanner({
      type: "success",
      message: `${res.data.affectedCount} testimoni berhasil ${isPublished ? "dipublikasikan" : "disembunyikan"}.`,
    });
    router.refresh();
  }

  async function handleBulkDeleteConfirm(confirmationText: "HAPUS") {
    if (selectedIds.length === 0) return;
    setIsBulkRunning(true);
    const res = await bulkDeleteTestimonialsAction({
      ids: selectedIds,
      confirmationText,
    });
    setIsBulkRunning(false);
    setBulkDeleteOpen(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setTestimonials((prev) => prev.filter((t) => !selectedSet.has(t.id)));
    setSelectedIds([]);
    setBanner({
      type: "success",
      message: `${res.data.deletedCount} testimoni berhasil dihapus permanen.`,
    });
    router.refresh();
  }

  function handleRatingKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      setForm((prev) => ({ ...prev, rating: Math.min(5, prev.rating + 1) }));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      setForm((prev) => ({ ...prev, rating: Math.max(1, prev.rating - 1) }));
    } else if (event.key === "Home") {
      event.preventDefault();
      setForm((prev) => ({ ...prev, rating: 1 }));
    } else if (event.key === "End") {
      event.preventDefault();
      setForm((prev) => ({ ...prev, rating: 5 }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setFormError(null);
    setFieldErrors({});
    setIsSaving(true);

    const payload = {
      authorName: form.authorName,
      source: form.source,
      rating: form.rating,
      content: form.content,
      productId: form.productId || null,
      isPublished: form.isPublished,
    };

    const res = editingItem
      ? await updateTestimonialAction({ ...payload, id: editingItem.id })
      : await createTestimonialAction(payload);

    setIsSaving(false);

    if (!res.ok) {
      setFormError(res.error);
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      return;
    }

    setDrawerOpen(false);
    setBanner({
      type: "success",
      message: editingItem
        ? `Testimoni dari "${form.authorName}" berhasil diperbarui.`
        : `Testimoni baru dari "${form.authorName}" berhasil ditambahkan.`,
    });
    router.refresh();
  }

  const linkedProductName =
    productOptions.find((p) => p.id === form.productId)?.name ?? null;

  const LivePreviewCard = (
    <div className="space-y-3">
      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-admin-cream">
        Pratinjau Kartu Testimoni
      </p>
      <article className="rounded-2xl border border-[#E4D9CB] bg-[#FAF7F2] p-5 text-[#1C1613] shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 text-[#B86B2B]" aria-label={`Rating ${form.rating} dari 5`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={cn(
                  "size-4",
                  i < form.rating ? "fill-current" : "text-[#E4D9CB]",
                )}
                aria-hidden="true"
              />
            ))}
          </div>
          <span className="rounded-lg bg-[#F2EBE1] px-2 py-0.5 text-[11px] font-semibold text-[#5C3A21]">
            {form.source}
          </span>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#1C1613]">
          &ldquo;{form.content || "Tulis ulasan pelanggan di formulir untuk melihat pratinjau langsung."}&rdquo;
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4D9CB] pt-3">
          <p className="text-sm font-semibold text-[#1C1613]">
            {form.authorName || "Nama Pelanggan"}
          </p>
          {linkedProductName ? (
            <span className="rounded-full bg-[#5C3A21] px-2.5 py-0.5 text-[11px] font-medium text-[#FAF7F2]">
              {linkedProductName}
            </span>
          ) : null}
        </div>
      </article>
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-admin-fg sm:text-[1.75rem]">
            Kelola Testimoni
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted tabular-nums">
            {summary.published} tayang · {summary.hidden} disembunyikan ·
            Rata-rata {summary.average} / 5.0
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-surface px-4 text-sm font-semibold text-admin-fg hover:bg-admin-subtle hover:text-admin-fg"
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

          <Button
            type="button"
            onClick={openCreateDrawer}
            className="min-h-11 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Testimoni</span>
          </Button>
        </div>
      </section>

      {/* Banner */}
      {banner ? (
        <div
          role={banner.type === "error" ? "alert" : "status"}
          aria-live={banner.type === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm",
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
            className="flex size-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/20"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Filter & Sort Toolbar */}
      {testimonials.length > 0 ? (
        <section
          aria-label="Pencarian dan filter testimoni"
          className="space-y-3 rounded-2xl border border-admin-border bg-admin-surface p-4"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-admin-fg-muted"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama pelanggan, isi ulasan, atau produk..."
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas pl-10 pr-12 text-sm text-admin-fg placeholder:text-admin-placeholder"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian testimoni"
                  className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-admin-fg-muted hover:text-admin-fg"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-7">
              <Select
                value={sourceFilter}
                onValueChange={(v) => setSourceFilter(v as SourceFilter)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Sumber" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="ALL">Semua Sumber</SelectItem>
                  {SOURCE_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={ratingFilter}
                onValueChange={(v) => setRatingFilter(v as RatingFilter)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Rating" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="ALL">Semua Rating</SelectItem>
                  <SelectItem value="5">5 Bintang</SelectItem>
                  <SelectItem value="4">4 Bintang</SelectItem>
                  <SelectItem value="low">1–3 Bintang</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={statusFilter}
                onValueChange={(v) => setStatusFilter(v as StatusFilter)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="ALL">Semua Status</SelectItem>
                  <SelectItem value="PUBLISHED">Dipublikasikan</SelectItem>
                  <SelectItem value="HIDDEN">Disembunyikan</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={sortOption}
                onValueChange={(v) => setSortOption(v as SortOption)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Urutkan" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="newest">Terbaru</SelectItem>
                  <SelectItem value="rating-desc">Rating Tertinggi</SelectItem>
                  <SelectItem value="rating-asc">Rating Terendah</SelectItem>
                  <SelectItem value="author-asc">Nama A–Z</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p role="status" aria-live="polite" className="text-admin-fg-muted tabular-nums">
              Menampilkan {filteredItems.length} dari {testimonials.length} testimoni
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-11 items-center rounded-xl px-3 font-semibold text-admin-copper-hover hover:bg-admin-subtle"
              >
                Reset Filter
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Empty States */}
      {testimonials.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-border-strong bg-admin-surface px-6 py-16 text-center">
          <MessageSquareQuote className="size-10 text-admin-fg-muted" strokeWidth={1.5} />
          <h2 className="mt-4 font-display text-lg font-semibold text-admin-fg">
            Belum ada testimoni
          </h2>
          <p className="mt-1 max-w-sm text-sm text-admin-fg-muted">
            Tambahkan ulasan pelanggan pertama dari Shopee, WhatsApp, atau Google.
          </p>
          <Button
            type="button"
            onClick={openCreateDrawer}
            className="mt-5 min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Testimoni</span>
          </Button>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-border-strong bg-admin-surface px-6 py-14 text-center">
          <p className="text-sm font-semibold text-admin-fg">
            Tidak ada testimoni yang cocok dengan filter aktif
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="mt-4 min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-sm text-admin-fg"
          >
            Reset Filter
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop Table (md+) */}
          <div className="hidden overflow-hidden rounded-2xl border border-admin-border bg-admin-surface md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-admin-border bg-admin-subtle text-xs text-admin-fg-muted">
                  <tr>
                    <th scope="col" className="w-12 px-2 py-2 text-center">
                      <label className="inline-flex size-11 cursor-pointer items-center justify-center">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAll}
                          aria-label="Pilih semua testimoni yang tampil"
                          className="size-4 accent-[#DF944D]"
                        />
                      </label>
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Pelanggan &amp; Sumber
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Rating
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Ulasan
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-admin-border">
                  {filteredItems.map((item) => {
                    const checked = selectedSet.has(item.id);
                    const rowBusy = busyRowId === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={cn(
                          "transition-colors hover:bg-admin-subtle/40",
                          checked && "bg-admin-subtle/60",
                        )}
                      >
                        <td className="px-2 py-2 text-center">
                          <label className="inline-flex size-11 cursor-pointer items-center justify-center">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectRow(item.id)}
                              aria-label={`Pilih testimoni ${item.authorName}`}
                              className="size-4 accent-[#DF944D]"
                            />
                          </label>
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-admin-fg">
                            {item.authorName}
                          </p>
                          <span className="mt-0.5 inline-block rounded-md bg-admin-subtle px-2 py-0.5 text-[11px] text-admin-cream">
                            {item.source}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums text-admin-warning">
                            <Star className="size-3.5 fill-current" aria-hidden="true" />
                            <span>{item.rating}/5</span>
                          </div>
                        </td>
                        <td className="max-w-md px-3 py-3">
                          <p className="line-clamp-2 text-xs leading-relaxed text-admin-fg-muted">
                            {item.content}
                          </p>
                          {item.product ? (
                            <p className="mt-1 text-[11px] text-admin-cream">
                              Produk: {item.product.name}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={() => void handleQuickToggle(item)}
                            className={cn(
                              "inline-flex min-h-11 items-center rounded-xl border px-3 text-xs font-semibold",
                              item.isPublished
                                ? "border-admin-success-border bg-admin-success-tint text-admin-success"
                                : "border-admin-border-strong bg-admin-canvas text-admin-fg-muted",
                            )}
                          >
                            {item.isPublished ? "Dipublikasikan" : "Disembunyikan"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(item)}
                              aria-label={`Edit testimoni ${item.authorName}`}
                              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Hapus testimoni ${item.authorName}`}
                              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-danger hover:bg-admin-danger-tint"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List (< 768px) */}
          <div className="space-y-3 md:hidden">
            {filteredItems.map((item) => {
              const checked = selectedSet.has(item.id);
              const rowBusy = busyRowId === item.id;
              return (
                <article
                  key={item.id}
                  className={cn(
                    "space-y-3 rounded-2xl border bg-admin-surface p-4",
                    checked ? "border-admin-copper" : "border-admin-border",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectRow(item.id)}
                        aria-label={`Pilih testimoni ${item.authorName}`}
                        className="size-4 accent-[#DF944D]"
                      />
                    </label>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-admin-fg">
                          {item.authorName}
                        </p>
                        <span className="rounded-md bg-admin-subtle px-2 py-0.5 text-[11px] text-admin-cream">
                          {item.source}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums text-admin-warning">
                          <Star className="size-3.5 fill-current" aria-hidden="true" />
                          {item.rating}/5
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-semibold",
                            item.isPublished
                              ? "bg-admin-success-tint text-admin-success"
                              : "bg-admin-canvas text-admin-fg-muted",
                          )}
                        >
                          {item.isPublished ? "Tayang" : "Sembunyi"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="line-clamp-3 text-xs leading-relaxed text-admin-fg-muted">
                    &ldquo;{item.content}&rdquo;
                  </p>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => void handleQuickToggle(item)}
                      className="min-h-11 rounded-xl border border-admin-border-strong bg-admin-canvas px-2 text-xs font-medium text-admin-fg"
                    >
                      {item.isPublished ? "Sembunyi" : "Tayang"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditDrawer(item)}
                      className="min-h-11 rounded-xl bg-admin-subtle px-2 text-xs font-semibold text-admin-fg"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="min-h-11 rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-2 text-xs font-semibold text-admin-danger"
                    >
                      Hapus
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 ? (
        <div
          role="region"
          aria-label="Aksi massal testimoni terpilih"
          className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-admin-border-strong bg-admin-subtle px-4 py-3 shadow-2xl"
        >
          <p role="status" aria-live="polite" className="text-sm font-semibold text-admin-fg tabular-nums">
            {selectedIds.length} testimoni dipilih
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkLevel1Action("publish")}
              className="min-h-11 rounded-xl border border-admin-border-subtle bg-admin-canvas px-3 text-xs font-semibold text-admin-fg"
            >
              Publikasikan
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkLevel1Action("hide")}
              className="min-h-11 rounded-xl border border-admin-border-subtle bg-admin-canvas px-3 text-xs font-semibold text-admin-fg"
            >
              Sembunyikan
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkDeleteOpen(true)}
              className="min-h-11 rounded-xl bg-admin-danger-solid px-3 text-xs font-semibold text-admin-fg hover:bg-admin-danger-solid-hover"
            >
              Hapus Terpilih
            </Button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              aria-label="Batalkan pilihan testimoni"
              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-canvas"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Slide-Over Drawer + Live Preview */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="admin-console-dark flex flex-col gap-0 border-l border-admin-border-strong bg-admin-surface p-0 text-admin-fg data-[side=right]:w-full! data-[side=right]:sm:max-w-3xl!"
        >
          <SheetHeader className="relative shrink-0 border-b border-admin-border px-5 py-4 pr-16 text-left">
            <SheetTitle className="font-display text-xl font-semibold text-admin-fg">
              {editingItem ? "Edit Testimoni" : "Tambah Testimoni Baru"}
            </SheetTitle>
            <SheetDescription className="text-xs text-admin-fg-muted">
              Kelola ulasan pelanggan pilihan untuk etalase Kopi Rakyat.
            </SheetDescription>
            <SheetClose asChild>
              <button
                type="button"
                aria-label="Tutup panel"
                className="absolute right-3 top-3 inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
              >
                <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </SheetClose>
          </SheetHeader>

          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
            noValidate
          >
            <div className="grid min-h-0 flex-1 md:grid-cols-12">
              <div className="space-y-4 overflow-y-auto p-5 md:col-span-7">
                {formError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-3.5 py-2.5 text-xs text-admin-danger"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor="rev-author">Nama Pelanggan *</Label>
                  <Input
                    id="rev-author"
                    value={form.authorName}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, authorName: e.target.value }))
                    }
                    placeholder="Raka P. — Surabaya"
                    className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                  />
                  {fieldErrors.authorName ? (
                    <p className="text-xs text-admin-danger">
                      {fieldErrors.authorName[0]}
                    </p>
                  ) : null}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="space-y-1.5 sm:col-span-5">
                    <Label>Sumber *</Label>
                    <Select
                      value={form.source}
                      onValueChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          source: v as TestimonialSource,
                        }))
                      }
                    >
                      <SelectTrigger className="min-h-11 w-full min-w-0 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg [&>span]:truncate">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                        {SOURCE_OPTIONS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5 sm:col-span-7">
                    <Label>Produk Terkait (Opsional)</Label>
                    <Select
                      value={form.productId || "NONE"}
                      onValueChange={(v) =>
                        setForm((prev) => ({
                          ...prev,
                          productId: v === "NONE" ? "" : v,
                        }))
                      }
                    >
                      <SelectTrigger className="min-h-11 w-full min-w-0 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg [&>span]:truncate">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                        <SelectItem value="NONE">
                          Tidak terkait produk tertentu
                        </SelectItem>
                        {productOptions.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Accessible Rating Radiogroup */}
                <div className="space-y-1.5">
                  <Label id="rev-rating-label">Rating *</Label>
                  <div
                    role="radiogroup"
                    aria-labelledby="rev-rating-label"
                    onKeyDown={handleRatingKeyDown}
                    className="flex items-center gap-1"
                  >
                    {[1, 2, 3, 4, 5].map((value) => {
                      const active = value <= form.rating;
                      const selected = value === form.rating;
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${value} bintang`}
                          tabIndex={selected ? 0 : -1}
                          onClick={() => setForm((prev) => ({ ...prev, rating: value }))}
                          className="flex size-11 items-center justify-center rounded-xl border border-admin-border bg-admin-canvas text-admin-warning transition-colors hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                        >
                          <Star
                            className={cn(
                              "size-5",
                              active ? "fill-current" : "text-admin-fg-muted/40",
                            )}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                    <span className="ml-2 font-mono text-xs tabular-nums text-admin-cream">
                      {form.rating} / 5
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="rev-content">Isi Ulasan *</Label>
                    <span
                      aria-live={form.content.length >= 560 ? "polite" : "off"}
                      className={cn(
                        "font-mono text-[11px] tabular-nums",
                        form.content.length > 600
                          ? "text-admin-danger"
                          : "text-admin-fg-muted",
                      )}
                    >
                      {form.content.length} / 600 karakter
                    </span>
                  </div>
                  <Textarea
                    id="rev-content"
                    rows={5}
                    maxLength={600}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                    placeholder="Tulis kutipan ulasan pelanggan..."
                    className="rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                  />
                  {fieldErrors.content ? (
                    <p className="text-xs text-admin-danger">
                      {fieldErrors.content[0]}
                    </p>
                  ) : null}
                </div>

                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-admin-border-strong bg-admin-canvas px-3.5 text-sm">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isPublished: e.target.checked,
                      }))
                    }
                    className="size-4 accent-[#DF944D]"
                  />
                  <span>Publikasikan di etalase</span>
                </label>

                <div className="border-t border-admin-border pt-4 md:hidden">
                  <button
                    type="button"
                    onClick={() => setMobilePreviewOpen((prev) => !prev)}
                    className="flex min-h-11 w-full items-center justify-between rounded-xl border border-admin-border-strong bg-admin-canvas px-4 text-xs font-semibold text-admin-fg"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Eye className="size-4" aria-hidden="true" />
                      Lihat Pratinjau Kartu
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-4 transition-transform",
                        mobilePreviewOpen && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {mobilePreviewOpen ? <div className="mt-4">{LivePreviewCard}</div> : null}
                </div>
              </div>

              <aside className="hidden overflow-y-auto border-l border-admin-border bg-admin-canvas p-5 md:col-span-5 md:block">
                {LivePreviewCard}
              </aside>
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-admin-border bg-admin-surface px-5 py-3.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setDrawerOpen(false)}
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-sm text-admin-fg"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className="min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  "Simpan Testimoni"
                )}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Level 1 Confirm: Export */}
      <AdminConfirmDialog
        open={Boolean(pendingExportFormat)}
        onOpenChange={(open) => !open && setPendingExportFormat(null)}
        title={`Ekspor Data Testimoni (${pendingExportFormat?.toUpperCase() ?? ""})?`}
        description="File akan mengunduh daftar testimoni sesuai filter dan urutan saat ini."
        confirmLabel="Unduh Ekspor"
        isPending={isExporting}
        onConfirm={handleConfirmExport}
      />

      {/* Level 1 Confirm: Single Delete */}
      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Testimoni?"
        description={
          <>
            Testimoni dari{" "}
            <strong className="text-admin-fg">{deleteTarget?.authorName}</strong>{" "}
            akan dihapus permanen.
          </>
        }
        confirmLabel="Hapus Testimoni"
        destructive
        isPending={isDeletingSingle}
        onConfirm={handleConfirmDeleteSingle}
      />

      {/* Level 1 Confirm: Bulk Toggle */}
      <AdminConfirmDialog
        open={Boolean(bulkLevel1Action)}
        onOpenChange={(open) => !open && setBulkLevel1Action(null)}
        title={
          bulkLevel1Action === "publish"
            ? `Publikasikan ${selectedIds.length} testimoni?`
            : `Sembunyikan ${selectedIds.length} testimoni?`
        }
        description={
          bulkLevel1Action === "publish"
            ? "Testimoni terpilih akan ditampilkan di etalase publik."
            : "Testimoni terpilih akan disembunyikan dari etalase publik."
        }
        confirmLabel={bulkLevel1Action === "publish" ? "Publikasikan" : "Sembunyikan"}
        isPending={isBulkRunning}
        onConfirm={handleBulkLevel1Confirm}
      />

      {/* Level 2 Confirm: Bulk Delete (HAPUS) */}
      <AdminDestructiveConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Hapus Permanen ${selectedIds.length} Testimoni?`}
        warningText="Tindakan ini permanen dan menghapus seluruh testimoni terpilih dari database."
        itemLabels={selectedItems.map((t) => `${t.authorName} (${t.rating}★)`)}
        totalCount={selectedIds.length}
        confirmLabel={`Hapus ${selectedIds.length} Testimoni`}
        isPending={isBulkRunning}
        onConfirm={handleBulkDeleteConfirm}
      />
    </div>
  );
}
