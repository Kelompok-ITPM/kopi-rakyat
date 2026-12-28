import { z } from "zod";
import { AnnouncementTone } from "@/generated/prisma/enums";
import {
  isPrivateOrLocalHostname,
  isValidMarketplaceUrl,
} from "@/lib/validators/image-url";

export const DEFAULT_STORE_ADDRESS_ID =
  "Jl. Soekarno-Hatta No. 45, Lowokwaru, Kota Malang, Jawa Timur";
export const DEFAULT_STORE_ADDRESS_EN =
  "Jl. Soekarno-Hatta No. 45, Lowokwaru, Malang, East Java";
export const DEFAULT_STORE_HOURS_ID = "Senin – Minggu, 09.00 – 21.00 WIB";
export const DEFAULT_STORE_HOURS_EN = "Mon – Sun, 09:00 – 21:00 WIB";

const SAFE_RELATIVE_HREF_REGEX =
  /^\/[a-zA-Z0-9/_-]*(?:\?[a-zA-Z0-9_=&%.-]*)?(?:#[a-zA-Z0-9_-]*)?$/;

const DANGEROUS_SCHEME_REGEX =
  /^(?:javascript|data|vbscript|file|blob|mailto):/i;

const BLOCKED_INTERNAL_PREFIXES = [
  "/admin",
  "/api/auth",
  "/api/internal",
  "/api/admin",
  "/api/events",
] as const;

export function stripControlChars(value: string): string {
  return value
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export type WhatsappValidationResult =
  | { ok: true; value: string }
  | { ok: false; error: string };

export function sanitizeWhatsappDigits(raw: string): WhatsappValidationResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Nomor WhatsApp wajib diisi." };
  }

  if (/[\r\n\t\x00-\x1F\x7F]/.test(trimmed)) {
    return {
      ok: false,
      error: "Nomor WhatsApp mengandung karakter tidak valid.",
    };
  }

  const cleaned = trimmed.replace(/[ \t\-().]/g, "").replace(/^\+/, "");

  if (!/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      error: "Nomor WhatsApp hanya boleh berisi angka (format E.164, mis. 6281234567890).",
    };
  }

  const normalized = cleaned.startsWith("0")
    ? `62${cleaned.slice(1)}`
    : cleaned;

  if (!/^[1-9]\d{7,14}$/.test(normalized)) {
    return {
      ok: false,
      error: "Nomor WhatsApp harus terdiri dari 8–15 digit angka E.164 yang valid.",
    };
  }

  return { ok: true, value: normalized };
}

export type SafeAnnouncementHrefResult =
  | { ok: true; value: string | null }
  | { ok: false; error: string; dangerousReason?: string };

export function validateSafeAnnouncementHref(
  raw: string | null | undefined,
): SafeAnnouncementHrefResult {
  if (raw === null || raw === undefined) {
    return { ok: true, value: null };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: true, value: null };
  }

  if (trimmed.length > 500) {
    return { ok: false, error: "Tautan pengumuman maksimal 500 karakter." };
  }

  if (
    /[\x00-\x1F\x7F]/.test(trimmed) ||
    trimmed.includes("\\") ||
    /%00/i.test(trimmed)
  ) {
    return {
      ok: false,
      error: "Tautan pengumuman mengandung karakter terlarang.",
      dangerousReason: "control_or_backslash",
    };
  }

  if (DANGEROUS_SCHEME_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: "Skema URL berbahaya tidak diizinkan pada tautan pengumuman.",
      dangerousReason: "dangerous_scheme",
    };
  }

  if (trimmed.startsWith("//")) {
    return {
      ok: false,
      error: "URL protocol-relative (//) tidak diizinkan.",
      dangerousReason: "protocol_relative",
    };
  }

  // Jalur A: Relative storefront path
  if (trimmed.startsWith("/")) {
    if (
      trimmed.includes("..") ||
      /%2e/i.test(trimmed) ||
      trimmed.includes("//")
    ) {
      return {
        ok: false,
        error: "Path relatif tidak boleh mengandung traversal (.. atau //).",
        dangerousReason: "path_traversal",
      };
    }

    if (!SAFE_RELATIVE_HREF_REGEX.test(trimmed)) {
      return {
        ok: false,
        error: "Format path relatif pengumuman tidak valid.",
        dangerousReason: "invalid_relative_path",
      };
    }

    let resolved: URL;
    try {
      resolved = new URL(trimmed, "https://kopirakyat.local");
    } catch {
      return {
        ok: false,
        error: "Format path relatif pengumuman tidak valid.",
      };
    }

    if (resolved.origin !== "https://kopirakyat.local") {
      return {
        ok: false,
        error: "Path relatif harus mengarah ke halaman internal storefront.",
        dangerousReason: "origin_escape",
      };
    }

    const lowerPath = resolved.pathname.toLowerCase();
    for (const prefix of BLOCKED_INTERNAL_PREFIXES) {
      if (lowerPath === prefix || lowerPath.startsWith(`${prefix}/`)) {
        return {
          ok: false,
          error: "Tautan pengumuman tidak boleh mengarah ke rute admin atau API internal.",
          dangerousReason: "blocked_internal_path",
        };
      }
    }

    return { ok: true, value: trimmed };
  }

  // Jalur B: External HTTPS URL
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "Format URL tautan pengumuman tidak valid. Gunakan path /... atau URL https://...",
    };
  }

  if (parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Tautan eksternal wajib menggunakan protokol HTTPS.",
      dangerousReason:
        parsed.protocol === "http:" ? "insecure_http" : "dangerous_scheme",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "URL tautan tidak boleh menyertakan kredensial.",
      dangerousReason: "url_credentials",
    };
  }

  if (parsed.port !== "" && parsed.port !== "443") {
    return {
      ok: false,
      error: "Port non-standar pada URL tautan tidak diizinkan.",
      dangerousReason: "non_standard_port",
    };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return {
      ok: false,
      error: "Hostname privat, localhost, atau alamat IP tidak diizinkan.",
      dangerousReason: "private_or_ip_host",
    };
  }

  if (
    parsed.pathname.includes("..") ||
    parsed.pathname.includes("\\") ||
    /%00/i.test(parsed.pathname)
  ) {
    return {
      ok: false,
      error: "Path URL tautan tidak valid.",
      dangerousReason: "path_traversal",
    };
  }

  return { ok: true, value: parsed.toString() };
}

