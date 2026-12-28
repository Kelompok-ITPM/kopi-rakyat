"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  Coffee,
  Copy,
  Download,
  ExternalLink,
  Eye,
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  bulkDeleteProductsAction,
  bulkToggleProductsAction,
  createProductAction,
  deleteProductAction,
  duplicateProductAction,
  reorderProductImagesAction,
  toggleProductStatusAction,
  updateProductAction,
} from "@/app/actions/products";
import { uploadImageAction } from "@/app/actions/uploads";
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
import type { CoffeeSize, ProductCategory } from "@/generated/prisma/enums";
import { downloadAdminExport } from "@/lib/admin-export-client";
import {
  COFFEE_CATEGORIES,
  GRIND_OPTIONS,
  type GrindOption,
} from "@/lib/constants";
import {
  COFFEE_SIZE_ORDER,
  formatRupiah,
  slugifyProductName,
} from "@/lib/format";

const COFFEE_SIZE_LABELS: Record<CoffeeSize, string> = {
  G100: "100gr",
  G500: "500gr",
  G1000: "1000gr",
};
import type { AdminProductItem } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";
import { MAX_BULK_BATCH_SIZE } from "@/lib/validators/product";

type HealthFilter = "ALL" | "no-image" | "no-tokopedia" | "incomplete-sizes";
type StatusFilter = "ALL" | "ACTIVE" | "INACTIVE";
type FeaturedFilter = "ALL" | "FEATURED" | "STANDARD";
type SortOption = "newest" | "name-asc" | "price-asc" | "price-desc";
type DrawerTab = "basic" | "pricing" | "marketplace" | "media";

interface ProductManagerProps {
  initialProducts: AdminProductItem[];
  initialHealthFilter?: HealthFilter;
  initialStatusFilter?: StatusFilter;
  initialOpenNew?: boolean;
  initialEditId?: string | null;
}

interface FormSizeState {
  size: CoffeeSize;
  price: string;
  isAvailable: boolean;
}

interface FormImageState {
  id?: string;
  url: string;
  publicId: string | null;
  altText: string;
  isPrimary: boolean;
}

interface ProductFormState {
  name: string;
  slug: string;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  description: string;
  grindOptions: GrindOption[];
  shopeeUrl: string;
  tokopediaUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  sizes: FormSizeState[];
  images: FormImageState[];
}

const STOREFRONT_BASE = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL || "http://localhost:3000/id"
).replace(/\/+$/, "");

const HEALTH_LABELS: Record<Exclude<HealthFilter, "ALL">, string> = {
  "no-image": "Tanpa foto",
  "no-tokopedia": "Tanpa Tokopedia",
  "incomplete-sizes": "Harga < 3 ukuran",
};

const DRAWER_TABS: readonly { key: DrawerTab; label: string }[] = [
  { key: "basic", label: "Info Dasar" },
  { key: "pricing", label: "Harga & Gilingan" },
  { key: "marketplace", label: "Marketplace" },
  { key: "media", label: "Galeri Media" },
];

function createEmptyFormState(): ProductFormState {
  return {
    name: "",
    slug: "",
    category: "Robusta",
    origin: "",
    roastLevel: "Medium-Dark",
    notes: "",
    description: "",
    grindOptions: ["Biji Utuh", "Kasar", "Sedang", "Halus"],
    shopeeUrl: "",
    tokopediaUrl: "",
    isFeatured: false,
    isActive: true,
    sizes: COFFEE_SIZE_ORDER.map((size) => ({
      size,
      price: size === "G100" ? "35000" : size === "G500" ? "140000" : "260000",
      isAvailable: true,
    })),
    images: [],
  };
}

function productToFormState(product: AdminProductItem): ProductFormState {
  const sizeByKey = new Map(product.sizes.map((s) => [s.size, s]));
  return {
    name: product.name,
    slug: product.slug,
    category: product.category,
    origin: product.origin,
    roastLevel: product.roastLevel,
    notes: product.notes,
    description: product.description,
    grindOptions:
      product.grindOptions.length > 0 ? product.grindOptions : ["Biji Utuh"],
    shopeeUrl: product.shopeeUrl,
    tokopediaUrl: product.tokopediaUrl ?? "",
    isFeatured: product.isFeatured,
    isActive: product.isActive,
    sizes: COFFEE_SIZE_ORDER.map((size) => {
      const existing = sizeByKey.get(size);
      return {
        size,
        price: existing ? String(existing.price) : "",
        isAvailable: existing ? existing.isAvailable : true,
      };
    }),
    images: product.images.map((img) => ({
      id: img.id,
      url: img.url,
      publicId: img.publicId,
      altText: img.altText,
      isPrimary: img.isPrimary,
    })),
  };
}

function getMinAvailablePrice(product: AdminProductItem): number {
  const avail = product.sizes.filter((s) => s.isAvailable && s.price > 0);
  if (avail.length > 0) {
    return Math.min(...avail.map((s) => s.price));
  }
  const all = product.sizes.filter((s) => s.price > 0);
  return all.length > 0 ? Math.min(...all.map((s) => s.price)) : Number.MAX_SAFE_INTEGER;
}

function hasIncompleteSizes(product: AdminProductItem): boolean {
  const avail = product.sizes.filter((s) => s.isAvailable && s.price > 0);
  return product.sizes.length < 3 || avail.length < 3;
}

function getFieldTab(field: string): DrawerTab {
  if (
    field === "name" ||
    field === "slug" ||
    field === "category" ||
    field === "origin" ||
    field === "roastLevel" ||
    field === "notes" ||
    field === "description"
  ) {
    return "basic";
  }
  if (field === "sizes" || field === "grindOptions") {
    return "pricing";
  }
  if (field === "shopeeUrl" || field === "tokopediaUrl") {
    return "marketplace";
  }
  return "media";
}

