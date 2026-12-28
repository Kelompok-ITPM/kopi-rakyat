import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { AnnouncementTone } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { getFooterContactLinks } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { isValidMarketplaceUrl } from "@/lib/validators/image-url";
import {
  DEFAULT_STORE_ADDRESS_EN,
  DEFAULT_STORE_ADDRESS_ID,
  DEFAULT_STORE_HOURS_EN,
  DEFAULT_STORE_HOURS_ID,
  sanitizeWhatsappDigits,
  stripControlChars,
  validateSafeAnnouncementHref,
} from "@/lib/validators/store-settings";

export interface PublicStoreSettings {
  contactEmail: string;
  emailHref: string;
  whatsappNumber: string;
  whatsappHref: string;
  addressId: string;
  addressEn: string;
  hoursId: string;
  hoursEn: string;
  officialShopeeUrl: string | null;
  officialTokopediaUrl: string | null;
  announcementEnabled: boolean;
  announcementTextId: string | null;
  announcementTextEn: string | null;
  announcementHref: string | null;
  announcementCtaId: string | null;
  announcementCtaEn: string | null;
  announcementTone: AnnouncementTone;
  updatedAt: string;
}

export type AdminStoreSettings = PublicStoreSettings;

export function getDefaultStoreSettings(): PublicStoreSettings {
  const footerDefaults = getFooterContactLinks();
  return {
    contactEmail: footerDefaults.email,
    emailHref: footerDefaults.emailHref,
    whatsappNumber: footerDefaults.whatsappNumber,
    whatsappHref: footerDefaults.whatsappHref,
    addressId: DEFAULT_STORE_ADDRESS_ID,
    addressEn: DEFAULT_STORE_ADDRESS_EN,
    hoursId: DEFAULT_STORE_HOURS_ID,
    hoursEn: DEFAULT_STORE_HOURS_EN,
    officialShopeeUrl: null,
    officialTokopediaUrl: null,
    announcementEnabled: false,
    announcementTextId: null,
    announcementTextEn: null,
    announcementHref: null,
    announcementCtaId: null,
    announcementCtaEn: null,
    announcementTone: AnnouncementTone.COPPER,
    updatedAt: "1970-01-01T00:00:00.000Z",
  };
}

interface StoreSettingRowShape {
  contactEmail: string;
  whatsappNumber: string;
  addressId: string;
  addressEn: string;
  hoursId: string;
  hoursEn: string;
  officialShopeeUrl: string | null;
  officialTokopediaUrl: string | null;
  announcementEnabled: boolean;
  announcementTextId: string | null;
  announcementTextEn: string | null;
  announcementHref: string | null;
  announcementCtaId: string | null;
  announcementCtaEn: string | null;
  announcementTone: AnnouncementTone;
  updatedAt: Date;
}