function classifyMarketplaceUrlDanger(
  raw: string,
  platform: "shopee" | "tokopedia",
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (isValidMarketplaceUrl(trimmed, platform)) {
    return null;
  }
  if (DANGEROUS_SCHEME_REGEX.test(trimmed)) {
    return "dangerous_scheme";
  }
  if (trimmed.startsWith("//")) {
    return "protocol_relative";
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return parsed.protocol === "http:" ? "insecure_http" : "dangerous_scheme";
    }
    if (parsed.username || parsed.password) {
      return "url_credentials";
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      return "private_or_ip_host";
    }
    return `invalid_${platform}_domain`;
  } catch {
    return "invalid_url";
  }
}

export function detectDangerousSettingsUrl(input: {
  officialShopeeUrl?: unknown;
  officialTokopediaUrl?: unknown;
  announcementHref?: unknown;
}): { field: string; reason: string } | null {
  if (
    typeof input.announcementHref === "string" &&
    input.announcementHref.trim().length > 0
  ) {
    const checked = validateSafeAnnouncementHref(input.announcementHref);
    if (!checked.ok && checked.dangerousReason) {
      return {
        field: "announcementHref",
        reason: checked.dangerousReason,
      };
    }
  }

  if (
    typeof input.officialShopeeUrl === "string" &&
    input.officialShopeeUrl.trim().length > 0
  ) {
    const reason = classifyMarketplaceUrlDanger(
      input.officialShopeeUrl,
      "shopee",
    );
    if (reason) {
      return { field: "officialShopeeUrl", reason };
    }
  }

  if (
    typeof input.officialTokopediaUrl === "string" &&
    input.officialTokopediaUrl.trim().length > 0
  ) {
    const reason = classifyMarketplaceUrlDanger(
      input.officialTokopediaUrl,
      "tokopedia",
    );
    if (reason) {
      return { field: "officialTokopediaUrl", reason };
    }
  }

  return null;
}

export const storeProfileSettingsSchema = z.object({
  contactEmail: z
    .string()
    .trim()
    .max(255, "Email kontak maksimal 255 karakter.")
    .refine(
      (val) => !/[\r\n\t\x00-\x1F\x7F]/.test(val),
      "Email kontak mengandung karakter tidak valid.",
    )
    .pipe(z.email("Format email kontak tidak valid."))
    .transform((val) => val.toLowerCase()),
  whatsappNumber: z
    .string()
    .trim()
    .superRefine((val, ctx) => {
      const checked = sanitizeWhatsappDigits(val);
      if (!checked.ok) {
        ctx.addIssue({
          code: "custom",
          message: checked.error,
        });
      }
    })
    .transform((val) => {
      const checked = sanitizeWhatsappDigits(val);
      return checked.ok ? checked.value : val;
    }),
  addressId: z
    .string()
    .transform(stripControlChars)
    .pipe(
      z
        .string()
        .min(5, "Alamat (ID) minimal 5 karakter.")
        .max(300, "Alamat (ID) maksimal 300 karakter."),
    ),
  addressEn: z
    .string()
    .transform(stripControlChars)
    .pipe(
      z
        .string()
        .min(5, "Alamat (EN) minimal 5 karakter.")
        .max(300, "Alamat (EN) maksimal 300 karakter."),
    ),
  hoursId: z
    .string()
    .transform(stripControlChars)
    .pipe(
      z
        .string()
        .min(5, "Jam operasional (ID) minimal 5 karakter.")
        .max(160, "Jam operasional (ID) maksimal 160 karakter."),
    ),
  hoursEn: z
    .string()
    .transform(stripControlChars)
    .pipe(
      z
        .string()
        .min(5, "Jam operasional (EN) minimal 5 karakter.")
        .max(160, "Jam operasional (EN) maksimal 160 karakter."),
    ),
  officialShopeeUrl: z
    .string()
    .trim()
    .max(500, "URL toko Shopee maksimal 500 karakter.")
    .optional()
    .nullable()
    .transform((val) => (!val || val.length === 0 ? null : val))
    .refine(
      (val) => val === null || isValidMarketplaceUrl(val, "shopee"),
      "URL toko Shopee harus berupa tautan https:// shopee.co.id atau shp.ee yang valid.",
    ),
  officialTokopediaUrl: z
    .string()
    .trim()
    .max(500, "URL toko Tokopedia maksimal 500 karakter.")
    .optional()
    .nullable()
    .transform((val) => (!val || val.length === 0 ? null : val))
    .refine(
      (val) => val === null || isValidMarketplaceUrl(val, "tokopedia"),
      "URL toko Tokopedia harus berupa tautan https:// tokopedia.com atau tokopedia.link yang valid.",
    ),
});