export function ProductManager({
  initialProducts,
  initialHealthFilter = "ALL",
  initialStatusFilter = "ALL",
  initialOpenNew = false,
  initialEditId = null,
}: ProductManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductItem[]>(initialProducts);
  const [prevInitialProducts, setPrevInitialProducts] =
    useState<AdminProductItem[]>(initialProducts);
  if (prevInitialProducts !== initialProducts) {
    setPrevInitialProducts(initialProducts);
    setProducts(initialProducts);
  }

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | ProductCategory>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatusFilter);
  const [featuredFilter, setFeaturedFilter] = useState<FeaturedFilter>("ALL");
  const [healthFilter, setHealthFilter] = useState<HealthFilter>(initialHealthFilter);
  const [sortOption, setSortOption] = useState<SortOption>("newest");

  // Feedback banner
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Export state
  const [pendingExportFormat, setPendingExportFormat] = useState<"csv" | "json" | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Row / Bulk confirm dialogs
  const [deleteTarget, setDeleteTarget] = useState<AdminProductItem | null>(null);
  const [isDeletingSingle, setIsDeletingSingle] = useState(false);
  const [bulkLevel1Action, setBulkLevel1Action] = useState<
    null | "activate" | "deactivate" | "feature"
  >(null);
  const [isBulkRunning, setIsBulkRunning] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);

  // Slide-over drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductItem | null>(null);
  const [activeTab, setActiveTab] = useState<DrawerTab>("basic");
  const [form, setForm] = useState<ProductFormState>(createEmptyFormState);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  // Media upload
  const [externalImageUrl, setExternalImageUrl] = useState("");
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [mediaAnnouncement, setMediaAnnouncement] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const deepLinkHandledRef = useRef(false);

  useEffect(() => {
    if (deepLinkHandledRef.current) return;
    if (initialOpenNew) {
      deepLinkHandledRef.current = true;
      openCreateDrawer();
      return;
    }
    if (initialEditId) {
      const target = initialProducts.find((p) => p.id === initialEditId);
      if (target) {
        deepLinkHandledRef.current = true;
        openEditDrawer(target);
      }
    }
  }, [initialEditId, initialOpenNew, initialProducts]);

  function openCreateDrawer() {
    setEditingProduct(null);
    setForm(createEmptyFormState());
    setSlugTouched(false);
    setActiveTab("basic");
    setFormError(null);
    setFieldErrors({});
    setMediaAnnouncement("");
    setMobilePreviewOpen(false);
    setDrawerOpen(true);
  }

  function openEditDrawer(product: AdminProductItem) {
    setEditingProduct(product);
    setForm(productToFormState(product));
    setSlugTouched(true);
    setActiveTab("basic");
    setFormError(null);
    setFieldErrors({});
    setMediaAnnouncement("");
    setMobilePreviewOpen(false);
    setDrawerOpen(true);
  }

  const counts = useMemo(() => {
    const active = products.filter((p) => p.isActive).length;
    return { active, inactive: products.length - active, total: products.length };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (q) {
        const hay = [
          product.name,
          product.slug,
          product.origin,
          product.roastLevel,
          product.notes,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (categoryFilter !== "ALL" && product.category !== categoryFilter) {
        return false;
      }
      if (statusFilter === "ACTIVE" && !product.isActive) return false;
      if (statusFilter === "INACTIVE" && product.isActive) return false;
      if (featuredFilter === "FEATURED" && !product.isFeatured) return false;
      if (featuredFilter === "STANDARD" && product.isFeatured) return false;
      if (healthFilter === "no-image" && product.images.length > 0) return false;
      if (healthFilter === "no-tokopedia" && Boolean(product.tokopediaUrl)) return false;
      if (healthFilter === "incomplete-sizes" && !hasIncompleteSizes(product)) return false;
      return true;
    });

    const sorted = [...list];
    if (sortOption === "name-asc") {
      sorted.sort((a, b) => a.name.localeCompare(b.name, "id"));
    } else if (sortOption === "price-asc") {
      sorted.sort((a, b) => getMinAvailablePrice(a) - getMinAvailablePrice(b));
    } else if (sortOption === "price-desc") {
      sorted.sort((a, b) => getMinAvailablePrice(b) - getMinAvailablePrice(a));
    } else {
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }
    return sorted;
  }, [
    products,
    searchQuery,
    categoryFilter,
    statusFilter,
    featuredFilter,
    healthFilter,
    sortOption,
  ]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    featuredFilter !== "ALL" ||
    healthFilter !== "ALL";

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const selectedProducts = useMemo(
    () => products.filter((p) => selectedSet.has(p.id)),
    [products, selectedSet],
  );

  const selectableFilteredIds = useMemo(
    () => filteredProducts.slice(0, MAX_BULK_BATCH_SIZE).map((p) => p.id),
    [filteredProducts],
  );
  const allFilteredSelected =
    selectableFilteredIds.length > 0 &&
    selectableFilteredIds.every((id) => selectedSet.has(id));

  function toggleSelectAllFiltered() {
    if (allFilteredSelected) {
      setSelectedIds([]);
      return;
    }
    setSelectedIds(selectableFilteredIds);
  }

  function toggleSelectRow(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= MAX_BULK_BATCH_SIZE) {
        setBanner({
          type: "error",
          message: `Maksimal ${MAX_BULK_BATCH_SIZE} produk dapat dipilih sekaligus.`,
        });
        return prev;
      }
      return [...prev, id];
    });
  }

  function resetFilters() {
    setSearchQuery("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
    setFeaturedFilter("ALL");
    setHealthFilter("ALL");
    setSortOption("newest");
  }

  async function handleConfirmExport() {
    if (!pendingExportFormat) return;
    setIsExporting(true);
    const res = await downloadAdminExport({
      resource: "products",
      format: pendingExportFormat,
      q: searchQuery.trim() || undefined,
      category: categoryFilter,
      status: statusFilter,
      featured: featuredFilter,
      health: healthFilter,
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

  async function handleQuickToggle(
    product: AdminProductItem,
    field: "isActive" | "isFeatured",
  ) {
    setBusyRowId(product.id);
    setBanner(null);
    const nextValue = !product[field];
    const result = await toggleProductStatusAction({
      id: product.id,
      field,
      value: nextValue,
    });
    setBusyRowId(null);

    if (!result.ok) {
      setBanner({ type: "error", message: result.error });
      return;
    }

    setProducts((prev) =>
      prev.map((item) =>
        item.id === product.id ? { ...item, [field]: nextValue } : item,
      ),
    );
    setBanner({
      type: "success",
      message: `Produk "${product.name}" diperbarui (${field === "isActive" ? (nextValue ? "Aktif" : "Nonaktif") : nextValue ? "Unggulan" : "Biasa"}).`,
    });
    router.refresh();
  }

  async function handleDuplicate(product: AdminProductItem) {
    setBusyRowId(product.id);
    setBanner(null);
    const result = await duplicateProductAction({ id: product.id });
    setBusyRowId(null);

    if (!result.ok) {
      setBanner({ type: "error", message: result.error });
      return;
    }

    setBanner({
      type: "success",
      message: `Salinan draft "${result.data.name}" berhasil dibuat (status Nonaktif).`,
    });
    router.refresh();
  }

  async function handleConfirmDeleteSingle() {
    if (!deleteTarget) return;
    setIsDeletingSingle(true);
    const res = await deleteProductAction({ id: deleteTarget.id });
    setIsDeletingSingle(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      setDeleteTarget(null);
      return;
    }

    setProducts((prev) => prev.filter((item) => item.id !== deleteTarget.id));
    setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
    setBanner({
      type: "success",
      message: `Produk "${deleteTarget.name}" berhasil dihapus.`,
    });
    setDeleteTarget(null);
    router.refresh();
  }

  async function handleBulkLevel1Confirm() {
    if (!bulkLevel1Action || selectedIds.length === 0) return;
    setIsBulkRunning(true);
    const field = bulkLevel1Action === "feature" ? "isFeatured" : "isActive";
    const value = bulkLevel1Action !== "deactivate";

    const res = await bulkToggleProductsAction({
      ids: selectedIds,
      field,
      value,
    });
    setIsBulkRunning(false);
    setBulkLevel1Action(null);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setProducts((prev) =>
      prev.map((item) =>
        selectedSet.has(item.id) ? { ...item, [field]: value } : item,
      ),
    );
    setSelectedIds([]);
    setBanner({
      type: "success",
      message: `${res.data.affectedCount} produk berhasil diperbarui.`,
    });
    router.refresh();
  }

  async function handleBulkDeleteConfirm(confirmationText: "HAPUS") {
    if (selectedIds.length === 0) return;
    setIsBulkRunning(true);
    const res = await bulkDeleteProductsAction({
      ids: selectedIds,
      confirmationText,
    });
    setIsBulkRunning(false);
    setBulkDeleteOpen(false);

    if (!res.ok) {
      setBanner({ type: "error", message: res.error });
      return;
    }

    setProducts((prev) => prev.filter((item) => !selectedSet.has(item.id)));
    setSelectedIds([]);
    setBanner({
      type: "success",
      message: `${res.data.deletedCount} produk berhasil dihapus permanen.`,
    });
    router.refresh();
  }

  // Media Handlers
  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsUploadingMedia(true);
    setFormError(null);
    const fd = new FormData();
    fd.set("file", file);
    const res = await uploadImageAction(fd);
    setIsUploadingMedia(false);

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setForm((prev) => {
      const hasPrimary = prev.images.some((img) => img.isPrimary);
      return {
        ...prev,
        images: [
          ...prev.images,
          {
            url: res.data.url,
            publicId: res.data.publicId,
            altText: prev.name.trim() || "Foto produk Kopi Rakyat",
            isPrimary: !hasPrimary,
          },
        ],
      };
    });
    setMediaAnnouncement("Foto berhasil diunggah ke galeri produk.");
  }

  async function handleAddExternalUrl() {
    const trimmed = externalImageUrl.trim();
    if (!trimmed) return;

    setIsUploadingMedia(true);
    setFormError(null);
    const fd = new FormData();
    fd.set("externalUrl", trimmed);
    const res = await uploadImageAction(fd);
    setIsUploadingMedia(false);

    if (!res.ok) {
      setFormError(res.error);
      return;
    }

    setExternalImageUrl("");
    setForm((prev) => {
      const hasPrimary = prev.images.some((img) => img.isPrimary);
      return {
        ...prev,
        images: [
          ...prev.images,
          {
            url: res.data.url,
            publicId: res.data.publicId,
            altText: prev.name.trim() || "Foto produk Kopi Rakyat",
            isPrimary: !hasPrimary,
          },
        ],
      };
    });
    setMediaAnnouncement("URL gambar berhasil ditambahkan ke galeri produk.");
  }

  async function persistReorderIfSaved(nextImages: FormImageState[]) {
    if (!editingProduct) return;
    const allHaveIds = nextImages.every((img) => Boolean(img.id));
    if (!allHaveIds) return;
    if (nextImages.length !== editingProduct.images.length) return;

    const existingIdSet = new Set(editingProduct.images.map((i) => i.id));
    const isSameSet = nextImages.every((i) => i.id && existingIdSet.has(i.id));
    if (!isSameSet) return;

    const primary = nextImages.find((i) => i.isPrimary) ?? nextImages[0];
    const res = await reorderProductImagesAction({
      productId: editingProduct.id,
      orderedImageIds: nextImages.map((i) => i.id!),
      primaryImageId: primary?.id ?? null,
    });
    if (res.ok) {
      router.refresh();
    }
  }

  function handleMoveImage(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= form.images.length) return;
    const next = [...form.images];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setForm((prev) => ({ ...prev, images: next }));
    setMediaAnnouncement(`Foto dipindahkan ke urutan ${target + 1}.`);
    void persistReorderIfSaved(next);
  }

  function handleSetPrimaryImage(index: number) {
    const next = [...form.images];
    const [selected] = next.splice(index, 1);
    const reordered = [{ ...selected, isPrimary: true }, ...next.map((img) => ({ ...img, isPrimary: false }))];
    setForm((prev) => ({ ...prev, images: reordered }));
    setMediaAnnouncement("Foto ditetapkan sebagai gambar utama (urutan 1).");
    void persistReorderIfSaved(reordered);
  }

  function handleRemoveImage(index: number) {
    setForm((prev) => {
      const next = prev.images.filter((_, idx) => idx !== index);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return { ...prev, images: next };
    });
    setMediaAnnouncement("Foto dihapus dari daftar.");
  }

  async function handleSubmitProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setFormError(null);
    setFieldErrors({});
    setIsSaving(true);

    const payload = {
      name: form.name,
      slug: form.slug || slugifyProductName(form.name),
      category: form.category,
      origin: form.origin,
      roastLevel: form.roastLevel,
      notes: form.notes,
      description: form.description,
      grindOptions: form.grindOptions,
      shopeeUrl: form.shopeeUrl,
      tokopediaUrl: form.tokopediaUrl.trim() || null,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      sizes: form.sizes.map((s) => ({
        size: s.size,
        price: Number(s.price),
        isAvailable: s.isAvailable,
      })),
      images: form.images.map((img, idx) => ({
        url: img.url,
        publicId: img.publicId,
        altText: img.altText.trim() || form.name.trim() || "Foto produk",
        sortOrder: idx,
        isPrimary: img.isPrimary,
      })),
    };

    const res = editingProduct
      ? await updateProductAction({ ...payload, id: editingProduct.id })
      : await createProductAction(payload);

    setIsSaving(false);

    if (!res.ok) {
      setFormError(res.error);
      if (res.fieldErrors) {
        setFieldErrors(res.fieldErrors);
        const firstField = Object.keys(res.fieldErrors)[0];
        if (firstField) {
          setActiveTab(getFieldTab(firstField));
        }
      }
      return;
    }

    setDrawerOpen(false);
    setBanner({
      type: "success",
      message: editingProduct
        ? `Produk "${form.name}" berhasil diperbarui.`
        : `Produk baru "${form.name}" berhasil ditambahkan.`,
    });
    router.refresh();
  }

  // Error dots per tab
  const tabHasError = useMemo(() => {
    const keys = Object.keys(fieldErrors);
    return {
      basic: keys.some((k) => getFieldTab(k) === "basic"),
      pricing: keys.some((k) => getFieldTab(k) === "pricing"),
      marketplace: keys.some((k) => getFieldTab(k) === "marketplace"),
      media: keys.some((k) => getFieldTab(k) === "media"),
    };
  }, [fieldErrors]);

  // Completeness checklist for live preview
  const completenessItems = useMemo(() => {
    const primaryPhotoOk = form.images.length > 0;
    const allSizesOk = form.sizes.every((s) => Number(s.price) > 0 && s.isAvailable);
    const descOk = form.description.trim().length >= 10 && form.notes.trim().length >= 2;
    const shopeeOk = form.shopeeUrl.trim().startsWith("https://");
    const tokopediaOk = form.tokopediaUrl.trim().startsWith("https://");
    const checks = [
      { label: "Foto utama tersedia", ok: primaryPhotoOk },
      { label: "3 harga ukuran lengkap", ok: allSizesOk },
      { label: "Deskripsi & tasting notes", ok: descOk },
      { label: "Tautan Shopee valid", ok: shopeeOk },
      { label: "Tautan Tokopedia (opsional)", ok: tokopediaOk },
    ];
    const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
    return { checks, score };
  }, [form]);

  const previewPrimaryImage =
    form.images.find((i) => i.isPrimary) ?? form.images[0] ?? null;
  const previewMinPrice = useMemo(() => {
    const prices = form.sizes
      .filter((s) => s.isAvailable && Number(s.price) > 0)
      .map((s) => Number(s.price));
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [form.sizes]);

  const bulkLevel1Meta =
    bulkLevel1Action === "activate"
      ? { title: `Aktifkan ${selectedIds.length} produk?`, label: "Aktifkan", desc: "Produk terpilih akan tampil di etalase publik." }
      : bulkLevel1Action === "deactivate"
        ? { title: `Nonaktifkan ${selectedIds.length} produk?`, label: "Nonaktifkan", desc: "Produk terpilih akan disembunyikan dari etalase publik." }
        : { title: `Jadikan ${selectedIds.length} produk Unggulan?`, label: "Jadikan Unggulan", desc: "Produk terpilih akan ditandai sebagai unggulan di katalog." };

  const LivePreviewContent = (
    <div className="space-y-5">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-mono font-semibold uppercase tracking-wider text-admin-cream">
            Skor Kelengkapan
          </span>
          <span className="font-display text-lg font-semibold tabular-nums text-admin-fg">
            {completenessItems.score}%
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-admin-subtle">
          <div
            className="h-full rounded-full bg-admin-copper transition-all duration-200"
            style={{ width: `${completenessItems.score}%` }}
          />
        </div>
        <ul className="space-y-1.5 pt-1 text-xs">
          {completenessItems.checks.map((item) => (
            <li
              key={item.label}
              className={cn(
                "flex items-center gap-2",
                item.ok ? "text-admin-success" : "text-admin-fg-muted",
              )}
            >
              {item.ok ? (
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <span className="size-3.5 shrink-0 rounded-full border border-admin-border-strong" />
              )}
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-admin-border pt-5">
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-wider text-admin-fg-muted">
          Pratinjau Kartu Etalase
        </p>
        <div className="mx-auto max-w-[280px] overflow-hidden rounded-2xl border border-[#E4D9CB] bg-[#FAF7F2] text-[#1C1613] shadow-lg">
          {/* Museum-Mat #FFFFFF Frame — zero overlays */}
          <div className="aspect-square w-full bg-[#FFFFFF] p-4">
            {previewPrimaryImage ? (
              <Image
                src={previewPrimaryImage.url}
                alt={previewPrimaryImage.altText || form.name || "Pratinjau produk"}
                width={320}
                height={320}
                className="size-full object-contain object-center"
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center rounded-xl border border-dashed border-[#E4D9CB] text-[#63564B]">
                <Coffee className="size-8 opacity-50" aria-hidden="true" />
                <span className="mt-2 text-xs">Belum ada foto</span>
              </div>
            )}
          </div>
          <div className="space-y-2 border-t border-[#E4D9CB] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B86B2B]">
              {form.category} · {form.origin || "Malang"}
            </p>
            <h3 className="line-clamp-2 font-display text-[1rem] font-semibold leading-snug text-[#1C1613]">
              {form.name || "Nama Produk Kopi"}
            </h3>
            <p className="line-clamp-1 text-xs text-[#63564B]">
              {form.notes || "Catatan rasa produk"}
            </p>
            <div className="flex items-center justify-between pt-2">
              <div>
                <p className="text-[10px] uppercase tracking-wide text-[#63564B]">
                  Mulai dari
                </p>
                <p className="text-sm font-bold tabular-nums text-[#1C1613]">
                  {previewMinPrice > 0 ? formatRupiah(previewMinPrice) : "Rp 0"}
                </p>
              </div>
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-[#5C3A21] text-xs text-[#FAF7F2]">
                ↗
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-24">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-admin-fg sm:text-[1.75rem]">
            Kelola Produk
          </h1>
          <p className="mt-1 text-sm text-admin-fg-muted tabular-nums">
            {counts.active} aktif · {counts.inactive} nonaktif · Total{" "}
            {counts.total} produk katalog.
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
                <Download className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Ekspor</span>
                <ChevronDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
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
            <Plus className="size-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Tambah Produk</span>
          </Button>
        </div>
      </section>

      {/* Status Banner */}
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

      {/* Search, Filter & Sort Toolbar */}
      {products.length > 0 ? (
        <section
          aria-label="Pencarian dan filter produk"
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
                placeholder="Cari nama, slug, asal, sangrai, atau notes..."
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas pl-10 pr-12 text-sm text-admin-fg placeholder:text-admin-placeholder"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian produk"
                  className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-admin-fg-muted hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-7">
              <Select
                value={categoryFilter}
                onValueChange={(v) => setCategoryFilter(v as "ALL" | ProductCategory)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Kategori" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="ALL">Semua Kategori</SelectItem>
                  {COFFEE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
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
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={featuredFilter}
                onValueChange={(v) => setFeaturedFilter(v as FeaturedFilter)}
              >
                <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-xs text-admin-fg">
                  <SelectValue placeholder="Unggulan" />
                </SelectTrigger>
                <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                  <SelectItem value="ALL">Semua Tipe</SelectItem>
                  <SelectItem value="FEATURED">Unggulan</SelectItem>
                  <SelectItem value="STANDARD">Biasa</SelectItem>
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
                  <SelectItem value="name-asc">Nama A–Z</SelectItem>
                  <SelectItem value="price-asc">Harga Terendah</SelectItem>
                  <SelectItem value="price-desc">Harga Tertinggi</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <p
                role="status"
                aria-live="polite"
                className="font-medium text-admin-fg-muted tabular-nums"
              >
                Menampilkan {filteredProducts.length} dari {products.length} produk
              </p>

              {healthFilter !== "ALL" ? (
                <button
                  type="button"
                  onClick={() => setHealthFilter("ALL")}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-lg border border-admin-warning-border bg-admin-warning-tint px-2.5 text-[11px] font-semibold text-admin-warning hover:brightness-110"
                >
                  <span>Kesehatan: {HEALTH_LABELS[healthFilter]}</span>
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>

            {hasActiveFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-11 items-center rounded-xl px-3 text-xs font-semibold text-admin-copper-hover hover:bg-admin-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
              >
                Reset Filter
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Empty States */}
      {products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-border-strong bg-admin-surface px-6 py-16 text-center">
          <Coffee className="size-10 text-admin-fg-muted" strokeWidth={1.5} />
          <h2 className="mt-4 font-display text-lg font-semibold text-admin-fg">
            Belum ada produk
          </h2>
          <p className="mt-1 max-w-sm text-sm text-admin-fg-muted">
            Tambahkan varian kopi pertama Kopi Rakyat untuk ditampilkan di
            etalase publik.
          </p>
          <Button
            type="button"
            onClick={openCreateDrawer}
            className="mt-5 min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Tambah Produk</span>
          </Button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-admin-border-strong bg-admin-surface px-6 py-14 text-center">
          <Search className="size-8 text-admin-fg-muted" strokeWidth={1.5} />
          <p className="mt-3 text-sm font-semibold text-admin-fg">
            Tidak ada produk yang cocok dengan filter aktif
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={resetFilters}
            className="mt-4 min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-sm text-admin-fg hover:bg-admin-subtle"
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
                      <label className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-admin-canvas/50">
                        <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          onChange={toggleSelectAllFiltered}
                          aria-label="Pilih semua produk yang tampil"
                          className="size-4 accent-[#DF944D]"
                        />
                      </label>
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Produk
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Harga Ukuran
                    </th>
                    <th scope="col" className="px-3 py-3 font-semibold">
                      Status &amp; Unggulan
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-admin-border">
                  {filteredProducts.map((product) => {
                    const primaryImg =
                      product.images.find((i) => i.isPrimary) ??
                      product.images[0] ??
                      null;
                    const checked = selectedSet.has(product.id);
                    const incomplete = hasIncompleteSizes(product);
                    const rowBusy = busyRowId === product.id;

                    return (
                      <tr
                        key={product.id}
                        className={cn(
                          "transition-colors hover:bg-admin-subtle/40",
                          checked && "bg-admin-subtle/60",
                        )}
                      >
                        <td className="px-2 py-2 text-center">
                          <label className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-admin-canvas/50">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleSelectRow(product.id)}
                              aria-label={`Pilih produk ${product.name}`}
                              className="size-4 accent-[#DF944D]"
                            />
                          </label>
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            {/* Museum-Mat #FFFFFF thumbnail */}
                            <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-admin-border bg-[#FFFFFF] p-1.5">
                              {primaryImg ? (
                                <Image
                                  src={primaryImg.url}
                                  alt={primaryImg.altText || product.name}
                                  width={48}
                                  height={48}
                                  className="size-full object-contain"
                                />
                              ) : (
                                <Coffee
                                  className="size-5 text-[#63564B]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-admin-fg">
                                {product.name}
                              </p>
                              <p className="truncate font-mono text-[11px] text-admin-fg-muted">
                                {product.slug}
                              </p>
                              <p className="text-[11px] text-admin-cream">
                                {product.category} · {product.roastLevel}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3">
                          <div className="space-y-0.5 font-mono text-xs tabular-nums">
                            {COFFEE_SIZE_ORDER.map((size) => {
                              const found = product.sizes.find((s) => s.size === size);
                              return (
                                <div key={size} className="flex items-center gap-2">
                                  <span className="w-12 text-admin-fg-muted">
                                    {COFFEE_SIZE_LABELS[size]}
                                  </span>
                                  <span
                                    className={
                                      found && found.isAvailable
                                        ? "text-admin-fg"
                                        : "text-admin-warning line-through"
                                    }
                                  >
                                    {found ? formatRupiah(found.price) : "—"}
                                  </span>
                                </div>
                              );
                            })}
                            {incomplete ? (
                              <span className="inline-block text-[10px] font-sans text-admin-warning">
                                Ukuran belum lengkap
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => void handleQuickToggle(product, "isActive")}
                              className={cn(
                                "inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                                product.isActive
                                  ? "border-admin-success-border bg-admin-success-tint text-admin-success"
                                  : "border-admin-border-strong bg-admin-canvas text-admin-fg-muted",
                              )}
                            >
                              {product.isActive ? "Aktif" : "Nonaktif"}
                            </button>

                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => void handleQuickToggle(product, "isFeatured")}
                              aria-label={
                                product.isFeatured
                                  ? `Hapus ${product.name} dari unggulan`
                                  : `Jadikan ${product.name} unggulan`
                              }
                              aria-pressed={product.isFeatured}
                              className={cn(
                                "inline-flex size-11 items-center justify-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                                product.isFeatured
                                  ? "border-admin-warning-border bg-admin-warning-tint text-admin-warning"
                                  : "border-admin-border bg-admin-canvas text-admin-fg-muted hover:text-admin-fg",
                              )}
                            >
                              <Star
                                className={cn(
                                  "size-4",
                                  product.isFeatured && "fill-current",
                                )}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditDrawer(product)}
                              aria-label={`Edit ${product.name}`}
                              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={() => void handleDuplicate(product)}
                              aria-label={`Duplikasi ${product.name}`}
                              title="Duplikasi sebagai draft"
                              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                            >
                              <Copy className="size-4" aria-hidden="true" />
                            </button>
                            {product.isActive ? (
                              <a
                                href={`${STOREFRONT_BASE}/produk/${encodeURIComponent(product.slug)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Buka ${product.name} di etalase`}
                                title="Buka di Etalase"
                                className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
                              >
                                <ExternalLink className="size-4" aria-hidden="true" />
                              </a>
                            ) : (
                              <span
                                title="Aktifkan produk untuk membuka di etalase"
                                className="inline-flex size-11 cursor-not-allowed items-center justify-center rounded-xl text-admin-fg-muted/40"
                              >
                                <ExternalLink className="size-4" aria-hidden="true" />
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(product)}
                              aria-label={`Hapus ${product.name}`}
                              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-danger hover:bg-admin-danger-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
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
            {filteredProducts.map((product) => {
              const primaryImg =
                product.images.find((i) => i.isPrimary) ??
                product.images[0] ??
                null;
              const checked = selectedSet.has(product.id);
              const rowBusy = busyRowId === product.id;

              return (
                <article
                  key={product.id}
                  className={cn(
                    "space-y-3 rounded-2xl border bg-admin-surface p-4",
                    checked
                      ? "border-admin-copper"
                      : "border-admin-border",
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleSelectRow(product.id)}
                        aria-label={`Pilih produk ${product.name}`}
                        className="size-4 accent-[#DF944D]"
                      />
                    </label>
                    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-admin-border bg-[#FFFFFF] p-1.5">
                      {primaryImg ? (
                        <Image
                          src={primaryImg.url}
                          alt={primaryImg.altText || product.name}
                          width={56}
                          height={56}
                          className="size-full object-contain"
                        />
                      ) : (
                        <Coffee className="size-5 text-[#63564B]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-admin-fg">{product.name}</p>
                      <p className="truncate font-mono text-[11px] text-admin-fg-muted">
                        {product.slug}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-admin-subtle px-2 py-0.5 text-[11px] text-admin-cream">
                          {product.category}
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                            product.isActive
                              ? "bg-admin-success-tint text-admin-success"
                              : "bg-admin-canvas text-admin-fg-muted",
                          )}
                        >
                          {product.isActive ? "Aktif" : "Nonaktif"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-admin-canvas p-2.5 text-center font-mono text-[11px] tabular-nums">
                    {COFFEE_SIZE_ORDER.map((size) => {
                      const found = product.sizes.find((s) => s.size === size);
                      return (
                        <div key={size}>
                          <p className="text-admin-fg-muted">
                            {COFFEE_SIZE_LABELS[size]}
                          </p>
                          <p className="mt-0.5 font-semibold text-admin-fg">
                            {found ? formatRupiah(found.price) : "—"}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditDrawer(product)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-admin-subtle px-2 text-xs font-semibold text-admin-fg"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={rowBusy}
                      onClick={() => void handleDuplicate(product)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-canvas px-2 text-xs font-medium text-admin-fg"
                    >
                      Salin
                    </button>
                    {product.isActive ? (
                      <a
                        href={`${STOREFRONT_BASE}/produk/${encodeURIComponent(product.slug)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-canvas px-2 text-xs font-medium text-admin-fg"
                      >
                        Etalase
                      </a>
                    ) : (
                      <span className="inline-flex min-h-11 items-center justify-center rounded-xl border border-admin-border bg-admin-canvas/50 px-2 text-xs text-admin-fg-muted/50">
                        Draft
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(product)}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-2 text-xs font-semibold text-admin-danger"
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

      {/* Floating Bulk Action Bar — SOLID, ZERO backdrop-filter */}
      {selectedIds.length > 0 ? (
        <div
          role="region"
          aria-label="Aksi massal produk terpilih"
          className="fixed bottom-4 left-1/2 z-40 flex w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border border-admin-border-strong bg-admin-subtle px-4 py-3 shadow-2xl"
        >
          <p role="status" aria-live="polite" className="text-sm font-semibold text-admin-fg tabular-nums">
            {selectedIds.length} produk dipilih
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkLevel1Action("activate")}
              className="min-h-11 rounded-xl border border-admin-border-subtle bg-admin-canvas px-3 text-xs font-semibold text-admin-fg hover:bg-admin-surface"
            >
              Aktifkan
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkLevel1Action("deactivate")}
              className="min-h-11 rounded-xl border border-admin-border-subtle bg-admin-canvas px-3 text-xs font-semibold text-admin-fg hover:bg-admin-surface"
            >
              Nonaktifkan
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => setBulkLevel1Action("feature")}
              className="min-h-11 rounded-xl border border-admin-border-subtle bg-admin-canvas px-3 text-xs font-semibold text-admin-warning hover:bg-admin-surface"
            >
              Unggulan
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
              aria-label="Batalkan pilihan produk"
              className="inline-flex size-11 items-center justify-center rounded-xl text-admin-fg-muted hover:bg-admin-canvas hover:text-admin-fg"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Wide Tabbed Slide-Over Drawer + Live Preview */}
      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent
          side="right"
          showCloseButton={false}
          className="admin-console-dark flex flex-col gap-0 border-l border-admin-border-strong bg-admin-surface p-0 text-admin-fg data-[side=right]:w-full! data-[side=right]:sm:max-w-5xl!"
        >
          <SheetHeader className="relative shrink-0 border-b border-admin-border bg-admin-surface px-5 py-4 pr-16 text-left">
            <div className="flex flex-wrap items-center gap-2.5">
              <SheetTitle className="font-display text-xl font-semibold text-admin-fg">
                {editingProduct ? "Edit Produk" : "Tambah Produk Baru"}
              </SheetTitle>
              <span
                className={cn(
                  "rounded-lg px-2 py-0.5 text-[11px] font-semibold",
                  form.isActive
                    ? "bg-admin-success-tint text-admin-success"
                    : "bg-admin-subtle text-admin-fg-muted",
                )}
              >
                {form.isActive ? "Aktif" : "Draft Nonaktif"}
              </span>
            </div>
            <SheetDescription className="text-xs text-admin-fg-muted">
              Perubahan langsung tersinkronisasi ke etalase publik Kopi Rakyat.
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
            onSubmit={handleSubmitProduct}
            className="flex min-h-0 flex-1 flex-col"
            noValidate
          >
            <div className="grid min-h-0 flex-1 lg:grid-cols-12">
              {/* Left: 4-Tab Form */}
              <div className="flex min-h-0 flex-col lg:col-span-7">
                <div
                  role="tablist"
                  aria-label="Bagian formulir produk"
                  className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-admin-border bg-admin-canvas px-4 py-2"
                >
                  {DRAWER_TABS.map((tab) => {
                    const isActive = activeTab === tab.key;
                    const hasErr = tabHasError[tab.key];
                    return (
                      <button
                        key={tab.key}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActiveTab(tab.key)}
                        className={cn(
                          "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                          isActive
                            ? "border border-admin-border-strong bg-admin-subtle text-admin-fg"
                            : "text-admin-fg-muted hover:text-admin-fg",
                        )}
                      >
                        <span>{tab.label}</span>
                        {hasErr ? (
                          <span
                            aria-label="Ada error validasi"
                            className="size-2 rounded-full bg-admin-danger"
                          />
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto p-5">
                  {formError ? (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-4 py-3 text-sm text-admin-danger"
                    >
                      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{formError}</span>
                    </div>
                  ) : null}

                  {activeTab === "basic" ? (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="prod-name">Nama Produk *</Label>
                        <Input
                          id="prod-name"
                          value={form.name}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              name: val,
                              slug: slugTouched ? prev.slug : slugifyProductName(val),
                            }));
                          }}
                          placeholder="Robusta Dampit Asli"
                          className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                        />
                        {fieldErrors.name ? (
                          <p className="text-xs text-admin-danger">{fieldErrors.name[0]}</p>
                        ) : null}
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="prod-slug">Slug URL (mono) *</Label>
                          <Input
                            id="prod-slug"
                            value={form.slug}
                            onChange={(e) => {
                              setSlugTouched(true);
                              setForm((prev) => ({
                                ...prev,
                                slug: slugifyProductName(e.target.value),
                              }));
                            }}
                            placeholder="robusta-dampit-asli"
                            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
                          />
                          {fieldErrors.slug ? (
                            <p className="text-xs text-admin-danger">{fieldErrors.slug[0]}</p>
                          ) : null}
                        </div>

                        <div className="space-y-1.5">
                          <Label>Kategori *</Label>
                          <Select
                            value={form.category}
                            onValueChange={(v) =>
                              setForm((prev) => ({
                                ...prev,
                                category: v as ProductCategory,
                              }))
                            }
                          >
                            <SelectTrigger className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="admin-console-dark border-admin-border-strong bg-admin-surface text-admin-fg">
                              {COFFEE_CATEGORIES.map((c) => (
                                <SelectItem key={c} value={c}>
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="prod-origin">Asal Biji *</Label>
                          <Input
                            id="prod-origin"
                            value={form.origin}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, origin: e.target.value }))
                            }
                            placeholder="Dampit, Malang"
                            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                          />
                          {fieldErrors.origin ? (
                            <p className="text-xs text-admin-danger">{fieldErrors.origin[0]}</p>
                          ) : null}
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="prod-roast">Tingkat Sangrai *</Label>
                          <Input
                            id="prod-roast"
                            value={form.roastLevel}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, roastLevel: e.target.value }))
                            }
                            placeholder="Medium-Dark"
                            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                          />
                          {fieldErrors.roastLevel ? (
                            <p className="text-xs text-admin-danger">
                              {fieldErrors.roastLevel[0]}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="prod-notes">Tasting Notes *</Label>
                        <Input
                          id="prod-notes"
                          value={form.notes}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, notes: e.target.value }))
                          }
                          placeholder="Dark Chocolate, Caramel, Nutty"
                          className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                        />
                        {fieldErrors.notes ? (
                          <p className="text-xs text-admin-danger">{fieldErrors.notes[0]}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="prod-desc">Deskripsi Produk *</Label>
                        <Textarea
                          id="prod-desc"
                          rows={4}
                          value={form.description}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="Ceritakan karakter seduhan, proses pasca panen, dan asal biji..."
                          className="rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg"
                        />
                        {fieldErrors.description ? (
                          <p className="text-xs text-admin-danger">
                            {fieldErrors.description[0]}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-3 pt-1">
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-admin-border-strong bg-admin-canvas px-3.5 text-sm">
                          <input
                            type="checkbox"
                            checked={form.isActive}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                            }
                            className="size-4 accent-[#DF944D]"
                          />
                          <span>Produk Aktif</span>
                        </label>
                        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-admin-border-strong bg-admin-canvas px-3.5 text-sm">
                          <input
                            type="checkbox"
                            checked={form.isFeatured}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                            }
                            className="size-4 accent-[#DF944D]"
                          />
                          <span>Tampilkan di Unggulan</span>
                        </label>
                      </div>
                    </div>
                  ) : null}

                  {activeTab === "pricing" ? (
                    <div className="space-y-5">
                      <div className="space-y-3">
                        <p className="text-sm font-semibold text-admin-fg">
                          Harga per Ukuran (Rupiah, tanpa input stok)
                        </p>
                        {form.sizes.map((sizeRow, idx) => (
                          <div
                            key={sizeRow.size}
                            className="flex flex-col gap-2 rounded-xl border border-admin-border bg-admin-canvas p-3.5 sm:flex-row sm:items-center"
                          >
                            <span className="w-16 shrink-0 font-mono text-sm font-semibold text-admin-cream">
                              {COFFEE_SIZE_LABELS[sizeRow.size]}
                            </span>
                            <Input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              value={sizeRow.price}
                              onChange={(e) => {
                                const val = e.target.value;
                                setForm((prev) => {
                                  const next = [...prev.sizes];
                                  next[idx] = { ...next[idx], price: val };
                                  return { ...prev, sizes: next };
                                });
                              }}
                              aria-label={`Harga ${COFFEE_SIZE_LABELS[sizeRow.size]}`}
                              placeholder="35000"
                              className="min-h-11 flex-1 rounded-xl border-admin-border-strong bg-admin-surface font-mono tabular-nums text-admin-fg"
                            />
                            <label className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2 text-xs text-admin-fg-muted">
                              <input
                                type="checkbox"
                                checked={sizeRow.isAvailable}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setForm((prev) => {
                                    const next = [...prev.sizes];
                                    next[idx] = { ...next[idx], isAvailable: checked };
                                    return { ...prev, sizes: next };
                                  });
                                }}
                                className="size-4 accent-[#DF944D]"
                              />
                              <span>Tersedia</span>
                            </label>
                          </div>
                        ))}
                        {fieldErrors.sizes ? (
                          <p className="text-xs text-admin-danger">{fieldErrors.sizes[0]}</p>
                        ) : null}
                      </div>

                      <div className="space-y-2.5 border-t border-admin-border pt-4">
                        <p className="text-sm font-semibold text-admin-fg">
                          Opsi Gilingan (pilih minimal 1)
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {GRIND_OPTIONS.map((option) => {
                            const selected = form.grindOptions.includes(option);
                            return (
                              <button
                                key={option}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => {
                                  setForm((prev) => ({
                                    ...prev,
                                    grindOptions: selected
                                      ? prev.grindOptions.filter((g) => g !== option)
                                      : [...prev.grindOptions, option],
                                  }));
                                }}
                                className={cn(
                                  "inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
                                  selected
                                    ? "border-admin-copper bg-admin-copper text-admin-copper-fg"
                                    : "border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle",
                                )}
                              >
                                {selected ? (
                                  <Check className="size-3.5" aria-hidden="true" />
                                ) : null}
                                <span>{option}</span>
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.grindOptions ? (
                          <p className="text-xs text-admin-danger">
                            {fieldErrors.grindOptions[0]}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {activeTab === "marketplace" ? (
                    <div className="space-y-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="prod-shopee">Tautan Shopee (Wajib HTTPS) *</Label>
                        <div className="flex gap-2">
                          <Input
                            id="prod-shopee"
                            type="url"
                            value={form.shopeeUrl}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, shopeeUrl: e.target.value }))
                            }
                            placeholder="https://shopee.co.id/..."
                            className="min-h-11 flex-1 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
                          />
                          {form.shopeeUrl.startsWith("https://") ? (
                            <a
                              href={form.shopeeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Uji buka tautan Shopee"
                              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle"
                            >
                              <ExternalLink className="size-4" aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
                        {fieldErrors.shopeeUrl ? (
                          <p className="text-xs text-admin-danger">{fieldErrors.shopeeUrl[0]}</p>
                        ) : null}
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="prod-tokopedia">
                          Tautan Tokopedia (Opsional HTTPS)
                        </Label>
                        <div className="flex gap-2">
                          <Input
                            id="prod-tokopedia"
                            type="url"
                            value={form.tokopediaUrl}
                            onChange={(e) =>
                              setForm((prev) => ({
                                ...prev,
                                tokopediaUrl: e.target.value,
                              }))
                            }
                            placeholder="https://www.tokopedia.com/..."
                            className="min-h-11 flex-1 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-xs text-admin-fg"
                          />
                          {form.tokopediaUrl.startsWith("https://") ? (
                            <a
                              href={form.tokopediaUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label="Uji buka tautan Tokopedia"
                              className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle"
                            >
                              <ExternalLink className="size-4" aria-hidden="true" />
                            </a>
                          ) : null}
                        </div>
                        {fieldErrors.tokopediaUrl ? (
                          <p className="text-xs text-admin-danger">
                            {fieldErrors.tokopediaUrl[0]}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {activeTab === "media" ? (
                    <div className="space-y-4">
                      <p role="status" aria-live="polite" className="sr-only">
                        {mediaAnnouncement}
                      </p>

                      <div className="space-y-2.5 rounded-xl border border-admin-border bg-admin-canvas p-3.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/avif,image/webp,image/jpeg,image/png"
                          onChange={(e) => void handleFileUpload(e)}
                          className="hidden"
                        />
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            disabled={isUploadingMedia}
                            onClick={() => fileInputRef.current?.click()}
                            className="min-h-11 rounded-xl bg-admin-copper px-4 text-xs font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
                          >
                            {isUploadingMedia ? (
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Upload className="size-4" aria-hidden="true" />
                            )}
                            <span>Unggah Gambar (maks 5MB)</span>
                          </Button>
                        </div>

                        <div className="flex gap-2">
                          <Input
                            type="url"
                            value={externalImageUrl}
                            onChange={(e) => setExternalImageUrl(e.target.value)}
                            placeholder="Atau tempel URL HTTPS gambar tepercaya..."
                            className="min-h-11 flex-1 rounded-xl border-admin-border-strong bg-admin-surface font-mono text-xs text-admin-fg"
                          />
                          <Button
                            type="button"
                            variant="outline"
                            disabled={isUploadingMedia || !externalImageUrl.trim()}
                            onClick={() => void handleAddExternalUrl()}
                            className="min-h-11 shrink-0 rounded-xl border-admin-border-strong bg-admin-surface px-3 text-xs text-admin-fg hover:bg-admin-subtle"
                          >
                            <ImagePlus className="size-4" aria-hidden="true" />
                            <span>Tambah</span>
                          </Button>
                        </div>
                      </div>

                      {fieldErrors.images ? (
                        <p className="text-xs text-admin-danger">{fieldErrors.images[0]}</p>
                      ) : null}

                      {form.images.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-admin-border-strong p-6 text-center text-xs text-admin-fg-muted">
                          Belum ada foto produk. Unggah minimal 1 foto kemasan.
                        </p>
                      ) : (
                        <ul className="space-y-2.5">
                          {form.images.map((img, idx) => (
                            <li
                              key={`${img.url}-${idx}`}
                              className="flex flex-col gap-3 rounded-xl border border-admin-border bg-admin-canvas p-3 sm:flex-row sm:items-center"
                            >
                              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-admin-border bg-[#FFFFFF] p-1.5">
                                <Image
                                  src={img.url}
                                  alt={img.altText || `Foto ${idx + 1}`}
                                  width={64}
                                  height={64}
                                  className="size-full object-contain"
                                />
                              </div>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] text-admin-fg-muted">
                                    #{idx + 1}
                                  </span>
                                  {img.isPrimary ? (
                                    <span className="rounded-md bg-admin-copper px-2 py-0.5 text-[10px] font-bold text-admin-copper-fg">
                                      Utama
                                    </span>
                                  ) : null}
                                </div>
                                <Input
                                  value={img.altText}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setForm((prev) => {
                                      const next = [...prev.images];
                                      next[idx] = { ...next[idx], altText: val };
                                      return { ...prev, images: next };
                                    });
                                  }}
                                  placeholder="Teks alternatif gambar..."
                                  className="min-h-11 rounded-lg border-admin-border-strong bg-admin-surface text-xs text-admin-fg"
                                />
                              </div>

                              {/* WCAG 2.2 SC 2.5.7 non-drag reorder controls */}
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => handleMoveImage(idx, -1)}
                                  aria-label={`Naikkan foto ${idx + 1}`}
                                  title="Naik"
                                  className="inline-flex size-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-surface text-admin-fg disabled:opacity-35"
                                >
                                  <ArrowUp className="size-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === form.images.length - 1}
                                  onClick={() => handleMoveImage(idx, 1)}
                                  aria-label={`Turunkan foto ${idx + 1}`}
                                  title="Turun"
                                  className="inline-flex size-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-surface text-admin-fg disabled:opacity-35"
                                >
                                  <ArrowDown className="size-4" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={img.isPrimary}
                                  onClick={() => handleSetPrimaryImage(idx)}
                                  aria-label={`Jadikan foto ${idx + 1} utama`}
                                  title="Jadikan Utama"
                                  className="inline-flex size-11 items-center justify-center rounded-xl border border-admin-border-strong bg-admin-surface text-admin-warning disabled:opacity-35"
                                >
                                  <Star
                                    className={cn("size-4", img.isPrimary && "fill-current")}
                                    aria-hidden="true"
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(idx)}
                                  aria-label={`Hapus foto ${idx + 1}`}
                                  className="inline-flex size-11 items-center justify-center rounded-xl border border-admin-danger/40 bg-admin-danger-tint text-admin-danger"
                                >
                                  <Trash2 className="size-4" aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}

                  {/* Mobile Preview Disclosure */}
                  <div className="border-t border-admin-border pt-4 lg:hidden">
                    <button
                      type="button"
                      onClick={() => setMobilePreviewOpen((prev) => !prev)}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl border border-admin-border-strong bg-admin-canvas px-4 text-xs font-semibold text-admin-fg"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Eye className="size-4" aria-hidden="true" />
                        Lihat Pratinjau Kartu ({completenessItems.score}%)
                      </span>
                      <ChevronDown
                        className={cn(
                          "size-4 transition-transform",
                          mobilePreviewOpen && "rotate-180",
                        )}
                        aria-hidden="true"
                      />
                    </button>
                    {mobilePreviewOpen ? (
                      <div className="mt-4 rounded-xl border border-admin-border bg-admin-canvas p-4">
                        {LivePreviewContent}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Right: Desktop Sticky Live Preview */}
              <aside className="hidden overflow-y-auto border-l border-admin-border bg-admin-canvas p-6 lg:col-span-5 lg:block">
                {LivePreviewContent}
              </aside>
            </div>

            {/* Sticky Solid Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-admin-border bg-admin-surface px-5 py-3.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setDrawerOpen(false)}
                className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-4 text-sm text-admin-fg hover:bg-admin-subtle"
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
                  "Simpan Produk"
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
        title={`Ekspor Data Produk (${pendingExportFormat?.toUpperCase() ?? ""})?`}
        description="File akan mengunduh daftar produk yang sesuai dengan filter dan urutan saat ini."
        confirmLabel="Unduh Ekspor"
        isPending={isExporting}
        onConfirm={handleConfirmExport}
      />

      {/* Level 1 Confirm: Single Delete */}
      <AdminConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Hapus Produk?"
        description={
          <>
            Produk{" "}
            <strong className="text-admin-fg">{deleteTarget?.name}</strong>{" "}
            beserta harga ukurannya akan dihapus permanen.
          </>
        }
        confirmLabel="Hapus Produk"
        destructive
        isPending={isDeletingSingle}
        onConfirm={handleConfirmDeleteSingle}
      />

      {/* Level 1 Confirm: Bulk Toggle */}
      <AdminConfirmDialog
        open={Boolean(bulkLevel1Action)}
        onOpenChange={(open) => !open && setBulkLevel1Action(null)}
        title={bulkLevel1Meta.title}
        description={bulkLevel1Meta.desc}
        confirmLabel={bulkLevel1Meta.label}
        isPending={isBulkRunning}
        onConfirm={handleBulkLevel1Confirm}
      />

      {/* Level 2 Destructive Confirm: Bulk Delete (HAPUS) */}
      <AdminDestructiveConfirmDialog
        open={bulkDeleteOpen}
        onOpenChange={setBulkDeleteOpen}
        title={`Hapus Permanen ${selectedIds.length} Produk?`}
        warningText="Tindakan ini tidak dapat dibatalkan. Produk dan gambar yang tidak dipakai produk lain akan dihapus."
        itemLabels={selectedProducts.map((p) => p.name)}
        totalCount={selectedIds.length}
        confirmLabel={`Hapus ${selectedIds.length} Produk`}
        isPending={isBulkRunning}
        onConfirm={handleBulkDeleteConfirm}
      />
    </div>
  );
}
