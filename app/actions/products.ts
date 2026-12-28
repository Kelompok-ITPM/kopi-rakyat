"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { AuditCategory, AuditStatus, Prisma } from "@/generated/prisma/client";
import {
  buildCappedIdsMetadata,
  extractRequestContext,
  writeAdminAuditLog,
} from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import { notifyStorefrontRevalidate } from "@/lib/revalidate-storefront";
import { deleteUnusedCloudinaryImages } from "@/lib/storage";
import {
  bulkDeleteProductsSchema,
  bulkToggleProductsSchema,
  deleteProductSchema,
  DESTRUCTIVE_CONFIRMATION_WORD,
  duplicateProductSchema,
  productPayloadSchema,
  reorderProductImagesSchema,
  toggleProductStatusSchema,
  updateProductSchema,
  type BulkDeleteProductsInput,
  type BulkToggleProductsInput,
  type DeleteProductInput,
  type DuplicateProductInput,
  type ProductFormInput,
  type ReorderProductImagesInput,
  type ToggleProductStatusInput,
  type UpdateProductFormInput,
} from "@/lib/validators/product";

export type ProductActionResult<T = { id: string; slug: string }> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

function mapZodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const flattened = z.flattenError(error);
  const result: Record<string, string[]> = {};

  for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }

  return result;
}

async function invalidateProductCaches(
  ...slugs: Array<string | undefined>
): Promise<void> {
  revalidateTag("products", { expire: 0 });
  revalidatePath("/id");
  revalidatePath("/en");
  revalidatePath("/id/katalog");
  revalidatePath("/en/katalog");
  revalidatePath("/admin");
  revalidatePath("/admin/product");

  const uniqueSlugs = Array.from(
    new Set(
      slugs.map((s) => s?.trim()).filter((s): s is string => Boolean(s)),
    ),
  );

  for (const slug of uniqueSlugs) {
    revalidateTag(`product:${slug}`, { expire: 0 });
    revalidatePath(`/id/produk/${slug}`);
    revalidatePath(`/en/produk/${slug}`);
  }

  await notifyStorefrontRevalidate({
    scope: "products",
    ...(uniqueSlugs.length > 0 ? { slugs: uniqueSlugs } : {}),
  });
}

export async function createProductAction(
  input: ProductFormInput,
): Promise<ProductActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_mutation",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = productPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali data produk yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;

  try {
    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          slug: data.slug,
          name: data.name,
          category: data.category,
          origin: data.origin,
          roastLevel: data.roastLevel,
          notes: data.notes,
          description: data.description,
          grindOptions: data.grindOptions,
          shopeeUrl: data.shopeeUrl,
          tokopediaUrl: data.tokopediaUrl,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
          sizes: {
            create: data.sizes.map((size) => ({
              size: size.size,
              price: size.price,
              isAvailable: size.isAvailable,
            })),
          },
          images: {
            create: data.images.map((image) => ({
              url: image.url,
              publicId: image.publicId,
              altText: image.altText,
              sortOrder: image.sortOrder,
              isPrimary: image.isPrimary,
            })),
          },
        },
        select: { id: true, slug: true },
      });

      return product;
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_CREATED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: created.id,
      metadata: {
        slug: created.slug,
        category: data.category,
        imageCount: data.images.length,
      },
    });

    await invalidateProductCaches(created.slug);
    return { ok: true, data: created };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        error: "Slug sudah digunakan.",
        fieldErrors: { slug: ["Slug sudah digunakan."] },
      };
    }

    console.error("[createProductAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan produk baru. Silakan coba lagi.",
    };
  }
}

