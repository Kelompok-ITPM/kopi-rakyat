import { z } from "zod";
import { CoffeeSize, ProductCategory } from "@/generated/prisma/enums";
import { GRIND_OPTIONS, type GrindOption } from "@/lib/constants";
import { COFFEE_SIZE_ORDER, slugifyProductName } from "@/lib/format";
import {
  isValidCloudinaryPublicId,
  isValidMarketplaceUrl,
  validateProductImageUrl,
} from "@/lib/validators/image-url";

export const productSizeInputSchema = z.object({
  size: z.enum(CoffeeSize),
  price: z.coerce
    .number()
    .int("Harga harus berupa bilangan bulat Rupiah.")
    .positive("Harga harus lebih dari Rp 0.")
    .max(100_000_000, "Harga maksimal Rp 100.000.000."),
  isAvailable: z.boolean(),
});

export const productImageInputSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "URL gambar wajib diisi.")
    .superRefine((val, ctx) => {
      const checked = validateProductImageUrl(val, { allowLocalBundled: true });
      if (!checked.ok) {
        ctx.addIssue({
          code: "custom",
          message: checked.error,
        });
      }
    }),
  publicId: z
    .string()
    .trim()
    .nullable()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) => val === null || isValidCloudinaryPublicId(val),
      "Public ID Cloudinary tidak valid (harus berada di folder kopi-rakyat/products/).",
    ),
  altText: z
    .string()
    .trim()
    .min(1, "Teks alternatif gambar wajib diisi.")
    .max(200, "Teks alternatif maksimal 200 karakter."),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isPrimary: z.boolean().default(false),
});

export const productPayloadSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Nama produk minimal 2 karakter.")
      .max(120, "Nama produk maksimal 120 karakter."),
    slug: z
      .string()
      .trim()
      .optional()
      .default(""),
    category: z.enum(ProductCategory),
    origin: z
      .string()
      .trim()
      .min(2, "Asal kopi minimal 2 karakter.")
      .max(120, "Asal kopi maksimal 120 karakter."),
    roastLevel: z
      .string()
      .trim()
      .min(2, "Level sangrai minimal 2 karakter.")
      .max(80, "Level sangrai maksimal 80 karakter."),
    notes: z
      .string()
      .trim()
      .min(2, "Catatan rasa minimal 2 karakter.")
      .max(240, "Catatan rasa maksimal 240 karakter."),
    description: z
      .string()
      .trim()
      .min(10, "Deskripsi produk minimal 10 karakter.")
      .max(5000, "Deskripsi produk maksimal 5000 karakter."),
    grindOptions: z
      .array(z.enum(GRIND_OPTIONS))
      .min(1, "Pilih minimal satu opsi gilingan.")
      .transform((items): GrindOption[] => Array.from(new Set(items))),
    shopeeUrl: z
      .string()
      .trim()
      .min(1, "URL Shopee wajib diisi.")
      .refine(
        (val) => isValidMarketplaceUrl(val, "shopee"),
        "URL Shopee harus berupa tautan https:// shopee.co.id atau shp.ee yang valid.",
      ),
    tokopediaUrl: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) => (!val || val.length === 0 ? null : val))
      .refine(
        (val) => val === null || isValidMarketplaceUrl(val, "tokopedia"),
        "URL Tokopedia harus berupa tautan https:// tokopedia.com atau tokopedia.link yang valid.",
      ),
    sizes: z
      .array(productSizeInputSchema)
      .length(3, "Daftar ukuran harus mencakup 100gr, 500gr, dan 1000gr."),
    images: z
      .array(productImageInputSchema)
      .min(1, "Minimal satu gambar produk wajib ditambahkan."),
    isFeatured: z.boolean().default(false),
    isActive: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    const effectiveSlug = data.slug
      ? slugifyProductName(data.slug)
      : slugifyProductName(data.name);

    if (
      effectiveSlug.length < 2 ||
      effectiveSlug.length > 140 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(effectiveSlug)
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["slug"],
        message:
          "Slug harus terdiri dari huruf kecil, angka, dan tanda hubung (2–140 karakter).",
      });
    }

    const sizeSet = new Set(data.sizes.map((item) => item.size));
    const hasAllSizes = COFFEE_SIZE_ORDER.every((size) => sizeSet.has(size));
    if (!hasAllSizes || sizeSet.size !== COFFEE_SIZE_ORDER.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sizes"],
        message: "Ukuran harus lengkap mencakup 100gr, 500gr, dan 1000gr.",
      });
    }

    if (!data.sizes.some((item) => item.isAvailable)) {
      ctx.addIssue({
        code: "custom",
        path: ["sizes"],
        message: "Minimal satu ukuran kemasan harus tersedia.",
      });
    }
  })
  .transform((data) => {
    const resolvedSlug = data.slug
      ? slugifyProductName(data.slug)
      : slugifyProductName(data.name);

    const sortedImages = [...data.images].sort(
      (a, b) => a.sortOrder - b.sortOrder,
    );
    const primaryIdx = sortedImages.findIndex((img) => img.isPrimary);
    const resolvedPrimaryIdx = primaryIdx === -1 ? 0 : primaryIdx;

    const normalizedImages = sortedImages.map((img, idx) => ({
      url: img.url,
      publicId: img.publicId ?? null,
      altText: img.altText,
      sortOrder: idx,
      isPrimary: idx === resolvedPrimaryIdx,
    }));

    const orderIdx = new Map(COFFEE_SIZE_ORDER.map((s, idx) => [s, idx]));
    const normalizedSizes = [...data.sizes].sort(
      (a, b) => (orderIdx.get(a.size) ?? 99) - (orderIdx.get(b.size) ?? 99),
    );

    return {
      ...data,
      slug: resolvedSlug,
      images: normalizedImages,
      sizes: normalizedSizes,
    };
  });

