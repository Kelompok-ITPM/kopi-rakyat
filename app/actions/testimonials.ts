"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

function invalidateTestimonialCaches(): void {
  revalidateTag("testimonials", { expire: 0 });
  revalidatePath("/id");
  revalidatePath("/en");
  revalidatePath("/id/review");
  revalidatePath("/en/review");
  revalidatePath("/admin");
  revalidatePath("/admin/review");
}

async function verifyLinkedProductExists(productId: string | null): Promise<boolean> {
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
      select: { id: true },
    });

    invalidateTestimonialCaches();
    return { ok: true, data: created };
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
      select: { id: true },
    });

    invalidateTestimonialCaches();
    return { ok: true, data: updated };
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
      select: { id: true, isPublished: true },
    });

    invalidateTestimonialCaches();
    return { ok: true, data: updated };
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
      select: { id: true },
    });

    invalidateTestimonialCaches();
    return { ok: true, data: deleted };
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