export async function updateProductAction(
  input: UpdateProductFormInput,
): Promise<ProductActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_mutation",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = updateProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali data produk yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id: data.id },
        select: {
          id: true,
          slug: true,
          images: {
            select: { publicId: true },
          },
        },
      });

      if (!existing) {
        return null;
      }

      const incomingPublicIds = new Set(
        data.images
          .map((img) => img.publicId)
          .filter((pid): pid is string => Boolean(pid)),
      );

      const removedPublicIds = existing.images
        .map((img) => img.publicId)
        .filter(
          (pid): pid is string =>
            typeof pid === "string" &&
            pid.length > 0 &&
            !incomingPublicIds.has(pid),
        );

      const updated = await tx.product.update({
        where: { id: data.id },
        data: {
          slug: data.slug,
          name: data.name,
          category: data.category,
          origin: data.origin,
          roastLevel: data.roastLevel,
          notes: data.notes,
          description: data.description,
          grindOptions: data.grindOptions,
          shopeeUrl: data.shopeeUrl,
          tokopediaUrl: data.tokopediaUrl,
          isFeatured: data.isFeatured,
          isActive: data.isActive,
        },
        select: { id: true, slug: true },
      });

      for (const size of data.sizes) {
        await tx.productSize.upsert({
          where: {
            productId_size: {
              productId: data.id,
              size: size.size,
            },
          },
          update: {
            price: size.price,
            isAvailable: size.isAvailable,
          },
          create: {
            productId: data.id,
            size: size.size,
            price: size.price,
            isAvailable: size.isAvailable,
          },
        });
      }

      await tx.productImage.deleteMany({
        where: { productId: data.id },
      });

      await tx.productImage.createMany({
        data: data.images.map((image) => ({
          productId: data.id,
          url: image.url,
          publicId: image.publicId,
          altText: image.altText,
          sortOrder: image.sortOrder,
          isPrimary: image.isPrimary,
        })),
      });

      return {
        oldSlug: existing.slug,
        updated,
        removedPublicIds,
      };
    });

    if (!result) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    const cleanup =
      result.removedPublicIds.length > 0
        ? await deleteUnusedCloudinaryImages(result.removedPublicIds, {
            userId: auth.admin.id,
            email: auth.admin.email,
          })
        : {
            deletedCount: 0,
            retainedSharedCount: 0,
            failedCount: 0,
            deletedPublicIds: [],
          };

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_UPDATED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: result.updated.id,
      metadata: {
        slug: result.updated.slug,
        previousSlug: result.oldSlug,
        removedImagesCount: cleanup.deletedCount,
        retainedSharedImagesCount: cleanup.retainedSharedCount,
      },
    });

    await invalidateProductCaches(result.oldSlug, result.updated.slug);
    return { ok: true, data: result.updated };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return {
        ok: false,
        error: "Slug sudah digunakan.",
        fieldErrors: { slug: ["Slug sudah digunakan."] },
      };
    }

    console.error("[updateProductAction] Error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui produk. Silakan coba lagi.",
    };
  }
}

export async function toggleProductStatusAction(
  input: ToggleProductStatusInput,
): Promise<
  ProductActionResult<{
    id: string;
    slug: string;
    isActive: boolean;
    isFeatured: boolean;
  }>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_toggle",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_toggle",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = toggleProductStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Parameter pembaruan status produk tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const { id, field, value } = parsed.data;

  try {
    const updated = await prisma.product.update({
      where: { id },
      data: field === "isActive" ? { isActive: value } : { isFeatured: value },
      select: {
        id: true,
        slug: true,
        isActive: true,
        isFeatured: true,
      },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_STATUS_TOGGLED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: updated.id,
      metadata: {
        field,
        value,
        slug: updated.slug,
      },
    });

    await invalidateProductCaches(updated.slug);
    return { ok: true, data: updated };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    console.error("[toggleProductStatusAction] Error:", error);
    return {
      ok: false,
      error: "Gagal mengubah status produk. Silakan coba lagi.",
    };
  }
}

