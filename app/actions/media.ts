"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import {
  buildCappedIdsMetadata,
  extractRequestContext,
  writeAdminAuditLog,
} from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import {
  deleteProductImage,
  doesCloudinaryUrlMatchPublicId,
  getCloudinaryResourcesByIds,
  isCloudinaryConfigured,
  listCloudinaryProductResources,
  ORPHAN_MEDIA_GRACE_PERIOD_MS,
} from "@/lib/storage";
import { CLOUDINARY_PRODUCT_FOLDER_PREFIX } from "@/lib/validators/image-url";
import {
  cleanupOrphanMediaSchema,
  findInvalidCloudinaryPublicId,
  type CleanupOrphanMediaInput,
} from "@/lib/validators/media";
import { DESTRUCTIVE_CONFIRMATION_WORD } from "@/lib/validators/product";

export type CloudinaryMediaStatus = "USED" | "RECENT_PROTECTED" | "ORPHAN";

export interface CloudinaryMediaLinkedProduct {
  id: string;
  name: string;
  slug: string;
}

export interface CloudinaryMediaItem {
  publicId: string;
  secureUrl: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  createdAt: string | null;
  status: CloudinaryMediaStatus;
  linkedProducts: CloudinaryMediaLinkedProduct[];
  deletable: boolean;
}

export interface CloudinaryMediaScanSummary {
  total: number;
  used: number;
  orphan: number;
  recentProtected: number;
  orphanBytes: number;
}

export interface CloudinaryMediaScanData {
  configured: boolean;
  items: CloudinaryMediaItem[];
  summary: CloudinaryMediaScanSummary;
  truncated: boolean;
  gracePeriodMinutes: number;
  warning?: string;
}

export interface OrphanMediaCleanupData {
  requestedCount: number;
  deletedCount: number;
  skippedReferencedCount: number;
  skippedGracePeriodCount: number;
  failedCount: number;
}

export type MediaActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

const GRACE_PERIOD_MINUTES = Math.round(ORPHAN_MEDIA_GRACE_PERIOD_MS / 60_000);
const DESTROY_CONCURRENCY_BATCH = 5;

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