export const storeAnnouncementSettingsSchema = z
  .object({
    announcementEnabled: z.boolean(),
    announcementTone: z.enum(AnnouncementTone).default(AnnouncementTone.COPPER),
    announcementTextId: z
      .string()
      .optional()
      .nullable()
      .transform((val) => {
        if (!val) return null;
        const cleaned = stripControlChars(val);
        return cleaned.length > 0 ? cleaned : null;
      })
      .refine(
        (val) => val === null || val.length <= 140,
        "Teks pengumuman (ID) maksimal 140 karakter.",
      ),
    announcementTextEn: z
      .string()
      .optional()
      .nullable()
      .transform((val) => {
        if (!val) return null;
        const cleaned = stripControlChars(val);
        return cleaned.length > 0 ? cleaned : null;
      })
      .refine(
        (val) => val === null || val.length <= 140,
        "Teks pengumuman (EN) maksimal 140 karakter.",
      ),
    announcementHref: z
      .string()
      .optional()
      .nullable()
      .superRefine((val, ctx) => {
        const checked = validateSafeAnnouncementHref(val);
        if (!checked.ok) {
          ctx.addIssue({
            code: "custom",
            message: checked.error,
          });
        }
      })
      .transform((val) => {
        const checked = validateSafeAnnouncementHref(val);
        return checked.ok ? checked.value : null;
      }),
    announcementCtaId: z
      .string()
      .optional()
      .nullable()
      .transform((val) => {
        if (!val) return null;
        const cleaned = stripControlChars(val);
        return cleaned.length > 0 ? cleaned : null;
      })
      .refine(
        (val) => val === null || val.length <= 40,
        "Label CTA (ID) maksimal 40 karakter.",
      ),
    announcementCtaEn: z
      .string()
      .optional()
      .nullable()
      .transform((val) => {
        if (!val) return null;
        const cleaned = stripControlChars(val);
        return cleaned.length > 0 ? cleaned : null;
      })
      .refine(
        (val) => val === null || val.length <= 40,
        "Label CTA (EN) maksimal 40 karakter.",
      ),
  })
  .superRefine((data, ctx) => {
    if (data.announcementEnabled) {
      if (!data.announcementTextId || data.announcementTextId.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["announcementTextId"],
          message:
            "Teks pengumuman (ID) wajib diisi minimal 3 karakter saat banner aktif.",
        });
      }
      if (!data.announcementTextEn || data.announcementTextEn.length < 3) {
        ctx.addIssue({
          code: "custom",
          path: ["announcementTextEn"],
          message:
            "Teks pengumuman (EN) wajib diisi minimal 3 karakter saat banner aktif.",
        });
      }
    }

    if (data.announcementHref !== null) {
      if (!data.announcementCtaId || data.announcementCtaId.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["announcementCtaId"],
          message:
            "Label CTA (ID) wajib diisi minimal 2 karakter saat tautan pengumuman diisi.",
        });
      }
      if (!data.announcementCtaEn || data.announcementCtaEn.length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["announcementCtaEn"],
          message:
            "Label CTA (EN) wajib diisi minimal 2 karakter saat tautan pengumuman diisi.",
        });
      }
    } else if (data.announcementCtaId !== null || data.announcementCtaEn !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["announcementHref"],
        message: "Tautan pengumuman wajib diisi jika label CTA diisi.",
      });
    }
  });

export type StoreProfileSettingsInput = z.input<
  typeof storeProfileSettingsSchema
>;
export type ParsedStoreProfileSettings = z.output<
  typeof storeProfileSettingsSchema
>;
export type StoreAnnouncementSettingsInput = z.input<
  typeof storeAnnouncementSettingsSchema
>;
export type ParsedStoreAnnouncementSettings = z.output<
  typeof storeAnnouncementSettingsSchema
>;