export async function deleteProductAction(
  input: DeleteProductInput,
): Promise<ProductActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_mutation",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = deleteProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "ID produk tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findUnique({
        where: { id: parsed.data.id },
        select: {
          id: true,
          slug: true,
          images: {
            select: { publicId: true },
          },
        },
      });

      if (!existing) {
        return null;
      }

      await tx.product.delete({
        where: { id: existing.id },
      });

      return {
        id: existing.id,
        slug: existing.slug,
        publicIds: existing.images
          .map((img) => img.publicId)
          .filter((pid): pid is string => Boolean(pid)),
      };
    });

    if (!deleted) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    const cleanup =
      deleted.publicIds.length > 0
        ? await deleteUnusedCloudinaryImages(deleted.publicIds, {
            userId: auth.admin.id,
            email: auth.admin.email,
          })
        : {
            deletedCount: 0,
            retainedSharedCount: 0,
            failedCount: 0,
            deletedPublicIds: [],
          };

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_DELETED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: deleted.id,
      metadata: {
        slug: deleted.slug,
        deletedImagesCount: cleanup.deletedCount,
        retainedSharedImagesCount: cleanup.retainedSharedCount,
      },
    });

    await invalidateProductCaches(deleted.slug);
    return { ok: true, data: { id: deleted.id, slug: deleted.slug } };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    console.error("[deleteProductAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menghapus produk. Silakan coba lagi.",
    };
  }
}

export async function bulkToggleProductsAction(
  input: BulkToggleProductsInput,
): Promise<
  ProductActionResult<{
    affectedCount: number;
    slugs: string[];
  }>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_bulk",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product_batch",
      metadata: {
        limitAction: "product_bulk",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = bulkToggleProductsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Parameter aksi massal produk tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const { ids, field, value } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findMany({
        where: { id: { in: ids } },
        select: { id: true, slug: true },
      });

      if (existing.length === 0) {
        return { affectedIds: [] as string[], slugs: [] as string[] };
      }

      const existingIds = existing.map((item) => item.id);
      await tx.product.updateMany({
        where: { id: { in: existingIds } },
        data:
          field === "isActive" ? { isActive: value } : { isFeatured: value },
      });

      return {
        affectedIds: existingIds,
        slugs: existing.map((item) => item.slug),
      };
    });

    if (result.affectedIds.length === 0) {
      return { ok: false, error: "Produk yang dipilih tidak ditemukan." };
    }

    const capped = buildCappedIdsMetadata(result.affectedIds);
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_BULK_TOGGLED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product_batch",
      targetId: null,
      metadata: {
        field,
        value,
        requestedCount: ids.length,
        affectedCount: result.affectedIds.length,
        count: capped.count,
        sampleIds: capped.sampleIds,
        truncated: capped.truncated,
      },
    });

    await invalidateProductCaches(...result.slugs);
    return {
      ok: true,
      data: {
        affectedCount: result.affectedIds.length,
        slugs: result.slugs,
      },
    };
  } catch (error) {
    console.error("[bulkToggleProductsAction] Error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui status produk secara massal.",
    };
  }
}

