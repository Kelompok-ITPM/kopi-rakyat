import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { fileTypeFromBuffer } from "file-type";
import { z } from "zod";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { writeAdminAuditLog } from "@/lib/audit";
import { MAX_IMAGE_FILE_SIZE_BYTES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import {
  CLOUDINARY_PRODUCT_FOLDER_PREFIX,
  isValidCloudinaryPublicId,
  validateProductImageUrl,
} from "@/lib/validators/image-url";

export const ORPHAN_MEDIA_GRACE_PERIOD_MS = 30 * 60 * 1000; // 30 menit
export const MAX_CLOUDINARY_SCAN_PAGES = 5;
export const CLOUDINARY_ADMIN_API_TIMEOUT_MS = 15_000;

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
  /<\s*(?:svg|html|script|iframe|!doctype|\?xml)\b/i;

export interface StorageAuditActor {
  userId?: string | null;
  email?: string | null;
}

export interface ValidatedUploadBuffer {
  buffer: Buffer;
  detectedMime: string;
  sizeBytes: number;
}

export interface CloudinaryProductResource {
  publicId: string;
  secureUrl: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  createdAt: string | null;
  createdAtMs: number | null;
}

export interface DeleteUnusedImagesSummary {
  deletedCount: number;
  retainedSharedCount: number;
  failedCount: number;
  deletedPublicIds: string[];
}

export class StorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageError";
  }
}

export function isCloudinaryConfigured(): boolean {
  return cloudinaryEnvSchema.safeParse(process.env).success;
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

export function doesCloudinaryUrlMatchPublicId(
  url: string,
  publicId: string,
): boolean {
  const trimmedUrl = url.trim();
  const trimmedPid = publicId.trim();
  if (!trimmedUrl || !trimmedPid) {
    return false;
  }

  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.hostname.toLowerCase() !== "res.cloudinary.com") {
      return false;
    }
    const decodedPath = decodeURIComponent(parsed.pathname);
    return (
      decodedPath.endsWith(`/${trimmedPid}`) ||
      decodedPath.includes(`/${trimmedPid}.`)
    );
  } catch {
    return false;
  }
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

  const fullLatin1 = buffer.toString("latin1");
  if (POLYGLOT_MARKUP_REGEX.test(fullLatin1)) {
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

  if (!isCloudinaryConfigured()) {
    console.warn(
      "[storage] Melewati penghapusan asset Cloudinary karena kredensial belum diatur:",
      trimmed,
    );
    return false;
  }

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(trimmed, {
      resource_type: "image",
      invalidate: true,
    });
    return true;
  } catch (error) {
    console.error("[storage] Gagal menghapus gambar Cloudinary:", trimmed, error);
    return false;
  }
}

/**
 * Menghapus daftar aset Cloudinary HANYA bila tidak lagi direferensikan oleh
 * baris `ProductImage` mana pun di MariaDB (melindungi aset berbagi hasil duplikasi produk).
 */
export async function deleteUnusedCloudinaryImages(
  publicIds: readonly string[],
  actor?: StorageAuditActor,
): Promise<DeleteUnusedImagesSummary> {
  const uniqueIds = Array.from(
    new Set(
      publicIds
        .map((id) => id.trim())
        .filter((id) => id.length > 0),
    ),
  );

  if (uniqueIds.length === 0) {
    return {
      deletedCount: 0,
      retainedSharedCount: 0,
      failedCount: 0,
      deletedPublicIds: [],
    };
  }

  let deletedCount = 0;
  let retainedSharedCount = 0;
  let failedCount = 0;
  const deletedPublicIds: string[] = [];

  for (const publicId of uniqueIds) {
    if (!isValidCloudinaryPublicId(publicId)) {
      await deleteProductImage(publicId, actor);
      failedCount += 1;
      continue;
    }

    const remainingRefs = await prisma.productImage.count({
      where: { publicId },
    });

    if (remainingRefs > 0) {
      retainedSharedCount += 1;
      continue;
    }

    // Proteksi tambahan: cek baris URL eksternal (publicId === null) yang mungkin merujuk aset Cloudinary ini
    const fallbackUrlRows = await prisma.productImage.findMany({
      where: {
        publicId: null,
        url: { contains: publicId },
      },
      select: { url: true },
    });

    if (
      fallbackUrlRows.some((row) =>
        doesCloudinaryUrlMatchPublicId(row.url, publicId),
      )
    ) {
      retainedSharedCount += 1;
      continue;
    }

    const deletedOk = await deleteProductImage(publicId, actor);
    if (deletedOk) {
      deletedCount += 1;
      deletedPublicIds.push(publicId);
      await writeAdminAuditLog({
        actorUserId: actor?.userId ?? null,
        actorEmail: actor?.email ?? null,
        action: "MEDIA_DELETED",
        category: AuditCategory.MEDIA,
        status: AuditStatus.SUCCESS,
        targetType: "media",
        targetId: publicId,
        metadata: { publicId },
      });
    } else {
      failedCount += 1;
    }
  }

  return {
    deletedCount,
    retainedSharedCount,
    failedCount,
    deletedPublicIds,
  };
}

