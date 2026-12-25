"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { AuditCategory, AuditStatus, Prisma } from "@/generated/prisma/client";
import { extractRequestContext, writeAdminAuditLog } from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import { notifyStorefrontRevalidate } from "@/lib/revalidate-storefront";
import { deleteProductImage } from "@/lib/storage";
import {
  deleteProductSchema,
  productPayloadSchema,
  toggleProductStatusSchema,
  updateProductSchema,
  type DeleteProductInput,
  type ProductFormInput,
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

    if (result.removedPublicIds.length > 0) {
      const actor = { userId: auth.admin.id, email: auth.admin.email };
      await Promise.allSettled(
        result.removedPublicIds.map(async (publicId) => {
          const deletedOk = await deleteProductImage(publicId, actor);
          if (deletedOk) {
            await writeAdminAuditLog({
              actorUserId: auth.admin.id,
              actorEmail: auth.admin.email,
              action: "MEDIA_DELETED",
              category: AuditCategory.MEDIA,
              status: AuditStatus.SUCCESS,
              targetType: "media",
              targetId: publicId,
              metadata: { publicId },
            });
          }
        }),
      );
    }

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
        removedImagesCount: result.removedPublicIds.length,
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

    if (deleted.publicIds.length > 0) {
      const actor = { userId: auth.admin.id, email: auth.admin.email };
      await Promise.allSettled(
        deleted.publicIds.map(async (publicId) => {
          const deletedOk = await deleteProductImage(publicId, actor);
          if (deletedOk) {
            await writeAdminAuditLog({
              actorUserId: auth.admin.id,
              actorEmail: auth.admin.email,
              action: "MEDIA_DELETED",
              category: AuditCategory.MEDIA,
              status: AuditStatus.SUCCESS,
              targetType: "media",
              targetId: publicId,
              metadata: { publicId },
            });
          }
        }),
      );
    }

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
        deletedImagesCount: deleted.publicIds.length,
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
