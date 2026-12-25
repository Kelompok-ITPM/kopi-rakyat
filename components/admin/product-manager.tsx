"use client";

import {
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  createProductAction,
  deleteProductAction,
  toggleProductStatusAction,
  updateProductAction,
} from "@/app/actions/products";
import { uploadImageAction } from "@/app/actions/uploads";
import { isNextOptimizedImageUrl } from "@/components/storefront/product-card";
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
import { CoffeeSize, ProductCategory } from "@/generated/prisma/enums";
import {
  COFFEE_CATEGORIES,
  GRIND_OPTIONS,
  MAX_IMAGE_FILE_SIZE_BYTES,
  type GrindOption,
} from "@/lib/constants";
import {
  COFFEE_SIZE_ORDER,
  formatCoffeeSizeLabel,
  formatRupiah,
  slugifyProductName,
} from "@/lib/format";
import type { AdminProductItem } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

interface ProductManagerProps {
  initialProducts: AdminProductItem[];
}

interface SizeDraft {
  size: CoffeeSize;
  price: string;
  isAvailable: boolean;
}

interface ImageDraft {
  localId: string;
  url: string;
  publicId: string | null;
  altText: string;
  isPrimary: boolean;
}

interface ProductFormState {
  id: string | null;
  name: string;
  slug: string;
  slugManuallyEdited: boolean;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  description: string;
  isFeatured: boolean;
  isActive: boolean;
  sizes: SizeDraft[];
  grindOptions: GrindOption[];
  shopeeUrl: string;
  tokopediaUrl: string;
  images: ImageDraft[];
}

interface FeedbackBanner {
  type: "success" | "error";
  message: string;
}

const DEFAULT_SIZE_PRICES: Record<CoffeeSize, string> = {
  [CoffeeSize.G100]: "25000",
  [CoffeeSize.G500]: "95000",
  [CoffeeSize.G1000]: "175000",
};

function createEmptyFormState(): ProductFormState {
  return {
    id: null,
    name: "",
    slug: "",
    slugManuallyEdited: false,
    category: ProductCategory.Robusta,
    origin: "Dampit, Kabupaten Malang",
    roastLevel: "Medium Dark Roast",
    notes: "",
    description: "",
    isFeatured: false,
    isActive: true,
    sizes: COFFEE_SIZE_ORDER.map((size) => ({
      size,
      price: DEFAULT_SIZE_PRICES[size],
      isAvailable: true,
    })),
    grindOptions: [...GRIND_OPTIONS],
    shopeeUrl: "",
    tokopediaUrl: "",
    images: [],
  };
}

function createEditFormState(product: AdminProductItem): ProductFormState {
  const existingSizes = new Map(product.sizes.map((item) => [item.size, item]));

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    slugManuallyEdited: true,
    category: product.category,
    origin: product.origin,
    roastLevel: product.roastLevel,
    notes: product.notes,
    description: product.description,
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    sizes: COFFEE_SIZE_ORDER.map((size) => {
      const found = existingSizes.get(size);
      return {
        size,
        price: found ? String(found.price) : DEFAULT_SIZE_PRICES[size],
        isAvailable: found ? found.isAvailable : false,
      };
    }),
    grindOptions:
      product.grindOptions.length > 0
        ? [...product.grindOptions]
        : [GRIND_OPTIONS[0]],
    shopeeUrl: product.shopeeUrl,
    tokopediaUrl: product.tokopediaUrl ?? "",
    images: product.images.map((image, idx) => ({
      localId: image.id || `img-${idx}`,
      url: image.url,
      publicId: image.publicId,
      altText: image.altText,
      isPrimary: image.isPrimary,
    })),
  };
}

