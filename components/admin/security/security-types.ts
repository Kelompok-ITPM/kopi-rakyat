import type { AuditCategory, AuditStatus } from "@/generated/prisma/enums";

export type SecurityTabKey = "account" | "sessions" | "audit";
export type AuditCategoryFilter = AuditCategory | "ALL";
export type AuditStatusFilter = AuditStatus | "ALL";

export interface SerializedSecurityOverview {
  user: {
    id: string;
    name: string;
    email: string;
    twoFactorEnabled: boolean;
  };
  activeSessionCount: number;
  recentFailedLoginsCount: number;
  lastAuditAt: string | null;
}

export interface SerializedActiveSession {
  id: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  ipAddress: string | null;
  userAgent: string | null;
  isCurrent: boolean;
}

export interface SerializedAuditLogItem {
  id: string;
  actorUserId: string | null;
  actorEmail: string | null;
  action: string;
  category: AuditCategory;
  status: AuditStatus;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface SerializedAuditLogPage {
  items: SerializedAuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogFilterState {
  category: AuditCategoryFilter;
  status: AuditStatusFilter;
  search: string;
}

const ID_DATETIME_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

const ID_SHORT_DATETIME_FORMATTER = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Jakarta",
});

export function formatDateTimeId(
  isoString: string | null | undefined,
  includeSeconds = false,
): string {
  if (!isoString) {
    return "—";
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return "—";
  }
  const formatted = includeSeconds
    ? ID_DATETIME_FORMATTER.format(parsed)
    : ID_SHORT_DATETIME_FORMATTER.format(parsed);
  return `${formatted} WIB`;
}

export interface ParsedDeviceSummary {
  browser: string;
  os: string;
  deviceType: "mobile" | "desktop" | "unknown";
  label: string;
}

export function parseUserAgentSummary(
  userAgent: string | null | undefined,
): ParsedDeviceSummary {
  if (!userAgent || !userAgent.trim()) {
    return {
      browser: "Peramban Tidak Dikenal",
      os: "Perangkat Tidak Diketahui",
      deviceType: "unknown",
      label: "Peramban Tidak Dikenal",
    };
  }

  const ua = userAgent;

  let browser = "Peramban Web";
  if (/Edg\//i.test(ua)) {
    browser = "Microsoft Edge";
  } else if (/OPR\/|Opera/i.test(ua)) {
    browser = "Opera";
  } else if (/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) {
    browser = "Google Chrome";
  } else if (/Chromium\//i.test(ua)) {
    browser = "Chromium";
  } else if (/Firefox\//i.test(ua)) {
    browser = "Mozilla Firefox";
  } else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) {
    browser = "Safari";
  } else if (/curl\//i.test(ua)) {
    browser = "cURL / CLI";
  } else if (/node|undici|playwright/i.test(ua)) {
    browser = "Klien Otomasi / HTTP";
  }

  let os = "Sistem Tidak Diketahui";
  let deviceType: "mobile" | "desktop" | "unknown" = "desktop";

  if (/Android/i.test(ua)) {
    os = "Android";
    deviceType = "mobile";
  } else if (/iPhone|iPad|iPod/i.test(ua)) {
    os = /iPad/i.test(ua) ? "iPadOS" : "iOS";
    deviceType = "mobile";
  } else if (/Windows NT/i.test(ua)) {
    os = "Windows";
    deviceType = "desktop";
  } else if (/Mac OS X|Macintosh/i.test(ua)) {
    os = "macOS";
    deviceType = "desktop";
  } else if (/Linux/i.test(ua)) {
    os = "Linux";
    deviceType = "desktop";
  } else {
    deviceType = "unknown";
  }

  return {
    browser,
    os,
    deviceType,
    label: `${browser} di ${os}`,
  };
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  AUTH_LOGIN_SUCCESS: "Login admin berhasil",
  AUTH_LOGIN_FAILED: "Login gagal (kredensial salah)",
  AUTH_LOGIN_BLOCKED_EMAIL: "Login ditolak (email tidak terdaftar)",
  AUTH_LOGOUT: "Keluar dari sesi admin",
  AUTH_2FA_VERIFY_SUCCESS: "Verifikasi 2FA TOTP berhasil",
  AUTH_2FA_VERIFY_FAILED: "Verifikasi 2FA TOTP gagal",
  AUTH_BACKUP_CODE_USED: "Login menggunakan kode cadangan",
  AUTH_BACKUP_CODE_FAILED: "Verifikasi kode cadangan gagal",
  SECURITY_2FA_ENABLED: "2FA TOTP diaktifkan",
  SECURITY_2FA_DISABLED: "2FA TOTP dinonaktifkan",
  SECURITY_BACKUP_CODES_REGENERATED: "Kode cadangan dibuat ulang",
  SECURITY_PASSWORD_CHANGED: "Kata sandi admin diubah",
  SECURITY_PASSWORD_CHANGE_FAILED: "Gagal mengubah kata sandi",
  SECURITY_SESSION_REVOKED: "Sesi perangkat dicabut",
  SECURITY_OTHER_SESSIONS_REVOKED: "Semua sesi perangkat lain dicabut",
  SECURITY_RATE_LIMIT_EXCEEDED: "Batas permintaan terlampaui",
  SECURITY_INVALID_UPLOAD_BLOCKED: "Unggahan file tidak valid diblokir",
  SECURITY_INVALID_PUBLIC_ID_BLOCKED: "Akses publicId Cloudinary diblokir",
  SECURITY_DESTRUCTIVE_CONFIRMATION_FAILED: "Konfirmasi hapus permanen gagal",
  SECURITY_INVALID_SETTINGS_URL_BLOCKED: "URL pengaturan tidak valid diblokir",
  PRODUCT_CREATED: "Produk baru ditambahkan",
  PRODUCT_UPDATED: "Data produk diperbarui",
  PRODUCT_STATUS_TOGGLED: "Status produk diubah",
  PRODUCT_DELETED: "Produk dihapus",
  PRODUCT_BULK_TOGGLED: "Status produk diubah massal",
  PRODUCT_BULK_DELETED: "Produk dihapus massal",
  PRODUCT_DUPLICATED: "Produk diduplikasi (draft)",
  PRODUCT_IMAGES_REORDERED: "Urutan gambar produk diubah",
  TESTIMONIAL_CREATED: "Testimoni baru ditambahkan",
  TESTIMONIAL_UPDATED: "Testimoni diperbarui",
  TESTIMONIAL_PUBLISH_TOGGLED: "Publikasi testimoni diubah",
  TESTIMONIAL_DELETED: "Testimoni dihapus",
  TESTIMONIAL_BULK_TOGGLED: "Publikasi testimoni diubah massal",
  TESTIMONIAL_BULK_DELETED: "Testimoni dihapus massal",
  SETTINGS_PROFILE_UPDATED: "Profil & kontak toko diperbarui",
  SETTINGS_ANNOUNCEMENT_UPDATED: "Banner pengumuman diperbarui",
  EXPORT_PRODUCTS: "Ekspor data produk",
  EXPORT_TESTIMONIALS: "Ekspor data testimoni",
  EXPORT_AUDIT_LOGS: "Ekspor log aktivitas audit",
  MEDIA_UPLOADED: "Gambar produk diunggah",
  MEDIA_EXTERNAL_URL_VALIDATED: "URL gambar eksternal divalidasi",
  MEDIA_DELETED: "Aset media Cloudinary dihapus",
  MEDIA_ORPHAN_SCAN_COMPLETED: "Pemindaian media orphan selesai",
  MEDIA_ORPHAN_CLEANUP: "Media orphan Cloudinary dibersihkan",
};

