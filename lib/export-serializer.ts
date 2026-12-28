import type { ExportResource } from "@/lib/validators/export";

/**
 * Deteksi karakter pemicu CSV Formula Injection (CWE-1236 / OWASP),
 * termasuk pasca leading whitespace, control chars, atau UTF-8 BOM.
 */
const CSV_FORMULA_TRIGGER_REGEX = /^[\s\u0000-\u001F\uFEFF]*[=+\-@\t\r]/;

export const UTF8_BOM = "\uFEFF";

export function sanitizeCsvCell(raw: unknown): string {
  let text: string;
  if (raw === null || raw === undefined) {
    text = "";
  } else if (raw instanceof Date) {
    text = raw.toISOString();
  } else if (typeof raw === "object") {
    text = JSON.stringify(raw);
  } else {
    text = String(raw);
  }

  // Hapus NUL byte terlebih dahulu, lalu cek formula SEBELUM normalisasi \r -> \n
  // agar sel yang diawali \r atau \t (termasuk setelah leading whitespace / BOM) selalu terdeteksi
  const withoutNull = text.replace(/\u0000/g, "");
  const isFormulaRisk = CSV_FORMULA_TRIGGER_REGEX.test(withoutNull);

  // Normalisasi CRLF/CR ke LF agar baris CSV tidak terpecah tak terduga
  const normalized = withoutNull.replace(/\r\n?/g, "\n");
  const neutralized = isFormulaRisk ? `'${normalized}` : normalized;

  // RFC 4180 Quoting: wajib quote bila mengandung koma, kutip ganda, newline, atau dinetralkan
  if (isFormulaRisk || /[,"\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export interface ProductExportRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  origin: string;
  roastLevel: string;
  notes: string;
  description: string;
  grindOptions: string[];
  shopeeUrl: string;
  tokopediaUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  price100gr: number | null;
  price500gr: number | null;
  price1000gr: number | null;
  imageCount: number;
  primaryImageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialExportRow {
  id: string;
  authorName: string;
  source: string;
  rating: number;
  content: string;
  productId: string | null;
  productName: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogExportRow {
  id: string;
  createdAt: string;
  category: string;
  action: string;
  status: string;
  actorEmail: string | null;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: unknown;
}

export const PRODUCT_EXPORT_COLUMNS: ReadonlyArray<keyof ProductExportRow> = [
  "id",
  "slug",
  "name",
  "category",
  "origin",
  "roastLevel",
  "notes",
  "description",
  "grindOptions",
  "shopeeUrl",
  "tokopediaUrl",
  "isFeatured",
  "isActive",
  "price100gr",
  "price500gr",
  "price1000gr",
  "imageCount",
  "primaryImageUrl",
  "createdAt",
  "updatedAt",
] as const;

export const TESTIMONIAL_EXPORT_COLUMNS: ReadonlyArray<
  keyof TestimonialExportRow
> = [
  "id",
  "authorName",
  "source",
  "rating",
  "content",
  "productId",
  "productName",
  "isPublished",
  "createdAt",
  "updatedAt",
] as const;

export const AUDIT_EXPORT_COLUMNS: ReadonlyArray<keyof AuditLogExportRow> = [
  "id",
  "createdAt",
  "category",
  "action",
  "status",
  "actorEmail",
  "targetType",
  "targetId",
  "ipAddress",
  "userAgent",
  "metadata",
] as const;

export function serializeRowsToCsv<T extends object>(
  columns: ReadonlyArray<keyof T & string>,
  rows: readonly T[],
): string {
  const headerLine = columns.map((col) => sanitizeCsvCell(col)).join(",");
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const value = row[col];
        if (Array.isArray(value)) {
          return sanitizeCsvCell(value.join("; "));
        }
        return sanitizeCsvCell(value);
      })
      .join(","),
  );

  return `${UTF8_BOM}${[headerLine, ...dataLines].join("\r\n")}\r\n`;
}

export interface ExportJsonEnvelope<T> {
  exportedAt: string;
  resource: ExportResource;
  count: number;
  truncated: boolean;
  filters: Record<string, unknown>;
  items: T[];
}

export function serializeRowsToJson<T>(
  envelope: ExportJsonEnvelope<T>,
): string {
  return JSON.stringify(envelope, null, 2);
}