interface RawCloudinaryResource {
  public_id?: unknown;
  secure_url?: unknown;
  format?: unknown;
  bytes?: unknown;
  width?: unknown;
  height?: unknown;
  created_at?: unknown;
}

function mapRawCloudinaryResource(
  raw: RawCloudinaryResource,
): CloudinaryProductResource | null {
  const publicId =
    typeof raw.public_id === "string" ? raw.public_id.trim() : "";
  if (!publicId || !isValidCloudinaryPublicId(publicId)) {
    return null;
  }

  const secureUrl =
    typeof raw.secure_url === "string" ? raw.secure_url.trim() : "";
  if (!secureUrl) {
    return null;
  }

  const createdAtStr =
    typeof raw.created_at === "string" && raw.created_at.trim().length > 0
      ? raw.created_at.trim()
      : null;
  const parsedCreatedMs = createdAtStr ? Date.parse(createdAtStr) : Number.NaN;
  const createdAtMs = Number.isFinite(parsedCreatedMs) ? parsedCreatedMs : null;

  return {
    publicId,
    secureUrl,
    format: typeof raw.format === "string" ? raw.format.toLowerCase() : "unknown",
    bytes: typeof raw.bytes === "number" && Number.isFinite(raw.bytes) ? Math.max(0, Math.round(raw.bytes)) : 0,
    width: typeof raw.width === "number" && Number.isFinite(raw.width) ? Math.round(raw.width) : null,
    height: typeof raw.height === "number" && Number.isFinite(raw.height) ? Math.round(raw.height) : null,
    createdAt: createdAtStr,
    createdAtMs,
  };
}

export async function listCloudinaryProductResources(): Promise<
  | {
      configured: false;
      resources: CloudinaryProductResource[];
      truncated: false;
      warning: string;
    }
  | {
      configured: true;
      resources: CloudinaryProductResource[];
      truncated: boolean;
    }
> {
  if (!isCloudinaryConfigured()) {
    return {
      configured: false,
      resources: [],
      truncated: false,
      warning: "Kredensial Cloudinary belum dikonfigurasi di .env.",
    };
  }

  configureCloudinary();

  const resources: CloudinaryProductResource[] = [];
  let nextCursor: string | undefined;
  let page = 0;

  while (page < MAX_CLOUDINARY_SCAN_PAGES) {
    page += 1;
    const response = (await cloudinary.api.resources({
      type: "upload",
      resource_type: "image",
      prefix: CLOUDINARY_PRODUCT_FOLDER_PREFIX,
      max_results: 100,
      ...(nextCursor ? { next_cursor: nextCursor } : {}),
      timeout: CLOUDINARY_ADMIN_API_TIMEOUT_MS,
    })) as {
      resources?: RawCloudinaryResource[];
      next_cursor?: string;
    };

    const pageItems = Array.isArray(response.resources)
      ? response.resources
      : [];

    for (const item of pageItems) {
      const mapped = mapRawCloudinaryResource(item);
      if (mapped) {
        resources.push(mapped);
      }
    }

    nextCursor =
      typeof response.next_cursor === "string" && response.next_cursor.length > 0
        ? response.next_cursor
        : undefined;

    if (!nextCursor) {
      break;
    }
  }

  return {
    configured: true,
    resources,
    truncated: Boolean(nextCursor),
  };
}

export async function getCloudinaryResourcesByIds(
  publicIds: readonly string[],
): Promise<Map<string, CloudinaryProductResource>> {
  const result = new Map<string, CloudinaryProductResource>();
  if (!isCloudinaryConfigured()) {
    return result;
  }

  const validIds = Array.from(
    new Set(
      publicIds
        .map((id) => id.trim())
        .filter((id) => isValidCloudinaryPublicId(id)),
    ),
  );

  if (validIds.length === 0) {
    return result;
  }

  configureCloudinary();

  const chunkSize = 50;
  for (let i = 0; i < validIds.length; i += chunkSize) {
    const chunk = validIds.slice(i, i + chunkSize);
    const response = (await cloudinary.api.resources_by_ids(chunk, {
      resource_type: "image",
      type: "upload",
      timeout: CLOUDINARY_ADMIN_API_TIMEOUT_MS,
    })) as {
      resources?: RawCloudinaryResource[];
    };

    const items = Array.isArray(response.resources) ? response.resources : [];
    for (const item of items) {
      const mapped = mapRawCloudinaryResource(item);
      if (mapped) {
        result.set(mapped.publicId, mapped);
      }
    }
  }

  return result;
}