export async function bulkDeleteProductsAction(
  input: BulkDeleteProductsInput,
): Promise<
  ProductActionResult<{
    deletedCount: number;
    deletedImagesCount: number;
    retainedSharedImagesCount: number;
  }>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_bulk",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product_batch",
      metadata: {
        limitAction: "product_bulk",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const rawConfirm =
    typeof input?.confirmationText === "string"
      ? input.confirmationText.trim()
      : "";
  if (rawConfirm !== DESTRUCTIVE_CONFIRMATION_WORD) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_DESTRUCTIVE_CONFIRMATION_FAILED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product_batch",
      targetId: null,
      metadata: {
        attemptedAction: "bulkDeleteProductsAction",
        batchSize: Array.isArray(input?.ids) ? input.ids.length : 0,
      },
    });
  }

  const parsed = bulkDeleteProductsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Konfirmasi atau daftar produk yang dipilih tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const { ids } = parsed.data;

  try {
    const deleted = await prisma.$transaction(async (tx) => {
      const existing = await tx.product.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          slug: true,
          images: {
            select: { publicId: true },
          },
        },
      });

      if (existing.length === 0) {
        return null;
      }

      const existingIds = existing.map((item) => item.id);
      await tx.product.deleteMany({
        where: { id: { in: existingIds } },
      });

      const publicIds = existing.flatMap((item) =>
        item.images
          .map((img) => img.publicId)
          .filter((pid): pid is string => Boolean(pid)),
      );

      return {
        deletedIds: existingIds,
        slugs: existing.map((item) => item.slug),
        publicIds,
      };
    });

    if (!deleted) {
      return { ok: false, error: "Produk yang dipilih tidak ditemukan." };
    }

    const cleanup =
      deleted.publicIds.length > 0
        ? await deleteUnusedCloudinaryImages(deleted.publicIds, {
            userId: auth.admin.id,
            email: auth.admin.email,
          })
        : {
            deletedCount: 0,
            retainedSharedCount: 0,
            failedCount: 0,
            deletedPublicIds: [],
          };

    const capped = buildCappedIdsMetadata(deleted.deletedIds);
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_BULK_DELETED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product_batch",
      targetId: null,
      metadata: {
        requestedCount: ids.length,
        deletedCount: deleted.deletedIds.length,
        deletedImagesCount: cleanup.deletedCount,
        retainedSharedImagesCount: cleanup.retainedSharedCount,
        count: capped.count,
        sampleIds: capped.sampleIds,
        truncated: capped.truncated,
      },
    });

    await invalidateProductCaches(...deleted.slugs);
    return {
      ok: true,
      data: {
        deletedCount: deleted.deletedIds.length,
        deletedImagesCount: cleanup.deletedCount,
        retainedSharedImagesCount: cleanup.retainedSharedCount,
      },
    };
  } catch (error) {
    console.error("[bulkDeleteProductsAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menghapus produk secara massal. Silakan coba lagi.",
    };
  }
}

export async function duplicateProductAction(
  input: DuplicateProductInput,
): Promise<ProductActionResult<{ id: string; slug: string; name: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_duplicate",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_duplicate",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = duplicateProductSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "ID produk tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  try {
    const cloned = await prisma.$transaction(async (tx) => {
      const source = await tx.product.findUnique({
        where: { id: parsed.data.id },
        select: {
          id: true,
          slug: true,
          name: true,
          category: true,
          origin: true,
          roastLevel: true,
          notes: true,
          description: true,
          grindOptions: true,
          shopeeUrl: true,
          tokopediaUrl: true,
          sizes: {
            select: {
              size: true,
              price: true,
              isAvailable: true,
            },
          },
          images: {
            orderBy: [{ sortOrder: "asc" }],
            select: {
              url: true,
              publicId: true,
              altText: true,
              sortOrder: true,
              isPrimary: true,
            },
          },
        },
      });

      if (!source) {
        return null;
      }

      const trimmedBase = source.slug.replace(/-+$/g, "").slice(0, 124);
      const baseCandidate = `${trimmedBase}-salinan`;

      const existingSlugs = new Set(
        (
          await tx.product.findMany({
            where: {
              slug: { startsWith: baseCandidate },
            },
            select: { slug: true },
          })
        ).map((row) => row.slug),
      );

      let uniqueSlug = baseCandidate;
      if (existingSlugs.has(uniqueSlug)) {
        let found = false;
        for (let counter = 2; counter <= 50; counter += 1) {
          const candidate = `${baseCandidate}-${counter}`;
          if (!existingSlugs.has(candidate)) {
            uniqueSlug = candidate;
            found = true;
            break;
          }
        }
        if (!found) {
          const suffix = randomBytes(2).toString("hex");
          uniqueSlug = `${trimmedBase.slice(0, 118)}-salinan-${suffix}`;
        }
      }

      const suffixLabel = " (Salinan)";
      const maxBaseNameLength = 120 - suffixLabel.length;
      const clonedName = `${source.name.slice(0, maxBaseNameLength).trimEnd()}${suffixLabel}`;

      const created = await tx.product.create({
        data: {
          slug: uniqueSlug,
          name: clonedName,
          category: source.category,
          origin: source.origin,
          roastLevel: source.roastLevel,
          notes: source.notes,
          description: source.description,
          grindOptions: source.grindOptions as Prisma.InputJsonValue,
          shopeeUrl: source.shopeeUrl,
          tokopediaUrl: source.tokopediaUrl,
          // Wajib draft nonaktif & tidak featured
          isActive: false,
          isFeatured: false,
          sizes: {
            create: source.sizes.map((size) => ({
              size: size.size,
              price: size.price,
              isAvailable: size.isAvailable,
            })),
          },
          images: {
            create: source.images.map((image, idx) => ({
              url: image.url,
              publicId: image.publicId,
              altText: image.altText,
              sortOrder: idx,
              isPrimary: image.isPrimary,
            })),
          },
        },
        select: {
          id: true,
          slug: true,
          name: true,
        },
      });

      return {
        sourceId: source.id,
        sourceSlug: source.slug,
        imageCount: source.images.length,
        created,
      };
    });

    if (!cloned) {
      return { ok: false, error: "Produk sumber tidak ditemukan." };
    }

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_DUPLICATED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: cloned.created.id,
      metadata: {
        sourceProductId: cloned.sourceId,
        sourceSlug: cloned.sourceSlug,
        clonedSlug: cloned.created.slug,
        imageCount: cloned.imageCount,
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/product");

    return { ok: true, data: cloned.created };
  } catch (error) {
    console.error("[duplicateProductAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menduplikasi produk. Silakan coba lagi.",
    };
  }
}