export function formatAuditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action.replace(/_/g, " ");
}

export function formatSafeMetadataEntries(
  metadata: Record<string, unknown> | null | undefined,
): Array<{ key: string; value: string }> {
  if (!metadata || typeof metadata !== "object") {
    return [];
  }

  const entries: Array<{ key: string; value: string }> = [];
  for (const [key, rawValue] of Object.entries(metadata)) {
    if (rawValue === null || rawValue === undefined || rawValue === "") {
      continue;
    }

    let formattedValue: string;
    if (typeof rawValue === "boolean") {
      formattedValue = rawValue ? "Ya" : "Tidak";
    } else if (typeof rawValue === "number") {
      formattedValue = String(rawValue);
    } else if (typeof rawValue === "string") {
      formattedValue =
        rawValue.length > 64 ? `${rawValue.slice(0, 61)}...` : rawValue;
    } else {
      continue;
    }

    entries.push({ key, value: formattedValue });
    if (entries.length >= 4) {
      break;
    }
  }

  return entries;
}

export function extractTotpSecretFromUri(totpUri: string): string | null {
  try {
    const parsed = new URL(totpUri);
    const secret = parsed.searchParams.get("secret")?.trim();
    return secret || null;
  } catch {
    return null;
  }
}

export function downloadBackupCodesTxt(codes: string[], adminEmail: string): void {
  const lines = [
    "KOPI RAKYAT — KODE CADANGAN 2FA (BACKUP CODES)",
    "================================================",
    `Akun   : ${adminEmail}`,
    `Issuer : Kopi Rakyat`,
    "",
    "Simpan file ini di tempat yang aman (password manager / brankas offline).",
    "Setiap kode cadangan hanya dapat digunakan SATU KALI untuk masuk.",
    "",
    ...codes.map((code, index) => `${String(index + 1).padStart(2, "0")}. ${code}`),
    "",
  ];

  const blob = new Blob([lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "kopi-rakyat-2fa-backup-codes.txt";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
