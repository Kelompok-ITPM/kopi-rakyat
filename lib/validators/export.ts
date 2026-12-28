import { z } from "zod";
import {
  AuditCategory,
  AuditStatus,
  ProductCategory,
  TestimonialSource,
} from "@/generated/prisma/enums";

export const EXPORT_RESOURCES = ["products", "testimonials", "audit"] as const;
export type ExportResource = (typeof EXPORT_RESOURCES)[number];

export const EXPORT_FORMATS = ["csv", "json"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

const optionalSearchQuery = z
  .string()
  .trim()
  .max(120, "Kata kunci pencarian maksimal 120 karakter.")
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const productsExportQuerySchema = z.object({
  resource: z.literal("products"),
  format: z.enum(EXPORT_FORMATS),
  q: optionalSearchQuery,
  category: z
    .enum(["ALL", ProductCategory.Robusta, ProductCategory.Arabica, ProductCategory.Excelsa])
    .default("ALL"),
  status: z.enum(["ALL", "ACTIVE", "INACTIVE"]).default("ALL"),
  featured: z.enum(["ALL", "FEATURED", "STANDARD"]).default("ALL"),
  health: z
    .enum(["ALL", "no-image", "no-tokopedia", "incomplete-sizes"])
    .default("ALL"),
  sort: z
    .enum(["newest", "name-asc", "price-asc", "price-desc"])
    .default("newest"),
});

export const testimonialsExportQuerySchema = z.object({
  resource: z.literal("testimonials"),
  format: z.enum(EXPORT_FORMATS),
  q: optionalSearchQuery,
  source: z
    .enum([
      "ALL",
      TestimonialSource.Shopee,
      TestimonialSource.WhatsApp,
      TestimonialSource.Google,
      TestimonialSource.Lainnya,
    ])
    .default("ALL"),
  rating: z.enum(["ALL", "5", "4", "low"]).default("ALL"),
  status: z.enum(["ALL", "PUBLISHED", "HIDDEN"]).default("ALL"),
  sort: z
    .enum(["newest", "rating-desc", "rating-asc", "author-asc"])
    .default("newest"),
});

export const auditExportQuerySchema = z.object({
  resource: z.literal("audit"),
  format: z.enum(EXPORT_FORMATS),
  q: optionalSearchQuery,
  category: z
    .enum([
      "ALL",
      AuditCategory.AUTH,
      AuditCategory.SECURITY,
      AuditCategory.PRODUCT,
      AuditCategory.TESTIMONIAL,
      AuditCategory.MEDIA,
      AuditCategory.SETTINGS,
      AuditCategory.EXPORT,
    ])
    .default("ALL"),
  status: z
    .enum([
      "ALL",
      AuditStatus.SUCCESS,
      AuditStatus.FAILURE,
      AuditStatus.BLOCKED,
    ])
    .default("ALL"),
});

export const adminExportQuerySchema = z.discriminatedUnion("resource", [
  productsExportQuerySchema,
  testimonialsExportQuerySchema,
  auditExportQuerySchema,
]);

export type AdminExportQuery = z.infer<typeof adminExportQuerySchema>;
export type ProductsExportQuery = z.infer<typeof productsExportQuerySchema>;
export type TestimonialsExportQuery = z.infer<
  typeof testimonialsExportQuerySchema
>;
export type AuditExportQuery = z.infer<typeof auditExportQuerySchema>;

export function parseAdminExportSearchParams(searchParams: URLSearchParams) {
  const raw: Record<string, string> = {};
  for (const [key, value] of searchParams.entries()) {
    if (value.trim().length > 0) {
      raw[key] = value.trim();
    }
  }
  return adminExportQuerySchema.safeParse(raw);
}
