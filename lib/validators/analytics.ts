import { z } from "zod";

export const OUTBOUND_CLICK_NONE_PRODUCT_KEY = "__none__";
export const MAX_CLICK_BODY_BYTES = 512;
export const ALLOWED_ANALYTICS_RANGES = [7, 30, 90] as const;

export type AnalyticsRangeDays = (typeof ALLOWED_ANALYTICS_RANGES)[number];

export const ANALYTICS_PRODUCT_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export const outboundClickPayloadSchema = z.discriminatedUnion("target", [
  z
    .object({
      target: z.enum(["SHOPEE_PDP", "TOKOPEDIA_PDP"]),
      productId: z
        .string()
        .trim()
        .min(1, "productId wajib diisi.")
        .max(64, "productId terlalu panjang.")
        .regex(ANALYTICS_PRODUCT_ID_REGEX, "productId tidak valid."),
    })
    .strict(),
  z
    .object({
      target: z.enum(["WHATSAPP_FOOTER", "EMAIL_FOOTER"]),
    })
    .strict(),
]);

export type OutboundClickPayload = z.infer<typeof outboundClickPayloadSchema>;

export const analyticsRangeSchema = z.union([
  z.literal(7),
  z.literal(30),
  z.literal(90),
]);

export function normalizeAnalyticsRange(raw?: unknown): AnalyticsRangeDays {
  const num =
    typeof raw === "number"
      ? raw
      : typeof raw === "string"
        ? Number.parseInt(raw.trim(), 10)
        : Number.NaN;

  if (num === 7 || num === 30 || num === 90) {
    return num;
  }
  return 30;
}

const wibDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Mengembalikan tanggal WIB (Asia/Jakarta) dalam format kanonis "YYYY-MM-DD".
 */
export function getWibDateKey(date: Date = new Date()): string {
  return wibDateFormatter.format(date);
}

/**
 * Menghasilkan daftar berurutan `rangeDays` tanggal WIB ("YYYY-MM-DD")
 * berakhir pada hari ini (inklusif).
 */
export function getWibDateKeysForRange(
  rangeDays: AnalyticsRangeDays,
  now: Date = new Date(),
): string[] {
  const todayKey = getWibDateKey(now);
  const [yearStr, monthStr, dayStr] = todayKey.split("-");
  const baseUtcMs = Date.UTC(
    Number(yearStr),
    Number(monthStr) - 1,
    Number(dayStr),
  );

  const keys: string[] = [];
  for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
    const dt = new Date(baseUtcMs - offset * 86_400_000);
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
    const d = String(dt.getUTCDate()).padStart(2, "0");
    keys.push(`${y}-${m}-${d}`);
  }
  return keys;
}