export async function scanCloudinaryMediaAction(): Promise<
  MediaActionResult<CloudinaryMediaScanData>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "media_scan",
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
      targetType: "media_scan",
      targetId: CLOUDINARY_PRODUCT_FOLDER_PREFIX,
      metadata: {
        limitAction: "media_scan",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak pemindaian media. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  try {
    const scanResult = await listCloudinaryProductResources();

    if (!scanResult.configured) {
      return {
        ok: true,
        data: {
          configured: false,
          items: [],
          summary: {
            total: 0,
            used: 0,
            orphan: 0,
            recentProtected: 0,
            orphanBytes: 0,
          },
          truncated: false,
          gracePeriodMinutes: GRACE_PERIOD_MINUTES,
          warning: scanResult.warning,
        },
      };
    }

    const dbImages = await prisma.productImage.findMany({
      select: {
        publicId: true,
        url: true,
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    const directLinks = new Map<
      string,
      Map<string, CloudinaryMediaLinkedProduct>
    >();
    const urlOnlyRows: Array<{
      url: string;
      product: CloudinaryMediaLinkedProduct;
    }> = [];

    for (const row of dbImages) {
      if (row.publicId) {
        const pid = row.publicId.trim();
        let productMap = directLinks.get(pid);
        if (!productMap) {
          productMap = new Map();
          directLinks.set(pid, productMap);
        }
        productMap.set(row.product.id, row.product);
      } else if (row.url.includes("res.cloudinary.com")) {
        urlOnlyRows.push({
          url: row.url,
          product: row.product,
        });
      }
    }

    const nowMs = Date.now();
    let usedCount = 0;
    let orphanCount = 0;
    let recentProtectedCount = 0;
    let orphanBytes = 0;

    const items: CloudinaryMediaItem[] = scanResult.resources.map((asset) => {
      const linkedMap = new Map<string, CloudinaryMediaLinkedProduct>();

      const direct = directLinks.get(asset.publicId);
      if (direct) {
        for (const [id, prod] of direct.entries()) {
          linkedMap.set(id, prod);
        }
      }

      // Fallback protektif: cocokkan URL Cloudinary untuk baris ProductImage dengan publicId === null
      for (const urlRow of urlOnlyRows) {
        if (doesCloudinaryUrlMatchPublicId(urlRow.url, asset.publicId)) {
          linkedMap.set(urlRow.product.id, urlRow.product);
        }
      }

      const linkedProducts = Array.from(linkedMap.values());
      let status: CloudinaryMediaStatus;

      if (linkedProducts.length > 0) {
        status = "USED";
        usedCount += 1;
      } else if (
        asset.createdAtMs === null ||
        nowMs - asset.createdAtMs < ORPHAN_MEDIA_GRACE_PERIOD_MS
      ) {
        // Fail-safe: aset baru (< 30 menit) atau timestamp tidak terbaca tetap dilindungi
        status = "RECENT_PROTECTED";
        recentProtectedCount += 1;
      } else {
        status = "ORPHAN";
        orphanCount += 1;
        orphanBytes += asset.bytes;
      }

      return {
        publicId: asset.publicId,
        secureUrl: asset.secureUrl,
        format: asset.format,
        bytes: asset.bytes,
        width: asset.width,
        height: asset.height,
        createdAt: asset.createdAt,
        status,
        linkedProducts,
        deletable: status === "ORPHAN",
      };
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "MEDIA_ORPHAN_SCAN_COMPLETED",
      category: AuditCategory.MEDIA,
      status: AuditStatus.SUCCESS,
      targetType: "media_scan",
      targetId: CLOUDINARY_PRODUCT_FOLDER_PREFIX,
      metadata: {
        totalAssets: items.length,
        usedCount,
        orphanCount,
        recentProtectedCount,
        truncated: scanResult.truncated,
      },
    });

    return {
      ok: true,
      data: {
        configured: true,
        items,
        summary: {
          total: items.length,
          used: usedCount,
          orphan: orphanCount,
          recentProtected: recentProtectedCount,
          orphanBytes,
        },
        truncated: scanResult.truncated,
        gracePeriodMinutes: GRACE_PERIOD_MINUTES,
      },
    };
  } catch (error) {
    console.error("[scanCloudinaryMediaAction] Error:", error);
    return {
      ok: false,
      error:
        "Gagal memindai aset media Cloudinary. Pastikan kredensial dan koneksi Cloudinary aktif.",
    };
  }
}

export async function cleanupOrphanMediaAction(
  input: CleanupOrphanMediaInput,
): Promise<MediaActionResult<OrphanMediaCleanupData>> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "media_orphan_cleanup",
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
      targetType: "media_batch",
      metadata: {
        limitAction: "media_orphan_cleanup",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan pembersihan media. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  // Blokir & audit percobaan prefix/path-traversal sebelum pemrosesan apa pun
  const invalidPublicId = findInvalidCloudinaryPublicId(input?.publicIds);
  if (invalidPublicId !== null) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_INVALID_PUBLIC_ID_BLOCKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "media_batch",
      targetId: invalidPublicId.slice(0, 128),
      metadata: {
        reason: "invalid_prefix_or_traversal",
        batchSize: Array.isArray(input?.publicIds) ? input.publicIds.length : 0,
      },
    });
    return {
      ok: false,
      error:
        "Terdapat Public ID Cloudinary yang tidak valid (di luar folder kopi-rakyat/products/). Seluruh batch dibatalkan.",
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
      targetType: "media_batch",
      targetId: null,
      metadata: {
        attemptedAction: "cleanupOrphanMediaAction",
        batchSize: Array.isArray(input?.publicIds) ? input.publicIds.length : 0,
      },
    });
  }

  const parsed = cleanupOrphanMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Konfirmasi atau daftar aset media orphan tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  if (!isCloudinaryConfigured()) {
    return {
      ok: false,
      error: "Kredensial Cloudinary belum dikonfigurasi di .env.",
    };
  }

  const uniquePublicIds = parsed.data.publicIds;
  const requestedCount = uniquePublicIds.length;

  try {
    // Anti-TOCTOU Check A: Re-verifikasi referensi MariaDB tepat sebelum penghapusan
    const dbReferences = await prisma.productImage.findMany({
      where: {
        OR: [
          { publicId: { in: uniquePublicIds } },
          { publicId: null, url: { contains: "res.cloudinary.com" } },
        ],
      },
      select: {
        publicId: true,
        url: true,
      },
    });

    const referencedSet = new Set<string>();
    const urlFallbackList: string[] = [];

    for (const row of dbReferences) {
      if (row.publicId) {
        referencedSet.add(row.publicId.trim());
      } else {
        urlFallbackList.push(row.url);
      }
    }

    const unreferencedCandidates: string[] = [];
    let skippedReferencedCount = 0;

    for (const pid of uniquePublicIds) {
      const isDirectRef = referencedSet.has(pid);
      const isUrlRef =
        !isDirectRef &&
        urlFallbackList.some((url) => doesCloudinaryUrlMatchPublicId(url, pid));

      if (isDirectRef || isUrlRef) {
        skippedReferencedCount += 1;
      } else {
        unreferencedCandidates.push(pid);
      }
    }

    // Anti-TOCTOU Check B: Re-verifikasi umur aset (>= 30 menit) langsung dari Cloudinary Admin API
    const verifiedOrphanPublicIds: string[] = [];
    let skippedGracePeriodCount = 0;

    if (unreferencedCandidates.length > 0) {
      const remoteResources = await getCloudinaryResourcesByIds(
        unreferencedCandidates,
      );
      const nowMs = Date.now();

      for (const pid of unreferencedCandidates) {
        const meta = remoteResources.get(pid);
        if (
          !meta ||
          meta.createdAtMs === null ||
          nowMs - meta.createdAtMs < ORPHAN_MEDIA_GRACE_PERIOD_MS
        ) {
          skippedGracePeriodCount += 1;
        } else {
          verifiedOrphanPublicIds.push(pid);
        }
      }
    }

    // Eksekusi destroy dengan concurrency batch 5
    const actor = { userId: auth.admin.id, email: auth.admin.email };
    const deletedPublicIds: string[] = [];
    let failedCount = 0;

    for (
      let i = 0;
      i < verifiedOrphanPublicIds.length;
      i += DESTROY_CONCURRENCY_BATCH
    ) {
      const chunk = verifiedOrphanPublicIds.slice(
        i,
        i + DESTROY_CONCURRENCY_BATCH,
      );
      const results = await Promise.all(
        chunk.map(async (pid) => ({
          pid,
          ok: await deleteProductImage(pid, actor),
        })),
      );

      for (const item of results) {
        if (item.ok) {
          deletedPublicIds.push(item.pid);
        } else {
          failedCount += 1;
        }
      }
    }

    const capped = buildCappedIdsMetadata(deletedPublicIds);
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "MEDIA_ORPHAN_CLEANUP",
      category: AuditCategory.MEDIA,
      status: AuditStatus.SUCCESS,
      targetType: "media_batch",
      targetId: null,
      metadata: {
        requestedCount,
        deletedCount: deletedPublicIds.length,
        skippedReferencedCount,
        skippedGracePeriodCount,
        failedCount,
        sampleDeletedPublicIds: capped.sampleIds,
        truncated: capped.truncated,
      },
    });

    revalidatePath("/admin/settings");

    return {
      ok: true,
      data: {
        requestedCount,
        deletedCount: deletedPublicIds.length,
        skippedReferencedCount,
        skippedGracePeriodCount,
        failedCount,
      },
    };
  } catch (error) {
    console.error("[cleanupOrphanMediaAction] Error:", error);
    return {
      ok: false,
      error:
        "Gagal membersihkan aset media orphan di Cloudinary. Silakan coba lagi.",
    };
  }
}