export function ProductManager({ initialProducts }: ProductManagerProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();

  const [feedback, setFeedback] = useState<FeedbackBanner | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<ProductFormState>(() =>
    createEmptyFormState(),
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);

  const [externalImageUrl, setExternalImageUrl] = useState("");
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pendingToggleKey, setPendingToggleKey] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminProductItem | null>(
    null,
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [featuredFilter, setFeaturedFilter] = useState<string>("ALL");

  const formIdPrefix = useId();
  const activeCount = initialProducts.filter((p) => p.isActive).length;

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    categoryFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    featuredFilter !== "ALL";

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return initialProducts.filter((product) => {
      if (categoryFilter !== "ALL" && product.category !== categoryFilter) {
        return false;
      }

      if (statusFilter === "ACTIVE" && !product.isActive) {
        return false;
      }
      if (statusFilter === "INACTIVE" && product.isActive) {
        return false;
      }

      if (featuredFilter === "FEATURED" && !product.isFeatured) {
        return false;
      }
      if (featuredFilter === "STANDARD" && product.isFeatured) {
        return false;
      }

      if (normalizedQuery) {
        const haystack = [
          product.name,
          product.slug,
          product.origin,
          product.roastLevel,
          product.notes,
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
    initialProducts,
    searchQuery,
    categoryFilter,
    statusFilter,
    featuredFilter,
  ]);

  const handleResetFilters = () => {
    setSearchQuery("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
    setFeaturedFilter("ALL");
  };

  const openCreateDialog = () => {
    setForm(createEmptyFormState());
    setFormError(null);
    setFieldErrors({});
    setMediaError(null);
    setExternalImageUrl("");
    setDialogOpen(true);
  };

  const openEditDialog = (product: AdminProductItem) => {
    setForm(createEditFormState(product));
    setFormError(null);
    setFieldErrors({});
    setMediaError(null);
    setExternalImageUrl("");
    setDialogOpen(true);
  };

  const handleNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      name: value,
      slug: prev.slugManuallyEdited ? prev.slug : slugifyProductName(value),
    }));
  };

  const handleSizePriceChange = (size: CoffeeSize, rawValue: string) => {
    const digitsOnly = rawValue.replace(/[^\d]/g, "");
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((item) =>
        item.size === size ? { ...item, price: digitsOnly } : item,
      ),
    }));
  };

  const handleSizeAvailabilityToggle = (size: CoffeeSize) => {
    setForm((prev) => ({
      ...prev,
      sizes: prev.sizes.map((item) =>
        item.size === size ? { ...item, isAvailable: !item.isAvailable } : item,
      ),
    }));
  };

  const handleGrindToggle = (option: GrindOption) => {
    setForm((prev) => {
      const exists = prev.grindOptions.includes(option);
      const next = exists
        ? prev.grindOptions.filter((item) => item !== option)
        : [...prev.grindOptions, option];
      return { ...prev, grindOptions: next };
    });
  };

  const appendImageDraft = (url: string, publicId: string | null) => {
    setForm((prev) => {
      const defaultAlt = prev.name.trim()
        ? `Kemasan kopi ${prev.name.trim()} Kopi Rakyat`
        : "Foto produk Kopi Rakyat";
      const nextImage: ImageDraft = {
        localId: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url,
        publicId,
        altText: defaultAlt,
        isPrimary: prev.images.length === 0,
      };
      return {
        ...prev,
        images: [...prev.images, nextImage],
      };
    });
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setMediaError(null);

    if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
      setMediaError("Ukuran file gambar maksimal 5 MB.");
      event.target.value = "";
      return;
    }

    setIsUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const result = await uploadImageAction(formData);
      if (!result.ok) {
        setMediaError(result.error);
        return;
      }

      appendImageDraft(result.data.url, result.data.publicId);
    } catch {
      setMediaError("Gagal mengunggah gambar. Silakan coba lagi.");
    } finally {
      setIsUploadingMedia(false);
      event.target.value = "";
    }
  };

  const handleAddExternalUrl = async () => {
    const trimmed = externalImageUrl.trim();
    if (!trimmed) {
      setMediaError("Masukkan URL gambar HTTPS terlebih dahulu.");
      return;
    }

    setMediaError(null);
    setIsUploadingMedia(true);
    try {
      const formData = new FormData();
      formData.append("externalUrl", trimmed);

      const result = await uploadImageAction(formData);
      if (!result.ok) {
        setMediaError(result.error);
        return;
      }

      appendImageDraft(result.data.url, result.data.publicId);
      setExternalImageUrl("");
    } catch {
      setMediaError("Gagal memvalidasi URL gambar. Silakan coba lagi.");
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleSetPrimaryImage = (localId: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img) => ({
        ...img,
        isPrimary: img.localId === localId,
      })),
    }));
  };

  const handleUpdateImageAlt = (localId: string, altText: string) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img) =>
        img.localId === localId ? { ...img, altText } : img,
      ),
    }));
  };

  const handleRemoveImage = (localId: string) => {
    setForm((prev) => {
      const remaining = prev.images.filter((img) => img.localId !== localId);
      if (remaining.length > 0 && !remaining.some((img) => img.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true };
      }
      return { ...prev, images: remaining };
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving || isUploadingMedia) {
      return;
    }

    setFormError(null);
    setFieldErrors({});
    setIsSaving(true);

    const payload = {
      name: form.name,
      slug: form.slug,
      category: form.category,
      origin: form.origin,
      roastLevel: form.roastLevel,
      notes: form.notes,
      description: form.description,
      grindOptions: form.grindOptions,
      shopeeUrl: form.shopeeUrl,
      tokopediaUrl: form.tokopediaUrl.trim() || null,
      sizes: form.sizes.map((size) => ({
        size: size.size,
        price: Number(size.price || 0),
        isAvailable: size.isAvailable,
      })),
      images: form.images.map((img, index) => ({
        url: img.url,
        publicId: img.publicId,
        altText:
          img.altText.trim() ||
          `Kemasan kopi ${form.name.trim() || "Kopi Rakyat"}`,
        sortOrder: index,
        isPrimary: img.isPrimary,
      })),
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    };

    try {
      const result = form.id
        ? await updateProductAction({ id: form.id, ...payload })
        : await createProductAction(payload);

      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      setDialogOpen(false);
      setFeedback({
        type: "success",
        message: form.id
          ? "Perubahan produk berhasil disimpan dan langsung diperbarui di etalase."
          : "Produk berhasil disimpan dan langsung tampil di etalase.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan produk. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickToggle = async (
    product: AdminProductItem,
    field: "isActive" | "isFeatured",
  ) => {
    const key = `${product.id}:${field}`;
    if (pendingToggleKey) {
      return;
    }

    setPendingToggleKey(key);
    setFeedback(null);

    try {
      const nextValue =
        field === "isActive" ? !product.isActive : !product.isFeatured;
      const result = await toggleProductStatusAction({
        id: product.id,
        field,
        value: nextValue,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      const statusLabel =
        field === "isActive"
          ? nextValue
            ? `Produk "${product.name}" diaktifkan dan tampil di katalog.`
            : `Produk "${product.name}" dinonaktifkan dari etalase publik.`
          : nextValue
            ? `Produk "${product.name}" ditandai sebagai Unggulan.`
            : `Produk "${product.name}" dilepas dari daftar Unggulan.`;

      setFeedback({ type: "success", message: statusLabel });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal mengubah status produk. Silakan coba lagi.",
      });
    } finally {
      setPendingToggleKey(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || isDeleting) {
      return;
    }

    setIsDeleting(true);
    setFeedback(null);

    try {
      const result = await deleteProductAction({ id: deleteTarget.id });
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        setDeleteTarget(null);
        return;
      }

      const removedName = deleteTarget.name;
      setDeleteTarget(null);
      setFeedback({
        type: "success",
        message: `Produk "${removedName}" berhasil dihapus.`,
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal menghapus produk. Silakan coba lagi.",
      });
      setDeleteTarget(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const firstError = (field: string): string | undefined =>
    fieldErrors[field]?.[0];

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-copy-primary">
              Kelola Produk
            </h1>
            <span className="inline-flex items-center rounded-lg bg-surface-muted px-2.5 py-1 text-xs font-semibold text-copy-muted tabular-nums">
              {initialProducts.length} produk · {activeCount} aktif
            </span>
          </div>
          <p className="mt-1 text-sm text-copy-muted">
            Kelola katalog kopi, harga kemasan 100gr–1000gr, pilihan gilingan,
            tautan marketplace, dan foto produk.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="h-10 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
        >
          <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Tambah Produk</span>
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

      {/* Product Table or Empty State */}
      {initialProducts.length === 0 ? (
        <div className="rounded-2xl border border-surface-border bg-surface px-6 py-16 text-center">
          <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
            <Coffee className="size-6" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[1rem] font-semibold text-copy-primary">
            Belum ada produk. Tambahkan produk kopi pertama Anda.
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-copy-muted">
            Produk yang Anda simpan akan langsung terhubung ke katalog publik
            Kopi Rakyat.
          </p>
          <div className="mt-6">
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-hover"
            >
              <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Tambah Produk</span>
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
                  placeholder="Cari nama, slug, origin, roast, catatan rasa..."
                  aria-label="Cari produk"
                  className="h-10 rounded-xl border-surface-border bg-base/50 pl-9 pr-9 text-sm"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian produk"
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
                <Select
                  value={categoryFilter}
                  onValueChange={setCategoryFilter}
                >
                  <SelectTrigger
                    aria-label="Filter kategori produk"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Kategori" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Kategori</SelectItem>
                    {COFFEE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger
                    aria-label="Filter status produk"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Status</SelectItem>
                    <SelectItem value="ACTIVE">Aktif</SelectItem>
                    <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="md:col-span-2">
                <Select
                  value={featuredFilter}
                  onValueChange={setFeaturedFilter}
                >
                  <SelectTrigger
                    aria-label="Filter produk unggulan"
                    className="h-10 w-full rounded-xl border-surface-border bg-base/50 text-sm"
                  >
                    <SelectValue placeholder="Semua Unggulan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Unggulan</SelectItem>
                    <SelectItem value="FEATURED">Unggulan</SelectItem>
                    <SelectItem value="STANDARD">Biasa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <p className="text-xs font-medium text-copy-muted tabular-nums">
                Menampilkan{" "}
                <span className="font-semibold text-copy-primary">
                  {filteredProducts.length}
                </span>{" "}
                dari{" "}
                <span className="font-semibold text-copy-primary">
                  {initialProducts.length}
                </span>{" "}
                produk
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

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-surface-border bg-surface px-6 py-14 text-center">
              <div className="mx-auto inline-flex size-12 items-center justify-center rounded-full bg-surface-muted text-brand">
                <Search
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
              <h2 className="mt-4 text-[1rem] font-semibold text-copy-primary">
                Tidak ada produk yang cocok dengan filter
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-copy-muted">
                Ubah kata kunci pencarian atau atur ulang filter kategori,
                status, dan unggulan untuk melihat produk lainnya.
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
                      Produk
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Harga Ukuran
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Status
                    </TableHead>
                    <TableHead className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Unggulan
                    </TableHead>
                    <TableHead className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-copy-muted">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => {
                const primaryImage = product.images[0] ?? null;
                const availableSizes = product.sizes.filter(
                  (size) => size.isAvailable,
                );
                const togglingActive =
                  pendingToggleKey === `${product.id}:isActive`;
                const togglingFeatured =
                  pendingToggleKey === `${product.id}:isFeatured`;

                return (
                  <TableRow
                    key={product.id}
                    className="border-surface-border hover:bg-surface-muted/30"
                  >
                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-surface-border bg-surface-muted">
                          {primaryImage ? (
                            <Image
                              src={primaryImage.url}
                              alt={primaryImage.altText || product.name}
                              fill
                              sizes="48px"
                              unoptimized={
                                !isNextOptimizedImageUrl(primaryImage.url)
                              }
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-copy-muted/70">
                              <Coffee
                                className="size-5"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="max-w-xs truncate font-semibold text-copy-primary">
                            {product.name}
                          </p>
                          <p className="max-w-xs truncate text-xs text-copy-muted">
                            {product.category} · {product.roastLevel}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 whitespace-normal">
                      {availableSizes.length > 0 ? (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-copy-primary tabular-nums">
                          {availableSizes.map((size) => (
                            <span
                              key={size.id}
                              className="inline-flex items-center gap-1 rounded-md bg-surface-muted/70 px-2 py-0.5"
                            >
                              <span className="font-medium text-copy-muted">
                                {size.label}:
                              </span>
                              <span className="font-semibold">
                                {formatRupiah(size.price)}
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-copy-muted">
                          Belum ada ukuran aktif
                        </span>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="secondary"
                          className={cn(
                            "rounded-lg px-2.5 py-0.5 text-xs font-semibold",
                            product.isActive
                              ? "bg-success/15 text-success"
                              : "bg-surface-muted text-copy-muted",
                          )}
                        >
                          {product.isActive ? "Aktif" : "Nonaktif"}
                        </Badge>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          disabled={Boolean(pendingToggleKey) || isRefreshing}
                          onClick={() => handleQuickToggle(product, "isActive")}
                          className="rounded-lg border-surface-border bg-surface text-xs text-copy-primary hover:bg-surface-muted"
                        >
                          {togglingActive ? (
                            <Loader2
                              className="size-3 animate-spin"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : product.isActive ? (
                            "Nonaktifkan"
                          ) : (
                            "Aktifkan"
                          )}
                        </Button>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={Boolean(pendingToggleKey) || isRefreshing}
                        onClick={() => handleQuickToggle(product, "isFeatured")}
                        aria-pressed={product.isFeatured}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:opacity-60",
                          product.isFeatured
                            ? "border-accent/30 bg-accent-dim text-brand"
                            : "border-surface-border bg-surface text-copy-muted hover:bg-surface-muted",
                        )}
                      >
                        {togglingFeatured ? (
                          <Loader2
                            className="size-3.5 animate-spin"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        ) : (
                          <Star
                            className={cn(
                              "size-3.5",
                              product.isFeatured
                                ? "fill-accent text-accent"
                                : "text-copy-muted",
                            )}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        )}
                        <span>{product.isFeatured ? "Unggulan" : "Biasa"}</span>
                      </button>
                    </TableCell>

                    <TableCell className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditDialog(product)}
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
                          onClick={() => setDeleteTarget(product)}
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

      {/* Create / Edit Structured 5-Section Product Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border border-surface-border bg-base p-0 sm:max-w-3xl">
          <form onSubmit={handleSubmit} noValidate>
            <DialogHeader className="border-b border-surface-border bg-surface px-6 py-5">
              <DialogTitle className="text-lg font-bold text-copy-primary">
                {form.id ? "Edit Produk Kopi" : "Tambah Produk Kopi Baru"}
              </DialogTitle>
              <DialogDescription className="text-sm text-copy-muted">
                Lengkapi informasi produk, harga kemasan 100gr–1000gr, pilihan
                gilingan, tautan marketplace, dan foto produk.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 p-6">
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

              {/* Section 1: Info Dasar & Profil Rasa */}
              <section className="space-y-4 rounded-2xl border border-surface-border bg-surface p-5">
                <div>
                  <h3 className="text-sm font-bold text-copy-primary">
                    1. Info Dasar &amp; Profil Rasa
                  </h3>
                  <p className="text-xs text-copy-muted">
                    Identitas produk, asal biji, profil sangrai, dan catatan
                    rasa yang tampil di etalase publik.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-name`}>Nama Produk</Label>
                    <Input
                      id={`${formIdPrefix}-name`}
                      value={form.name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder="Contoh: Robusta Premium Dampit"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("name"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("name") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("name")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-slug`}>Slug URL</Label>
                    <Input
                      id={`${formIdPrefix}-slug`}
                      value={form.slug}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          slug: e.target.value,
                          slugManuallyEdited: true,
                        }))
                      }
                      placeholder="robusta-premium-dampit"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("slug"))}
                      className="h-10 border-surface-border bg-surface font-mono text-xs"
                    />
                    <p className="text-[11px] text-copy-muted">
                      Tautan: /id/produk/
                      {slugifyProductName(form.slug || form.name) ||
                        "slug-produk"}
                    </p>
                    {firstError("slug") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("slug")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-category`}>Kategori</Label>
                    <Select
                      value={form.category}
                      onValueChange={(value) =>
                        setForm((prev) => ({
                          ...prev,
                          category: value as ProductCategory,
                        }))
                      }
                      disabled={isSaving}
                    >
                      <SelectTrigger
                        id={`${formIdPrefix}-category`}
                        className="h-10 w-full border-surface-border bg-surface"
                      >
                        <SelectValue placeholder="Pilih kategori kopi" />
                      </SelectTrigger>
                      <SelectContent>
                        {COFFEE_CATEGORIES.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {firstError("category") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("category")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-roast`}>
                      Level Sangrai (Roast Level)
                    </Label>
                    <Input
                      id={`${formIdPrefix}-roast`}
                      value={form.roastLevel}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          roastLevel: e.target.value,
                        }))
                      }
                      placeholder="Contoh: Medium Dark Roast"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("roastLevel"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("roastLevel") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("roastLevel")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-origin`}>Asal Biji</Label>
                    <Input
                      id={`${formIdPrefix}-origin`}
                      value={form.origin}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, origin: e.target.value }))
                      }
                      placeholder="Contoh: Dampit, Kabupaten Malang"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("origin"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("origin") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("origin")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-notes`}>
                      Catatan Rasa (Tasting Notes)
                    </Label>
                    <Input
                      id={`${formIdPrefix}-notes`}
                      value={form.notes}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, notes: e.target.value }))
                      }
                      placeholder="Contoh: Dark Chocolate, Roasted Nut, Caramel"
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("notes"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("notes") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("notes")}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor={`${formIdPrefix}-description`}>
                    Deskripsi Produk
                  </Label>
                  <Textarea
                    id={`${formIdPrefix}-description`}
                    rows={4}
                    value={form.description}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Jelaskan karakter biji, profil sangrai, dan rekomendasi metode seduh..."
                    disabled={isSaving}
                    aria-invalid={Boolean(firstError("description"))}
                    className="border-surface-border bg-surface"
                  />
                  {firstError("description") ? (
                    <p className="text-xs font-medium text-danger">
                      {firstError("description")}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-surface-muted/50 px-3.5 py-2 text-sm text-copy-primary">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isActive: e.target.checked,
                        }))
                      }
                      disabled={isSaving}
                      className="size-4 accent-brand"
                    />
                    <span className="font-medium">
                      Aktif di etalase publik
                    </span>
                  </label>

                  <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-surface-border bg-surface-muted/50 px-3.5 py-2 text-sm text-copy-primary">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isFeatured: e.target.checked,
                        }))
                      }
                      disabled={isSaving}
                      className="size-4 accent-brand"
                    />
                    <span className="font-medium">
                      Tampilkan di Unggulan (Latest Drop)
                    </span>
                  </label>
                </div>
              </section>

              {/* Section 2: Harga per Ukuran (IDR) */}
              <section className="space-y-4 rounded-2xl border border-surface-border bg-surface p-5">
                <div>
                  <h3 className="text-sm font-bold text-copy-primary">
                    2. Harga per Ukuran (IDR)
                  </h3>
                  <p className="text-xs text-copy-muted">
                    Atur harga bulat Rupiah untuk kemasan 100gr, 500gr, dan
                    1000gr. Anda dapat menonaktifkan ukuran yang belum dijual.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {form.sizes.map((sizeItem) => {
                    const label = formatCoffeeSizeLabel(sizeItem.size);
                    const numericPrice = Number(sizeItem.price || 0);

                    return (
                      <div
                        key={sizeItem.size}
                        className={cn(
                          "space-y-2.5 rounded-xl border p-3.5 transition-colors",
                          sizeItem.isAvailable
                            ? "border-surface-border bg-base/60"
                            : "border-surface-border/70 bg-surface-muted/40 opacity-80",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-copy-primary tabular-nums">
                            {label}
                          </span>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-copy-muted">
                            <input
                              type="checkbox"
                              checked={sizeItem.isAvailable}
                              onChange={() =>
                                handleSizeAvailabilityToggle(sizeItem.size)
                              }
                              disabled={isSaving}
                              className="size-3.5 accent-brand"
                            />
                            <span>Tersedia</span>
                          </label>
                        </div>

                        <div className="relative">
                          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-xs font-semibold text-copy-muted">
                            Rp
                          </span>
                          <Input
                            type="text"
                            inputMode="numeric"
                            value={sizeItem.price}
                            onChange={(e) =>
                              handleSizePriceChange(
                                sizeItem.size,
                                e.target.value,
                              )
                            }
                            aria-label={`Harga kemasan ${label}`}
                            placeholder="25000"
                            disabled={isSaving}
                            className="h-9 border-surface-border bg-surface pl-9 text-sm font-semibold tabular-nums"
                          />
                        </div>

                        <p className="text-xs text-copy-muted tabular-nums">
                          Pratinjau:{" "}
                          <span className="font-semibold text-copy-primary">
                            {numericPrice > 0
                              ? formatRupiah(numericPrice)
                              : "Rp 0"}
                          </span>
                        </p>
                      </div>
                    );
                  })}
                </div>

                {firstError("sizes") ? (
                  <p className="text-xs font-medium text-danger">
                    {firstError("sizes")}
                  </p>
                ) : null}
              </section>

              {/* Section 3: Opsi Gilingan */}
              <section className="space-y-3 rounded-2xl border border-surface-border bg-surface p-5">
                <div>
                  <h3 className="text-sm font-bold text-copy-primary">
                    3. Opsi Gilingan
                  </h3>
                  <p className="text-xs text-copy-muted">
                    Pilih minimal satu tingkat gilingan yang tersedia untuk
                    produk ini (tidak mengubah harga).
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {GRIND_OPTIONS.map((option) => {
                    const selected = form.grindOptions.includes(option);

                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={selected}
                        disabled={isSaving}
                        onClick={() => handleGrindToggle(option)}
                        className={cn(
                          "rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                          selected
                            ? "border-brand bg-brand font-semibold text-brand-foreground"
                            : "border-surface-border bg-surface text-copy-primary hover:bg-surface-muted",
                        )}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>

                {firstError("grindOptions") ? (
                  <p className="text-xs font-medium text-danger">
                    {firstError("grindOptions")}
                  </p>
                ) : null}
              </section>

              {/* Section 4: Tautan Marketplace */}
              <section className="space-y-4 rounded-2xl border border-surface-border bg-surface p-5">
                <div>
                  <h3 className="text-sm font-bold text-copy-primary">
                    4. Tautan Marketplace
                  </h3>
                  <p className="text-xs text-copy-muted">
                    Tautan pembelian eksternal yang dibuka di tab baru dari
                    halaman detail produk.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-shopee`}>
                      URL Shopee (Wajib)
                    </Label>
                    <Input
                      id={`${formIdPrefix}-shopee`}
                      type="url"
                      value={form.shopeeUrl}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          shopeeUrl: e.target.value,
                        }))
                      }
                      placeholder="https://shopee.co.id/..."
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("shopeeUrl"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("shopeeUrl") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("shopeeUrl")}
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor={`${formIdPrefix}-tokopedia`}>
                      URL Tokopedia (Opsional)
                    </Label>
                    <Input
                      id={`${formIdPrefix}-tokopedia`}
                      type="url"
                      value={form.tokopediaUrl}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          tokopediaUrl: e.target.value,
                        }))
                      }
                      placeholder="https://www.tokopedia.com/..."
                      disabled={isSaving}
                      aria-invalid={Boolean(firstError("tokopediaUrl"))}
                      className="h-10 border-surface-border bg-surface"
                    />
                    {firstError("tokopediaUrl") ? (
                      <p className="text-xs font-medium text-danger">
                        {firstError("tokopediaUrl")}
                      </p>
                    ) : null}
                  </div>
                </div>
              </section>

              {/* Section 5: Media Produk (Cloudinary / URL) */}
              <section className="space-y-4 rounded-2xl border border-surface-border bg-surface p-5">
                <div>
                  <h3 className="text-sm font-bold text-copy-primary">
                    5. Media Produk (Cloudinary / URL HTTPS Tepercaya)
                  </h3>
                  <p className="text-xs text-copy-muted">
                    Unggah file gambar (AVIF, WebP, JPG, PNG maksimal 5 MB) ke
                    Cloudinary atau tempel tautan HTTPS dari domain gambar
                    tepercaya (mis. res.cloudinary.com).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {/* Direct Cloudinary File Upload */}
                  <div className="flex flex-col justify-between gap-2 rounded-xl border border-dashed border-surface-border bg-base/60 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-copy-primary">
                      <Upload
                        className="size-4 text-brand"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Unggah File ke Cloudinary</span>
                    </div>
                    <p className="text-[11px] text-copy-muted">
                      Format AVIF, WebP, JPG, atau PNG (maks. 5 MB).
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/avif,image/webp,image/jpeg,image/png"
                      onChange={handleFileUpload}
                      disabled={isUploadingMedia || isSaving}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingMedia || isSaving}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-9 w-full rounded-xl border-surface-border bg-surface text-copy-primary hover:bg-surface-muted"
                    >
                      {isUploadingMedia ? (
                        <>
                          <Loader2
                            className="size-4 animate-spin"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Mengunggah...</span>
                        </>
                      ) : (
                        <>
                          <ImagePlus
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Pilih File Gambar</span>
                        </>
                      )}
                    </Button>
                  </div>

                  {/* External HTTPS URL Input */}
                  <div className="flex flex-col justify-between gap-2 rounded-xl border border-surface-border bg-base/60 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-semibold text-copy-primary">
                      <Link2
                        className="size-4 text-brand"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Atau Tempel URL HTTPS Tepercaya</span>
                    </div>
                    <p className="text-[11px] text-copy-muted">
                      Hanya domain HTTPS tepercaya (seperti res.cloudinary.com).
                    </p>
                    <div className="flex gap-2">
                      <Input
                        type="url"
                        value={externalImageUrl}
                        onChange={(e) => setExternalImageUrl(e.target.value)}
                        placeholder="https://res.cloudinary.com/..."
                        disabled={isUploadingMedia || isSaving}
                        className="h-9 border-surface-border bg-surface text-xs"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingMedia || isSaving}
                        onClick={handleAddExternalUrl}
                        className="h-9 shrink-0 rounded-xl border-surface-border bg-surface px-3 text-xs font-semibold text-copy-primary hover:bg-surface-muted"
                      >
                        Tambah
                      </Button>
                    </div>
                  </div>
                </div>

                {mediaError ? (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {mediaError}
                  </p>
                ) : null}

                {firstError("images") ? (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {firstError("images")}
                  </p>
                ) : null}

                {/* Instant Preview List */}
                {form.images.length > 0 ? (
                  <div className="space-y-3">
                    {form.images.map((image, index) => (
                      <div
                        key={image.localId}
                        className="flex flex-col gap-3 rounded-xl border border-surface-border bg-base/50 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl border border-surface-border bg-surface-muted">
                          <Image
                            src={image.url}
                            alt={image.altText || `Pratinjau ${index + 1}`}
                            fill
                            sizes="64px"
                            unoptimized={!isNextOptimizedImageUrl(image.url)}
                            className="object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {image.isPrimary ? (
                              <span className="inline-flex items-center rounded-md bg-accent-dim px-2 py-0.5 text-[11px] font-semibold text-brand">
                                Foto Utama
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetPrimaryImage(image.localId)
                                }
                                disabled={isSaving}
                                className="rounded-md border border-surface-border bg-surface px-2 py-0.5 text-[11px] font-medium text-copy-muted transition-colors hover:border-brand/50 hover:text-brand"
                              >
                                Jadikan Utama
                              </button>
                            )}
                            <span className="truncate text-[11px] text-copy-muted">
                              {image.publicId ? "Cloudinary" : "URL Gambar"}
                            </span>
                          </div>

                          <Input
                            type="text"
                            value={image.altText}
                            onChange={(e) =>
                              handleUpdateImageAlt(
                                image.localId,
                                e.target.value,
                              )
                            }
                            placeholder="Teks alternatif gambar (alt text)"
                            aria-label={`Teks alternatif gambar ${index + 1}`}
                            disabled={isSaving}
                            className="h-8 border-surface-border bg-surface text-xs"
                          />
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={isSaving}
                          onClick={() => handleRemoveImage(image.localId)}
                          aria-label={`Hapus gambar ${index + 1}`}
                          className="shrink-0 self-end text-danger hover:bg-danger/10 hover:text-danger sm:self-center"
                        >
                          <Trash2
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-surface-border/70 bg-surface-muted/40 px-4 py-3 text-xs text-copy-muted">
                    Belum ada foto produk ditambahkan. Minimal 1 foto diperlukan
                    untuk menyimpan produk.
                  </p>
                )}
              </section>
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
                disabled={isSaving || isUploadingMedia}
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
                  "Simpan Produk"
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
              Hapus Produk?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-copy-muted">
              Hapus produk &ldquo;{deleteTarget?.name}&rdquo;? Tindakan ini
              tidak dapat dibatalkan dan akan menghapus data varian serta gambar
              terkait.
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
                "Ya, Hapus Produk"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
