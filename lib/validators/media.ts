import { z } from "zod";
import { isValidCloudinaryPublicId } from "@/lib/validators/image-url";
import { destructiveConfirmationSchema } from "@/lib/validators/product";

export const MAX_ORPHAN_CLEANUP_BATCH = 50;

export const cleanupOrphanMediaSchema = z.object({
  publicIds: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Public ID tidak boleh kosong.")
        .refine(
          (val) => isValidCloudinaryPublicId(val),
          "Public ID Cloudinary tidak valid (harus berada di folder kopi-rakyat/products/).",
        ),
    )
    .min(1, "Pilih minimal satu aset media orphan.")
    .max(
      MAX_ORPHAN_CLEANUP_BATCH,
      `Maksimal ${MAX_ORPHAN_CLEANUP_BATCH} aset media per pembersihan.`,
    )
    .refine(
      (items) => new Set(items).size === items.length,
      "Daftar Public ID tidak boleh mengandung duplikat.",
    ),
  confirmationText: destructiveConfirmationSchema,
});

export type CleanupOrphanMediaInput = z.infer<typeof cleanupOrphanMediaSchema>;

/**
 * Mengembalikan kandidat `publicId` pertama yang melanggar aturan prefix/traversal
 * agar aksi dapat mencatat `SECURITY_INVALID_PUBLIC_ID_BLOCKED`.
 */
export function findInvalidCloudinaryPublicId(
  publicIds: unknown,
): string | null {
  if (!Array.isArray(publicIds)) {
    return null;
  }

  for (const item of publicIds) {
    if (typeof item !== "string") {
      return "non_string_public_id";
    }
    const trimmed = item.trim();
    if (!trimmed || !isValidCloudinaryPublicId(trimmed)) {
      return trimmed || "empty_public_id";
    }
  }

  return null;
}
