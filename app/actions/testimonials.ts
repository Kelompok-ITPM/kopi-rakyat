"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { AuditCategory, AuditStatus, Prisma } from "@/generated/prisma/client";
import { extractRequestContext, writeAdminAuditLog } from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import { notifyStorefrontRevalidate } from "@/lib/revalidate-storefront";
import {
  deleteTestimonialSchema,
  testimonialPayloadSchema,
  toggleTestimonialPublishSchema,
  updateTestimonialSchema,
  type DeleteTestimonialInput,
  type TestimonialFormInput,
  type ToggleTestimonialPublishInput,
  type UpdateTestimonialFormInput,
} from "@/lib/validators/testimonial";

export type TestimonialActionResult<T = { id: string }> =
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

async function invalidateTestimonialCaches(
  ...productIds: Array<string | null | undefined>
): Promise<void> {
  revalidateTag("testimonials", { expire: 0 });
  revalidatePath("/id");
  revalidatePath("/en");
  revalidatePath("/id/review");
  revalidatePath("/en/review");
  revalidatePath("/admin");
  revalidatePath("/admin/review");

  const uniqueProductIds = Array.from(
    new Set(
      productIds
        .map((id) => id?.trim())
        .filter((id): id is string => Boolean(id)),
    ),
  );

  for (const productId of uniqueProductIds) {
    revalidateTag(`product-testimonials:${productId}`, { expire: 0 });
  }

  await notifyStorefrontRevalidate({
    scope: "testimonials",
    ...(uniqueProductIds.length > 0 ? { productIds: uniqueProductIds } : {}),
  });
}

async function verifyLinkedProductExists(
  productId: string | null,
): Promise<boolean> {
  if (!productId) {
    return true;
  }

  const found = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true },
  });

  return Boolean(found);
}

export async function createTestimonialAction(
  input: TestimonialFormInput,
): Promise<TestimonialActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "testimonial_mutation",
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
      targetType: "testimonial",
      metadata: {
        limitAction: "testimonial_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = testimonialPayloadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali data testimoni yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;

  try {
    const productExists = await verifyLinkedProductExists(data.productId);
    if (!productExists) {
      return {
        ok: false,
        error: "Produk terkait tidak ditemukan.",
        fieldErrors: { productId: ["Produk yang dipilih tidak ditemukan."] },
      };
    }

    const created = await prisma.testimonial.create({
      data: {
        authorName: data.authorName,
        source: data.source,
        rating: data.rating,
        content: data.content,
        productId: data.productId,
        isPublished: data.isPublished,
      },
      select: { id: true, productId: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "TESTIMONIAL_CREATED",
      category: AuditCategory.TESTIMONIAL,
      status: AuditStatus.SUCCESS,
      targetType: "testimonial",
      targetId: created.id,
      metadata: {
        source: data.source,
        rating: data.rating,
        isPublished: data.isPublished,
      },
    });

    await invalidateTestimonialCaches(created.productId);
    return { ok: true, data: { id: created.id } };
  } catch (error) {
    console.error("[createTestimonialAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan testimoni baru. Silakan coba lagi.",
    };
  }
}

export async function updateTestimonialAction(
  input: UpdateTestimonialFormInput,
): Promise<TestimonialActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "testimonial_mutation",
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
      targetType: "testimonial",
      metadata: {
        limitAction: "testimonial_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = updateTestimonialSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Periksa kembali data testimoni yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;

  try {
    const productExists = await verifyLinkedProductExists(data.productId);
    if (!productExists) {
      return {
        ok: false,
        error: "Produk terkait tidak ditemukan.",
        fieldErrors: { productId: ["Produk yang dipilih tidak ditemukan."] },
      };
    }

    const existing = await prisma.testimonial.findUnique({
      where: { id: data.id },
      select: { id: true, productId: true },
    });

    if (!existing) {
      return { ok: false, error: "Testimoni tidak ditemukan." };
    }

    const updated = await prisma.testimonial.update({
      where: { id: data.id },
      data: {
        authorName: data.authorName,
        source: data.source,
        rating: data.rating,
        content: data.content,
        productId: data.productId,
        isPublished: data.isPublished,
      },
      select: { id: true, productId: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "TESTIMONIAL_UPDATED",
      category: AuditCategory.TESTIMONIAL,
      status: AuditStatus.SUCCESS,
      targetType: "testimonial",
      targetId: updated.id,
      metadata: {
        source: data.source,
        rating: data.rating,
        isPublished: data.isPublished,
      },
    });

    await invalidateTestimonialCaches(existing.productId, updated.productId);
    return { ok: true, data: { id: updated.id } };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, error: "Testimoni tidak ditemukan." };
    }

    console.error("[updateTestimonialAction] Error:", error);
    return {
      ok: false,
      error: "Gagal memperbarui testimoni. Silakan coba lagi.",
    };
  }
}

export async function toggleTestimonialPublishAction(
  input: ToggleTestimonialPublishInput,
): Promise<TestimonialActionResult<{ id: string; isPublished: boolean }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "testimonial_mutation",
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
      targetType: "testimonial",
      metadata: {
        limitAction: "testimonial_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = toggleTestimonialPublishSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Parameter publikasi testimoni tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  try {
    const updated = await prisma.testimonial.update({
      where: { id: parsed.data.id },
      data: { isPublished: parsed.data.isPublished },
      select: { id: true, isPublished: true, productId: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "TESTIMONIAL_PUBLISH_TOGGLED",
      category: AuditCategory.TESTIMONIAL,
      status: AuditStatus.SUCCESS,
      targetType: "testimonial",
      targetId: updated.id,
      metadata: { isPublished: updated.isPublished },
    });

    await invalidateTestimonialCaches(updated.productId);
    return {
      ok: true,
      data: { id: updated.id, isPublished: updated.isPublished },
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, error: "Testimoni tidak ditemukan." };
    }

    console.error("[toggleTestimonialPublishAction] Error:", error);
    return {
      ok: false,
      error: "Gagal mengubah status publikasi testimoni.",
    };
  }
}

export async function deleteTestimonialAction(
  input: DeleteTestimonialInput,
): Promise<TestimonialActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "testimonial_mutation",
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
      targetType: "testimonial",
      metadata: {
        limitAction: "testimonial_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = deleteTestimonialSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "ID testimoni tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  try {
    const deleted = await prisma.testimonial.delete({
      where: { id: parsed.data.id },
      select: { id: true, productId: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "TESTIMONIAL_DELETED",
      category: AuditCategory.TESTIMONIAL,
      status: AuditStatus.SUCCESS,
      targetType: "testimonial",
      targetId: deleted.id,
      metadata: {},
    });

    await invalidateTestimonialCaches(deleted.productId);
    return { ok: true, data: { id: deleted.id } };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return { ok: false, error: "Testimoni tidak ditemukan." };
    }

    console.error("[deleteTestimonialAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menghapus testimoni. Silakan coba lagi.",
    };
  }
}
