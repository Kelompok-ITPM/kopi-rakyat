"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquareQuote,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  createTestimonialAction,
  deleteTestimonialAction,
  toggleTestimonialPublishAction,
  updateTestimonialAction,
} from "@/app/actions/testimonials";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { TestimonialSource } from "@/generated/prisma/enums";
import { TESTIMONIAL_SOURCES } from "@/lib/constants";
import type {
  AdminProductSelectOption,
  AdminTestimonialItem,
} from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

interface ReviewManagerProps {
  initialTestimonials: AdminTestimonialItem[];
  productOptions: AdminProductSelectOption[];
}

interface ReviewFormState {
  id: string | null;
  authorName: string;
  source: TestimonialSource;
  rating: number;
  productId: string;
  content: string;
  isPublished: boolean;
}

interface FeedbackBanner {
  type: "success" | "error";
  message: string;
}

const NO_PRODUCT_SENTINEL = "__none__";
const MAX_CONTENT_LENGTH = 600;

function createEmptyReviewState(): ReviewFormState {
  return {
    id: null,
    authorName: "",
    source: TestimonialSource.Shopee,
    rating: 5,
    productId: NO_PRODUCT_SENTINEL,
    content: "",
    isPublished: true,
  };
}

function createEditReviewState(item: AdminTestimonialItem): ReviewFormState {
  return {
    id: item.id,
    authorName: item.authorName,
    source: item.source,
    rating: item.rating,
    productId: item.productId ?? NO_PRODUCT_SENTINEL,
    content: item.content,
    isPublished: item.isPublished,
  };
}

