"use server";

import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { extractRequestContext, writeAdminAuditLog } from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import {
  StorageError,
  uploadProductImage,
  validateExternalImageUrl,
} from "@/lib/storage";

export type UploadImageActionResult =
  | {
      ok: true;
      data: {
        url: string;
        publicId: string | null;
      };
    }
  | {
      ok: false;
      error: string;
    };

export async function uploadImageAction(
  formData: FormData,
): Promise<UploadImageActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "upload_image",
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
      targetType: "media_upload",
      metadata: {
        limitAction: "upload_image",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const fileEntry = formData.get("file");
  const externalUrlEntry = formData.get("externalUrl");

  try {
    if (fileEntry instanceof File && fileEntry.size > 0) {
      const uploaded = await uploadProductImage(fileEntry, {
        userId: auth.admin.id,
        email: auth.admin.email,
      });

      await writeAdminAuditLog({
        actorUserId: auth.admin.id,
        actorEmail: auth.admin.email,
        action: "MEDIA_UPLOADED",
        category: AuditCategory.MEDIA,
        status: AuditStatus.SUCCESS,
        targetType: "media",
        targetId: uploaded.publicId,
        metadata: {
          detectedMime: uploaded.detectedMime,
          sizeBytes: uploaded.sizeBytes,
          publicId: uploaded.publicId,
        },
      });

      return {
        ok: true,
        data: {
          url: uploaded.url,
          publicId: uploaded.publicId,
        },
      };
    }

    if (typeof externalUrlEntry === "string" && externalUrlEntry.trim()) {
      const validatedUrl = validateExternalImageUrl(externalUrlEntry);
      const host = new URL(validatedUrl).hostname.toLowerCase();

      await writeAdminAuditLog({
        actorUserId: auth.admin.id,
        actorEmail: auth.admin.email,
        action: "MEDIA_EXTERNAL_URL_VALIDATED",
        category: AuditCategory.MEDIA,
        status: AuditStatus.SUCCESS,
        targetType: "media",
        targetId: host,
        metadata: { host },
      });

      return {
        ok: true,
        data: {
          url: validatedUrl,
          publicId: null,
        },
      };
    }

    return {
      ok: false,
      error: "Pilih file gambar atau masukkan URL gambar HTTPS yang valid.",
    };
  } catch (error) {
    if (error instanceof StorageError) {
      return { ok: false, error: error.message };
    }

    console.error("[uploadImageAction] Unexpected upload error:", error);
    return {
      ok: false,
      error: "Gagal memproses gambar. Silakan coba lagi.",
    };
  }
}