function sanitizeRowToStoreSettings(
  row: StoreSettingRowShape,
): PublicStoreSettings {
  const defaults = getDefaultStoreSettings();

  const rawEmail = stripControlChars(row.contactEmail).toLowerCase();
  const safeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)
    ? rawEmail
    : defaults.contactEmail;

  const waChecked = sanitizeWhatsappDigits(row.whatsappNumber);
  const safeWhatsapp = waChecked.ok ? waChecked.value : defaults.whatsappNumber;

  const safeShopee =
    row.officialShopeeUrl &&
    isValidMarketplaceUrl(row.officialShopeeUrl, "shopee")
      ? row.officialShopeeUrl.trim()
      : null;

  const safeTokopedia =
    row.officialTokopediaUrl &&
    isValidMarketplaceUrl(row.officialTokopediaUrl, "tokopedia")
      ? row.officialTokopediaUrl.trim()
      : null;

  const hrefChecked = validateSafeAnnouncementHref(row.announcementHref);
  const safeAnnouncementHref = hrefChecked.ok ? hrefChecked.value : null;

  const safeTextId = row.announcementTextId
    ? stripControlChars(row.announcementTextId).slice(0, 140) || null
    : null;
  const safeTextEn = row.announcementTextEn
    ? stripControlChars(row.announcementTextEn).slice(0, 140) || null
    : null;
  const safeCtaId =
    safeAnnouncementHref && row.announcementCtaId
      ? stripControlChars(row.announcementCtaId).slice(0, 40) || null
      : null;
  const safeCtaEn =
    safeAnnouncementHref && row.announcementCtaEn
      ? stripControlChars(row.announcementCtaEn).slice(0, 40) || null
      : null;

  const safeTone =
    row.announcementTone === AnnouncementTone.SUBTLE
      ? AnnouncementTone.SUBTLE
      : AnnouncementTone.COPPER;

  return {
    contactEmail: safeEmail,
    emailHref: `mailto:${safeEmail}`,
    whatsappNumber: safeWhatsapp,
    whatsappHref: `https://wa.me/${safeWhatsapp}`,
    addressId: stripControlChars(row.addressId) || defaults.addressId,
    addressEn: stripControlChars(row.addressEn) || defaults.addressEn,
    hoursId: stripControlChars(row.hoursId) || defaults.hoursId,
    hoursEn: stripControlChars(row.hoursEn) || defaults.hoursEn,
    officialShopeeUrl: safeShopee,
    officialTokopediaUrl: safeTokopedia,
    announcementEnabled:
      Boolean(row.announcementEnabled) &&
      Boolean(safeTextId) &&
      Boolean(safeTextEn),
    announcementTextId: safeTextId,
    announcementTextEn: safeTextEn,
    announcementHref: safeAnnouncementHref,
    announcementCtaId: safeCtaId,
    announcementCtaEn: safeCtaEn,
    announcementTone: safeTone,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Mengambil pengaturan toko untuk storefront publik (`:3000`).
 * Dilindungi `"use cache"` + `cacheTag("store-settings")` + `cacheLife("hours")`
 * serta fallback deterministik bila MariaDB offline (aman untuk `next build`).
 */
export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  "use cache";
  cacheTag("store-settings");
  cacheLife("hours");

  try {
    const row = await prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: {
        contactEmail: true,
        whatsappNumber: true,
        addressId: true,
        addressEn: true,
        hoursId: true,
        hoursEn: true,
        officialShopeeUrl: true,
        officialTokopediaUrl: true,
        announcementEnabled: true,
        announcementTextId: true,
        announcementTextEn: true,
        announcementHref: true,
        announcementCtaId: true,
        announcementCtaEn: true,
        announcementTone: true,
        updatedAt: true,
      },
    });

    if (!row) {
      return getDefaultStoreSettings();
    }

    return sanitizeRowToStoreSettings(row);
  } catch (error) {
    console.warn(
      "[store-settings] Gagal membaca StoreSetting dari MariaDB; menggunakan fallback default.",
      error instanceof Error ? error.message : "unknown_error",
    );
    return getDefaultStoreSettings();
  }
}

/**
 * Mengambil pengaturan toko real-time untuk panel admin (`:3001`), tanpa cache.
 */
export async function getAdminStoreSettings(): Promise<AdminStoreSettings> {
  await requireAdmin();

  const row = await prisma.storeSetting.findUnique({
    where: { id: "default" },
    select: {
      contactEmail: true,
      whatsappNumber: true,
      addressId: true,
      addressEn: true,
      hoursId: true,
      hoursEn: true,
      officialShopeeUrl: true,
      officialTokopediaUrl: true,
      announcementEnabled: true,
      announcementTextId: true,
      announcementTextEn: true,
      announcementHref: true,
      announcementCtaId: true,
      announcementCtaEn: true,
      announcementTone: true,
      updatedAt: true,
    },
  });

  if (!row) {
    return getDefaultStoreSettings();
  }

  return sanitizeRowToStoreSettings(row);
}