export function ReviewManager({
  initialTestimonials,
  productOptions,
}: ReviewManagerProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();

  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ReviewFormState>(() =>
    createEmptyReviewState(),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [pendingToggleId, setPendingToggleId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] =
    useState<AdminTestimonialItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");
  const [ratingFilter, setRatingFilter] = useState<string>("ALL");
  const [publishFilter, setPublishFilter] = useState<string>("ALL");

  const formIdPrefix = useId();
  const ratingRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const publishedCount = initialTestimonials.filter(
    (item) => item.isPublished,
  ).length;
  const draftCount = initialTestimonials.length - publishedCount;

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    sourceFilter !== "ALL" ||
    ratingFilter !== "ALL" ||
    publishFilter !== "ALL";

  const filteredTestimonials = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return initialTestimonials.filter((item) => {
      if (sourceFilter !== "ALL" && item.source !== sourceFilter) {
        return false;
      }

      if (ratingFilter === "5" && item.rating !== 5) {
        return false;
      }
      if (ratingFilter === "4" && item.rating !== 4) {
        return false;
      }
      if (ratingFilter === "1-3" && item.rating > 3) {
        return false;
      }

      if (publishFilter === "PUBLISHED" && !item.isPublished) {
        return false;
      }
      if (publishFilter === "HIDDEN" && item.isPublished) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = [
          item.authorName,
          item.content,
          item.product?.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(normalizedQuery)) {
          return false;
        }
      }

      return true;
    });
  }, [
    initialTestimonials,
    searchQuery,
    sourceFilter,
    ratingFilter,
    publishFilter,
  ]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSourceFilter("ALL");
    setRatingFilter("ALL");
    setPublishFilter("ALL");
  };

  const openCreateDialog = () => {
    setForm(createEmptyReviewState());
    setFormError(null);
    setFieldErrors({});
    setDialogOpen(true);
  };

  const openEditDialog = (item: AdminTestimonialItem) => {
    setForm(createEditReviewState(item));
    setFormError(null);
    setFieldErrors({});
    setDialogOpen(true);
  };

  const handleRatingKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    starValue: number,
  ) => {
    let nextValue: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      nextValue = starValue < 5 ? starValue + 1 : 5;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      nextValue = starValue > 1 ? starValue - 1 : 1;
    } else if (event.key === "Home") {
      nextValue = 1;
    } else if (event.key === "End") {
      nextValue = 5;
    }

    if (nextValue !== null) {
      event.preventDefault();
      setForm((prev) => ({ ...prev, rating: nextValue }));
      ratingRefs.current[nextValue - 1]?.focus();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    setFormError(null);
    setFieldErrors({});
    setIsSaving(true);

    const payload = {
      authorName: form.authorName,
      source: form.source,
      rating: form.rating,
      content: form.content,
      productId:
        form.productId === NO_PRODUCT_SENTINEL ? null : form.productId,
      isPublished: form.isPublished,
    };

    try {
      const result = form.id
        ? await updateTestimonialAction({ id: form.id, ...payload })
        : await createTestimonialAction(payload);

      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      setDialogOpen(false);
      setFeedback({
        type: "success",
        message: form.id
          ? "Testimoni berhasil diperbarui."
          : "Testimoni baru berhasil ditambahkan.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan testimoni. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (item: AdminTestimonialItem) => {
    if (pendingToggleId) {
      return;
    }

    setPendingToggleId(item.id);
    setFeedback(null);

    try {
      const nextPublished = !item.isPublished;
      const result = await toggleTestimonialPublishAction({
        id: item.id,
        isPublished: nextPublished,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setFeedback({
        type: "success",
        message: nextPublished
          ? `Testimoni dari "${item.authorName}" kini dipublikasikan di etalase.`
          : `Testimoni dari "${item.authorName}" disembunyikan dari etalase.`,
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal mengubah status publikasi testimoni.",
      });
    } finally {
      setPendingToggleId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setFeedback(null);

    try {
      const result = await deleteTestimonialAction({ id: deleteTarget.id });
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        setDeleteTarget(null);
        return;
      }

      const authorName = deleteTarget.authorName;
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: `Testimoni dari "${authorName}" berhasil dihapus.`,
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal menghapus testimoni. Silakan coba lagi.",
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const firstError = (field: string): string | undefined =>
    fieldErrors[field]?.[0];

  const contentLength = form.content.length;
  const isContentOverLimit = contentLength > MAX_CONTENT_LENGTH;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-copy-primary">
              Kelola Testimoni
            </h1>
            <span className="inline-flex items-center rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-copy-muted tabular-nums">
              {publishedCount} dipublikasikan · {draftCount} disembunyikan
            </span>
          </div>
          <p className="mt-1 text-sm text-copy-muted">
            Kurasi ulasan pelanggan terverifikasi dari Shopee, WhatsApp, dan
            Google untuk ditampilkan di beranda dan halaman testimoni.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="h-10 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Tambah Testimoni</span>
        </Button>
      </div>

      {/* Feedback Banner */}
      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-success/25 bg-success/10 text-success"
              : "border-danger/25 bg-danger/10 text-danger",
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Testimonials Table or Empty State */}
      {initialTestimonials.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
            <MessageSquareQuote
              className="size-6"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <h2 className="mt-4 text-[1rem] font-semibold text-copy-primary">
            Belum ada testimoni terkurasi.
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-copy-muted">
            Tambahkan ulasan terbaik dari pembeli Kopi Rakyat agar tampil di
            halaman publik.
          </p>
          <div className="mt-6">
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
            >
              <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah Testimoni</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Quick Search & Filter Toolbar */}
          <div className="space-y-3 rounded-2xl border border-surface-border bg-surface p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-copy-muted"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama pelanggan, isi ulasan, produk terkait..."
                  aria-label="Cari testimoni"
                  className="h-10 rounded-xl border-surface-border bg-base/50 pl-9 pr-9 text-sm"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian testimoni"
                    className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-copy-muted hover:bg-surface-muted hover:text-copy-primary"
                  >
                    <X
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </button>
                ) : null}
              </div>

              <div className="md:col-span-3">
                <Select value={sourceFilter} onValueChange={setSourceFilter}>
                  <SelectTrigger
                    aria-label="Filter sumber testimoni"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Sumber" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Sumber</SelectItem>
                    {TESTIMONIAL_SOURCES.map((source) => (
                      <SelectItem key={source} value={source}>
                        {source}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select value={ratingFilter} onValueChange={setRatingFilter}>
                  <SelectTrigger
                    aria-label="Filter rating testimoni"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Rating" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Rating</SelectItem>
                    <SelectItem value="5">5 Bintang</SelectItem>
                    <SelectItem value="4">4 Bintang</SelectItem>
                    <SelectItem value="1-3">1–3 Bintang</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select value={publishFilter} onValueChange={setPublishFilter}>
                  <SelectTrigger
                    aria-label="Filter status publikasi testimoni"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Status</SelectItem>
                    <SelectItem value="PUBLISHED">Dipublikasikan</SelectItem>
                    <SelectItem value="HIDDEN">Disembunyikan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-xs font-medium text-copy-muted tabular-nums">
                Menampilkan{" "}
                <span className="font-semibold text-copy-primary">
                  {filteredTestimonials.length}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-copy-primary">
                  {initialTestimonials.length}
                </span>{" "}
                testimoni
              </p>

              {hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-8 rounded-xl border-surface-border bg-surface px-3 text-xs font-semibold text-copy-primary hover:bg-surface-muted"
                >
                  <RotateCcw
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Reset Filter</span>
                </Button>
              ) : null}
            </div>
          </div>

          {filteredTestimonials.length === 0 ? (
            <div className="rounded-2xl border border-surface-border bg-surface px-6 py-14 text-center">
              <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
                <Search
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-4 text-[1rem] font-semibold text-copy-primary">
                Tidak ada testimoni yang cocok dengan filter
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-copy-muted">
                Coba ubah kata kunci pencarian atau atur ulang filter sumber,
                rating, dan status publikasi.
              </p>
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
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-surface-border bg-surface">
              <Table>
                <TableHeader className="bg-surface-muted/70">
                  <TableRow className="border-surface-border hover:bg-transparent">
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Pelanggan &amp; Sumber
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Rating
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Ulasan
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Status
                    </TableHead>
                    <TableHead className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTestimonials.map((item) => {
                const toggling = pendingToggleId === item.id;

                return (
                  <TableRow
                    key={item.id}
                    className="border-surface-border hover:bg-surface-muted/30"
                  >
                    <TableCell className="px-4 py-3.5">
                      <div className="space-y-1">
                        <p className="font-semibold text-copy-primary">
                          {item.authorName}
                        </p>
                        <span className="inline-flex rounded-md bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-copy-muted">
                          {item.source}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <div
                          className="flex items-center gap-0.5"
                          aria-label={`Rating ${item.rating} dari 5`}
                        >
                          {Array.from({ length: 5 }).map((_, starIndex) => (
                            <Star
                              key={starIndex}
                              className={cn(
                                "size-3.5",
                                starIndex < item.rating
                                  ? "fill-accent text-accent"
                                  : "text-surface-border",
                              )}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <span className="text-xs font-semibold text-copy-primary tabular-nums">
                          {item.rating}/5
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="max-w-md px-4 py-3.5 whitespace-normal">
                      <p className="line-clamp-2 text-sm text-copy-primary">
                        {item.content}
                      </p>
                      {item.product ? (
                        <span className="mt-1.5 inline-flex rounded-md bg-accent-dim px-2 py-0.5 text-[11px] font-semibold text-brand">
                          {item.product.name}
                        </span>
                      ) : null}
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "rounded-lg px-2.5 py-0.5 text-xs font-semibold",
                            item.isPublished
                              ? "bg-success/15 text-success"
                              : "bg-surface-muted text-copy-muted",
                          )}
                        >
                          {item.isPublished
                            ? "Dipublikasikan"
                            : "Disembunyikan"}
                        </Badge>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={Boolean(pendingToggleId) || isRefreshing}
                          onClick={() => handleQuickToggle(item)}
                          className="rounded-lg border-surface-border bg-surface text-xs text-copy-primary hover:bg-surface-muted"
                        >
                          {toggling ? (
                            <Loader2
                              className="size-3 animate-spin"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : item.isPublished ? (
                            "Sembunyikan"
                          ) : (
                            "Publikasikan"
                          )}
                        </Button>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(item)}
                          className="rounded-lg border-surface-border bg-surface text-copy-primary hover:bg-surface-muted"
                        >
                          <Pencil
                            className="size-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => setDeleteTarget(item)}
                          className="rounded-lg"
                        >
                          <Trash2
                            className="size-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Hapus</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
          )}
        </div>
      )}

      {/* Create / Edit Testimonial Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border border-surface-border bg-base p-0 sm:max-w-xl">
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader className="border-b border-surface-border bg-surface px-6 py-5">
              <DialogTitle className="text-lg font-bold text-copy-primary">
                {form.id ? "Edit Testimoni" : "Tambah Testimoni Baru"}
              </DialogTitle>
              <DialogDescription className="text-sm text-copy-muted">
                Masukkan ulasan pelanggan yang telah terverifikasi beserta
                sumber, rating bintang, dan produk terkait (opsional).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 p-6">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div className="space-y-4 rounded-2xl border border-surface-border bg-surface p-5">
                {/* Author & Source */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-author`}>
                      Nama Pelanggan
                    </Label>
                    <Input
                      id={`${formIdPrefix}-author`}
                      value={form.authorName}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          authorName: e.target.value,
                        }))
                      }
                      placeholder="Raka P. — Surabaya"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("authorName"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("authorName") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("authorName")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-source`}>
                      Sumber Ulasan
                    </Label>
                    <Select
                      value={form.source}
                      onValueChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          source: value as TestimonialSource,
                        }))
                      }
                      disabled={isSaving}
                    >
                      <SelectTrigger
                        id={`${formIdPrefix}-source`}
                        className="h-10 w-full border-surface-border bg-surface"
                      >
                        <SelectValue placeholder="Pilih sumber ulasan" />
                      </SelectTrigger>
                      <SelectContent>
                        {TESTIMONIAL_SOURCES.map((source) => (
                          <SelectItem key={source} value={source}>
                            {source}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {firstError("source") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("source")}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Interactive 1-5 Star Rating Selector */}
                <div className="space-y-1.5">
                  <Label id={`${formIdPrefix}-rating-label`}>
                    Rating Pelanggan
                  </Label>
                  <div className="flex items-center gap-3">
                    <div
                      role="radiogroup"
                      aria-labelledby={`${formIdPrefix}-rating-label`}
                      className="inline-flex items-center gap-1 rounded-xl border border-surface-border bg-base/70 px-3 py-2"
                    >
                      {[1, 2, 3, 4, 5].map((starValue) => {
                        const checked = form.rating === starValue;
                        const active = starValue <= form.rating;

                        return (
                          <button
                            key={starValue}
                            ref={(el) => {
                              ratingRefs.current[starValue - 1] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            aria-label={`${starValue} dari 5 bintang`}
                            tabIndex={checked ? 0 : -1}
                            disabled={isSaving}
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                rating: starValue,
                              }))
                            }
                            onKeyDown={(event) =>
                              handleRatingKeyDown(event, starValue)
                            }
                            className="rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                          >
                            <Star
                              className={cn(
                                "size-6 transition-colors",
                                active
                                  ? "fill-accent text-accent"
                                  : "text-surface-border",
                              )}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>

                    <span className="text-sm font-bold text-copy-primary tabular-nums">
                      {form.rating} / 5
                    </span>
                  </div>
                  {firstError("rating") ? (
                    <p className="text-xs font-medium text-danger">
                      {firstError("rating")}
                    </p>
                  ) : null}
                </div>

                {/* Optional Linked Product */}
                <div className="space-y-1.5">
                  <Label htmlFor={`${formIdPrefix}-product`}>
                    Produk Terkait (Opsional)
                  </Label>
                  <Select
                    value={form.productId}
                    onValueChange={(value) =>
                      setForm((prev) => ({ ...prev, productId: value }))
                    }
                    disabled={isSaving}
                  >
                    <SelectTrigger
                      id={`${formIdPrefix}-product`}
                      className="h-10 w-full border-surface-border bg-surface"
                    >
                      <SelectValue placeholder="Tidak terkait produk tertentu" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NO_PRODUCT_SENTINEL}>
                        Tidak terkait produk tertentu
                      </SelectItem>
                      {productOptions.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                          {option.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {firstError("productId") ? (
                    <p className="text-xs font-medium text-danger">
                      {firstError("productId")}
                    </p>
                  ) : null}
                </div>

                {/* Review Content with Character Counter */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`${formIdPrefix}-content`}>
                      Isi Testimoni
                    </Label>
                    <span
                      className={cn(
                        "text-xs tabular-nums",
                        isContentOverLimit
                          ? "font-semibold text-danger"
                          : "text-copy-muted",
                      )}
                    >
                      {contentLength} / {MAX_CONTENT_LENGTH} karakter
                    </span>
                  </div>
                  <Textarea
                    id={`${formIdPrefix}-content`}
                    rows={4}
                    value={form.content}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, content: e.target.value }))
                    }
                    placeholder="Tulis kutipan ulasan pelanggan (minimal 10 karakter)..."
                    disabled={isSaving}
                    aria-invalid={Boolean(
                      firstError("content") || isContentOverLimit,
                    )}
                    className="border-surface-border bg-surface"
                  />
                  {firstError("content") ? (
                    <p className="text-xs font-medium text-danger">
                      {firstError("content")}
                    </p>
                  ) : null}
                </div>

                {/* Publish Toggle */}
                <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-surface-muted/50 px-3.5 py-2 text-sm text-copy-primary">
                  <input
                    type="checkbox"
                    checked={form.isPublished}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        isPublished: e.target.checked,
                      }))
                    }
                    disabled={isSaving}
                    className="size-4 accent-brand"
                  />
                  <span className="font-medium">
                    Publikasikan langsung di halaman etalase
                  </span>
                </label>
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 rounded-b-3xl border-t border-surface-border bg-surface px-6 py-4">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setDialogOpen(false)}
                className="h-10 rounded-xl border-surface-border bg-surface px-4 text-copy-primary hover:bg-surface-muted"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
              >
                {isSaving ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Menyimpan...</span>
                  </>
                ) : form.id ? (
                  "Simpan Perubahan"
                ) : (
                  "Simpan Testimoni"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setDeleteTarget(null);
          }
        }}
      >
        <AlertDialogContent className="rounded-3xl border border-surface-border bg-surface sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-[1rem] font-bold text-copy-primary">
              Hapus Testimoni?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-copy-muted">
              Hapus testimoni dari &ldquo;{deleteTarget?.authorName}&rdquo;?
              Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="bg-surface-muted/50">
            <AlertDialogCancel
              disabled={isDeleting}
              className="rounded-xl border-surface-border bg-surface text-copy-primary hover:bg-surface-muted"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmDelete();
              }}
              className="rounded-xl bg-danger text-brand-foreground hover:bg-danger/90"
            >
              {isDeleting ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Menghapus...</span>
                </>
              ) : (
                "Ya, Hapus Testimoni"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
