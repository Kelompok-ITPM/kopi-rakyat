"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";
import {
  AnnouncementTone,
  AuditCategory,
  AuditStatus,
} from "@/generated/prisma/client";
import { extractRequestContext, writeAdminAuditLog } from "@/lib/audit";
import { requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDefaultStoreSettings } from "@/lib/queries/store-settings";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import { notifyStorefrontRevalidate } from "@/lib/revalidate-storefront";
import {
  detectDangerousSettingsUrl,
  storeAnnouncementSettingsSchema,
  storeProfileSettingsSchema,
  type StoreAnnouncementSettingsInput,
  type StoreProfileSettingsInput,
} from "@/lib/validators/store-settings";

export type StoreSettingsActionResult<T = { updatedAt: string }> =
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

async function invalidateStoreSettingsCaches(): Promise<void> {
  revalidateTag("store-settings", { expire: 0 });
  revalidatePath("/admin/settings");
  revalidatePath("/id", "layout");
  revalidatePath("/en", "layout");

  await notifyStorefrontRevalidate({ scope: "store-settings" });
}

export async function updateStoreProfileAction(
  input: StoreProfileSettingsInput,
): Promise<StoreSettingsActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "settings_mutation",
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
      targetType: "store_setting",
      targetId: "default",
      metadata: {
        limitAction: "settings_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = storeProfileSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const dangerousUrl = detectDangerousSettingsUrl({
      officialShopeeUrl: input?.officialShopeeUrl,
      officialTokopediaUrl: input?.officialTokopediaUrl,
    });
    if (dangerousUrl) {
      await writeAdminAuditLog({
        actorUserId: auth.admin.id,
        actorEmail: auth.admin.email,
        action: "SECURITY_INVALID_SETTINGS_URL_BLOCKED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.BLOCKED,
        targetType: "store_setting",
        targetId: "default",
        metadata: {
          field: dangerousUrl.field,
          reason: dangerousUrl.reason,
        },
      });
    }

    return {
      ok: false,
      error: "Periksa kembali data profil & kontak toko yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const defaults = getDefaultStoreSettings();

  try {
    const saved = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {
        contactEmail: data.contactEmail,
        whatsappNumber: data.whatsappNumber,
        addressId: data.addressId,
        addressEn: data.addressEn,
        hoursId: data.hoursId,
        hoursEn: data.hoursEn,
        officialShopeeUrl: data.officialShopeeUrl,
        officialTokopediaUrl: data.officialTokopediaUrl,
      },
      create: {
        id: "default",
        contactEmail: data.contactEmail,
        whatsappNumber: data.whatsappNumber,
        addressId: data.addressId,
        addressEn: data.addressEn,
        hoursId: data.hoursId,
        hoursEn: data.hoursEn,
        officialShopeeUrl: data.officialShopeeUrl,
        officialTokopediaUrl: data.officialTokopediaUrl,
        announcementEnabled: defaults.announcementEnabled,
        announcementTextId: defaults.announcementTextId,
        announcementTextEn: defaults.announcementTextEn,
        announcementHref: defaults.announcementHref,
        announcementCtaId: defaults.announcementCtaId,
        announcementCtaEn: defaults.announcementCtaEn,
        announcementTone: AnnouncementTone.COPPER,
      },
      select: { updatedAt: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SETTINGS_PROFILE_UPDATED",
      category: AuditCategory.SETTINGS,
      status: AuditStatus.SUCCESS,
      targetType: "store_setting",
      targetId: "default",
      metadata: {
        hasOfficialShopeeUrl: Boolean(data.officialShopeeUrl),
        hasOfficialTokopediaUrl: Boolean(data.officialTokopediaUrl),
      },
    });

    await invalidateStoreSettingsCaches();
    return { ok: true, data: { updatedAt: saved.updatedAt.toISOString() } };
  } catch (error) {
    console.error("[updateStoreProfileAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan profil toko. Silakan coba lagi.",
    };
  }
}

export async function updateStoreAnnouncementAction(
  input: StoreAnnouncementSettingsInput,
): Promise<StoreSettingsActionResult> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "settings_mutation",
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
      targetType: "store_setting",
      targetId: "default",
      metadata: {
        limitAction: "settings_mutation",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = storeAnnouncementSettingsSchema.safeParse(input);
  if (!parsed.success) {
    const dangerousUrl = detectDangerousSettingsUrl({
      announcementHref: input?.announcementHref,
    });
    if (dangerousUrl) {
      await writeAdminAuditLog({
        actorUserId: auth.admin.id,
        actorEmail: auth.admin.email,
        action: "SECURITY_INVALID_SETTINGS_URL_BLOCKED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.BLOCKED,
        targetType: "store_setting",
        targetId: "default",
        metadata: {
          field: dangerousUrl.field,
          reason: dangerousUrl.reason,
        },
      });
    }

    return {
      ok: false,
      error: "Periksa kembali pengaturan banner pengumuman yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const data = parsed.data;
  const defaults = getDefaultStoreSettings();

  try {
    const saved = await prisma.storeSetting.upsert({
      where: { id: "default" },
      update: {
        announcementEnabled: data.announcementEnabled,
        announcementTextId: data.announcementTextId,
        announcementTextEn: data.announcementTextEn,
        announcementHref: data.announcementHref,
        announcementCtaId: data.announcementCtaId,
        announcementCtaEn: data.announcementCtaEn,
        announcementTone: data.announcementTone,
      },
      create: {
        id: "default",
        contactEmail: defaults.contactEmail,
        whatsappNumber: defaults.whatsappNumber,
        addressId: defaults.addressId,
        addressEn: defaults.addressEn,
        hoursId: defaults.hoursId,
        hoursEn: defaults.hoursEn,
        officialShopeeUrl: defaults.officialShopeeUrl,
        officialTokopediaUrl: defaults.officialTokopediaUrl,
        announcementEnabled: data.announcementEnabled,
        announcementTextId: data.announcementTextId,
        announcementTextEn: data.announcementTextEn,
        announcementHref: data.announcementHref,
        announcementCtaId: data.announcementCtaId,
        announcementCtaEn: data.announcementCtaEn,
        announcementTone: data.announcementTone,
      },
      select: { updatedAt: true },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SETTINGS_ANNOUNCEMENT_UPDATED",
      category: AuditCategory.SETTINGS,
      status: AuditStatus.SUCCESS,
      targetType: "store_setting",
      targetId: "default",
      metadata: {
        enabled: data.announcementEnabled,
        tone: data.announcementTone,
        hasHref: Boolean(data.announcementHref),
      },
    });

    await invalidateStoreSettingsCaches();
    return { ok: true, data: { updatedAt: saved.updatedAt.toISOString() } };
  } catch (error) {
    console.error("[updateStoreAnnouncementAction] Error:", error);
    return {
      ok: false,
      error: "Gagal menyimpan pengaturan banner pengumuman. Silakan coba lagi.",
    };
  }
}