export async function reorderProductImagesAction(
  input: ReorderProductImagesInput,
): Promise<
  ProductActionResult<{
    productId: string;
    slug: string;
    primaryImageId: string;
  }>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "product_reorder",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "product",
      metadata: {
        limitAction: "product_reorder",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = reorderProductImagesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Parameter urutan gambar produk tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const { productId, orderedImageIds, primaryImageId } = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          slug: true,
          images: {
            select: {
              id: true,
              isPrimary: true,
            },
          },
        },
      });

      if (!product) {
        return { status: "not_found" as const };
      }

      // Anti-IDOR: wajib kesetaraan himpunan eksak 1:1 terhadap seluruh gambar milik productId
      const existingIds = new Set(product.images.map((img) => img.id));
      const orderedSet = new Set(orderedImageIds);
      const isExactMatch =
        existingIds.size === orderedSet.size &&
        orderedImageIds.every((id) => existingIds.has(id));

      if (!isExactMatch) {
        return { status: "mismatch" as const };
      }

      if (primaryImageId && !existingIds.has(primaryImageId)) {
        return { status: "mismatch" as const };
      }

      const existingPrimary = product.images.find((img) => img.isPrimary)?.id;
      const resolvedPrimaryId =
        primaryImageId ??
        (existingPrimary && existingIds.has(existingPrimary)
          ? existingPrimary
          : orderedImageIds[0]);

      for (const [index, imageId] of orderedImageIds.entries()) {
        await tx.productImage.update({
          where: { id: imageId },
          data: {
            sortOrder: index,
            isPrimary: imageId === resolvedPrimaryId,
          },
        });
      }

      return {
        status: "ok" as const,
        slug: product.slug,
        resolvedPrimaryId,
      };
    });

    if (result.status === "not_found") {
      return { ok: false, error: "Produk tidak ditemukan." };
    }

    if (result.status === "mismatch") {
      return {
        ok: false,
        error: "Daftar ID gambar tidak cocok dengan galeri produk yang dipilih.",
      };
    }

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "PRODUCT_IMAGES_REORDERED",
      category: AuditCategory.PRODUCT,
      status: AuditStatus.SUCCESS,
      targetType: "product",
      targetId: productId,
      metadata: {
        imageCount: orderedImageIds.length,
        primaryImageId: result.resolvedPrimaryId,
      },
    });

    await invalidateProductCaches(result.slug);
    return {
      ok: true,
      data: {
        productId,
        slug: result.slug,
        primaryImageId: result.resolvedPrimaryId,
      },
    };
  } catch (error) {
    console.error("[reorderProductImagesAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan urutan gambar produk. Silakan coba lagi.",
    };
  }
}
