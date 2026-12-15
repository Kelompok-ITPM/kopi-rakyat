import "server-only";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_FILE_SIZE_BYTES,
} from "@/lib/constants";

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

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".webp",
  ".jpg",
  ".jpeg",
  ".png",
]);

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
      "Konfigurasi Cloudinary belum lengkap di .env. Gunakan URL gambar HTTPS eksternal atau lengkapi kredensial Cloudinary.",
    );
  }

  cloudinary.config({
    cloud_name: parsed.data.CLOUDINARY_CLOUD_NAME,
    api_key: parsed.data.CLOUDINARY_API_KEY,
    api_secret: parsed.data.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower === "::1" ||
    lower === "[::1]"
  ) {
    return true;
  }

  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(lower);
  if (ipv4Match) {
    const [, a, b] = ipv4Match.map(Number);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  if (lower.startsWith("[") && (lower.includes("fc") || lower.includes("fd") || lower.includes("fe80"))) {
    return true;
  }

  return !lower.includes(".");
}

export function validateExternalImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new StorageError("URL gambar wajib diisi.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new StorageError("Format URL gambar tidak valid.");
  }

  if (parsed.protocol !== "https:") {
    throw new StorageError("URL gambar eksternal harus menggunakan HTTPS.");
  }

  if (parsed.username || parsed.password) {
    throw new StorageError("URL gambar tidak boleh menyertakan kredensial.");
  }

  if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) {
    throw new StorageError("Hostname URL gambar eksternal tidak diizinkan.");
  }

  const lastSegment = parsed.pathname.split("/").pop() ?? "";
  const dotIndex = lastSegment.lastIndexOf(".");
  if (dotIndex !== -1) {
    const ext = lastSegment.slice(dotIndex).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      throw new StorageError(
        "Format gambar harus berupa AVIF, WebP, JPEG, atau PNG.",
      );
    }
  }

  return parsed.toString();
}

export async function uploadProductImage(
  file: File,
): Promise<{ url: string; publicId: string }> {
  if (!(file instanceof File) || file.size === 0) {
    throw new StorageError("File gambar wajib dipilih.");
  }

  if (
    !(ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    throw new StorageError(
      "Format file tidak didukung. Gunakan gambar AVIF, WebP, JPEG, atau PNG.",
    );
  }

  if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
    throw new StorageError("Ukuran file gambar maksimal 5 MB.");
  }

  configureCloudinary();

  const buffer = Buffer.from(await file.arrayBuffer());

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "kopi-rakyat/products",
        resource_type: "image",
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
  });
}

export async function deleteProductImage(publicId: string): Promise<void> {
  const trimmed = publicId.trim();
  if (!trimmed) {
    return;
  }

  const parsed = cloudinaryEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    console.warn(
      "[storage] Melewati penghapusan asset Cloudinary karena kredensial belum diatur:",
      trimmed,
    );
    return;
  }

  try {
    configureCloudinary();
    await cloudinary.uploader.destroy(trimmed, { resource_type: "image" });
  } catch (error) {
    console.error("[storage] Gagal menghapus gambar Cloudinary:", trimmed, error);
  }
}
