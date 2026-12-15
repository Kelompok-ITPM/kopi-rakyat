"use server";

import { requireAdminAction } from "@/lib/auth";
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

  const fileEntry = formData.get("file");
  const externalUrlEntry = formData.get("externalUrl");

  try {
    if (fileEntry instanceof File && fileEntry.size > 0) {
      const uploaded = await uploadProductImage(fileEntry);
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