export const updateProductSchema = productPayloadSchema.and(
  z.object({
    id: z.string().trim().min(1, "ID produk wajib diisi."),
  }),
);

export const toggleProductStatusSchema = z.object({
  id: z.string().trim().min(1, "ID produk wajib diisi."),
  field: z.enum(["isActive", "isFeatured"]),
  value: z.boolean(),
});

export const MAX_BULK_BATCH_SIZE = 50;
export const DESTRUCTIVE_CONFIRMATION_WORD = "HAPUS";

export const destructiveConfirmationSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === DESTRUCTIVE_CONFIRMATION_WORD,
    "Ketik HAPUS dengan huruf kapital untuk mengonfirmasi penghapusan permanen.",
  );

const bulkIdsSchema = z
  .array(z.string().trim().min(1, "ID tidak valid.").max(64))
  .min(1, "Pilih minimal satu item.")
  .max(
    MAX_BULK_BATCH_SIZE,
    `Maksimal ${MAX_BULK_BATCH_SIZE} item per aksi massal.`,
  )
  .refine(
    (items) => new Set(items).size === items.length,
    "Daftar ID tidak boleh mengandung duplikat.",
  );

export const deleteProductSchema = z.object({
  id: z.string().trim().min(1, "ID produk wajib diisi."),
});

export const bulkToggleProductsSchema = z.object({
  ids: bulkIdsSchema,
  field: z.enum(["isActive", "isFeatured"]),
  value: z.boolean(),
});

export const bulkDeleteProductsSchema = z.object({
  ids: bulkIdsSchema,
  confirmationText: destructiveConfirmationSchema,
});

export const duplicateProductSchema = z.object({
  id: z.string().trim().min(1, "ID produk wajib diisi.").max(64),
});

export const reorderProductImagesSchema = z.object({
  productId: z.string().trim().min(1, "ID produk wajib diisi.").max(64),
  orderedImageIds: z
    .array(z.string().trim().min(1, "ID gambar tidak valid.").max(64))
    .min(1, "Minimal satu gambar wajib disertakan.")
    .max(20, "Maksimal 20 gambar per produk.")
    .refine(
      (items) => new Set(items).size === items.length,
      "Urutan ID gambar tidak boleh mengandung duplikat.",
    ),
  primaryImageId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null)),
});

export type ProductFormInput = z.input<typeof productPayloadSchema>;
export type ParsedProductInput = z.output<typeof productPayloadSchema>;
export type UpdateProductFormInput = z.input<typeof updateProductSchema>;
export type ToggleProductStatusInput = z.infer<
  typeof toggleProductStatusSchema
>;
export type DeleteProductInput = z.infer<typeof deleteProductSchema>;
export type BulkToggleProductsInput = z.infer<typeof bulkToggleProductsSchema>;
export type BulkDeleteProductsInput = z.infer<typeof bulkDeleteProductsSchema>;
export type DuplicateProductInput = z.infer<typeof duplicateProductSchema>;
export type ReorderProductImagesInput = z.input<
  typeof reorderProductImagesSchema
>;
