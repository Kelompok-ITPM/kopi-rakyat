import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { writeAdminAuditLog } from "@/lib/audit";
import { MAX_IMAGE_FILE_SIZE_BYTES } from "@/lib/constants";
import {
  isValidCloudinaryPublicId,
  validateProductImageUrl,
} from "@/lib/validators/image-url";

const cloudinaryEnvSchema = z.object({
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_CLOUD_NAME belum diatur di .env."),
  CLOUDINARY_API_KEY: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_KEY belum diatur di .env."),
  CLOUDINARY_API_SECRET: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_SECRET belum diatur di .env."),
});

const EXPLICITLY_DANGEROUS_MIMES = new Set([
  "image/svg+xml",
  "text/html",
  "application/javascript",
  "text/javascript",
  "application/xml",
  "text/xml",
  "application/xhtml+xml",
]);

const ALLOWED_DETECTED_IMAGE_MIMES = new Set([
  "image/avif",
  "image/webp",
  "image/jpeg",
  "image/png",
]);

const POLYGLOT_MARKUP_REGEX =
  /<\s*(svg|html|script|iframe|!doctype|\?xml)\b/i;

export interface StorageAuditActor {
  userId?: string | null;
  email?: string | null;
}

export interface ValidatedUploadBuffer {
  buffer: Buffer;
  detectedMime: string;
  sizeBytes: number;
}

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

function configureCloudinary(): void {
  const parsed = cloudinaryEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new StorageError(
      "Konfigurasi Cloudinary belum lengkap di .env. Gunakan URL gambar HTTPS yang diizinkan atau lengkapi kredensial Cloudinary.",
    );
  }

  cloudinary.config({
    cloud_name: parsed.data.CLOUDINARY_CLOUD_NAME,
    api_key: parsed.data.CLOUDINARY_API_KEY,
    api_secret: parsed.data.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export function validateExternalImageUrl(rawUrl: string): string {
  const result = validateProductImageUrl(rawUrl, { allowLocalBundled: false });
  if (!result.ok) {
    throw new StorageError(result.error);
  }
  return result.url;
}

export async function validateUploadImageFile(
  file: File,
  actor?: StorageAuditActor,
): Promise<ValidatedUploadBuffer> {
  if (!(file instanceof File) || file.size <= 0) {
    throw new StorageError("File gambar wajib dipilih.");
  }

  const declaredMime = (file.type || "unknown").toLowerCase().trim();

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_UPLOAD_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_upload",
      metadata: {
        declaredMime,
        detectedMime: "oversized",
        sizeBytes: file.size,
      },
    });
    throw new StorageError("Ukuran file gambar maksimal 5 MB.");
  }

  if (EXPLICITLY_DANGEROUS_MIMES.has(declaredMime)) {
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_UPLOAD_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_upload",
      metadata: {
        declaredMime,
        detectedMime: "blocked_declared_mime",
        sizeBytes: file.size,
      },
    });
    throw new StorageError(
      "Format file berbahaya tidak diizinkan. Gunakan gambar AVIF, WebP, JPEG, atau PNG.",
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.byteLength <= 0 || buffer.byteLength > MAX_IMAGE_FILE_SIZE_BYTES) {
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_UPLOAD_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_upload",
      metadata: {
        declaredMime,
        detectedMime: "oversized_buffer",
        sizeBytes: buffer.byteLength,
      },
    });
    throw new StorageError("Ukuran file gambar maksimal 5 MB.");
  }

  const detected = await fileTypeFromBuffer(buffer);
  if (!detected || !ALLOWED_DETECTED_IMAGE_MIMES.has(detected.mime)) {
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_UPLOAD_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_upload",
      metadata: {
        declaredMime,
        detectedMime: detected?.mime ?? "unknown",
        sizeBytes: buffer.byteLength,
      },
    });
    throw new StorageError(
      "Format file tidak valid atau tidak sesuai dengan isi file. Gunakan gambar AVIF, WebP, JPEG, atau PNG.",
    );
  }

  const headText = buffer.subarray(0, 512).toString("utf8").toLowerCase();
  if (POLYGLOT_MARKUP_REGEX.test(headText)) {
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_UPLOAD_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_upload",
      metadata: {
        declaredMime,
        detectedMime: "polyglot_markup",
        sizeBytes: buffer.byteLength,
      },
    });
    throw new StorageError(
      "Konten file ditolak karena mengandung markup berbahaya.",
    );
  }

  return {
    buffer,
    detectedMime: detected.mime,
    sizeBytes: buffer.byteLength,
  };
}

export async function uploadProductImage(
  file: File,
  actor?: StorageAuditActor,
): Promise<{
  url: string;
  publicId: string;
  detectedMime: string;
  sizeBytes: number;
}> {
  const { buffer, detectedMime, sizeBytes } = await validateUploadImageFile(
    file,
    actor,
  );

  configureCloudinary();

  const uploaded = await new Promise<{ url: string; publicId: string }>(
    (resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: "kopi-rakyat/products",
          resource_type: "image",
          allowed_formats: ["avif", "webp", "jpg", "jpeg", "png"],
          unique_filename: true,
          overwrite: false,
          timeout: 30000,
        },
        (error, result) => {
          if (error || !result?.secure_url || !result?.public_id) {
            reject(
              new StorageError(
                "Gagal mengunggah gambar ke Cloudinary. Silakan coba lagi.",
              ),
            );
            return;
          }

          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      uploadStream.end(buffer);
    },
  );

  if (!isValidCloudinaryPublicId(uploaded.publicId)) {
    throw new StorageError("Public ID hasil unggahan tidak valid.");
  }

  const validatedUrl = validateExternalImageUrl(uploaded.url);

  return {
    url: validatedUrl,
    publicId: uploaded.publicId,
    detectedMime,
    sizeBytes,
  };
}

export async function deleteProductImage(
  publicId: string,
  actor?: StorageAuditActor,
): Promise<boolean> {
  const trimmed = publicId.trim();
  if (!trimmed) {
    return false;
  }

  if (!isValidCloudinaryPublicId(trimmed)) {
    console.warn(
      "[storage] Memblokir penghapusan publicId di luar prefix yang diizinkan:",
      trimmed,
    );
    await writeAdminAuditLog({
      actorUserId: actor?.userId ?? null,
      actorEmail: actor?.email ?? null,
      action: "SECURITY_INVALID_PUBLIC_ID_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media",
      targetId: trimmed.slice(0, 128),
      metadata: { reason: "invalid_prefix" },
    });
    return false;
  }

  const parsed = cloudinaryEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn(
      "[storage] Melewati penghapusan asset Cloudinary karena kredensial belum diatur:",
      trimmed,
    );
    return false;
  }

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(trimmed, { resource_type: "image" });
    return true;
  } catch (error) {
    console.error("[storage] Gagal menghapus gambar Cloudinary:", trimmed, error);
    return false;
  }
}
