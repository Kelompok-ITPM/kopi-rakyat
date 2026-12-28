import { z } from "zod";
import { TestimonialSource } from "@/generated/prisma/enums";
import {
  destructiveConfirmationSchema,
  MAX_BULK_BATCH_SIZE,
} from "@/lib/validators/product";

export const testimonialPayloadSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, "Nama penulis minimal 2 karakter.")
    .max(80, "Nama penulis maksimal 80 karakter."),
  source: z.enum(TestimonialSource),
  rating: z.coerce
    .number()
    .int("Rating harus berupa bilangan bulat 1 sampai 5.")
    .min(1, "Rating minimal 1 bintang.")
    .max(5, "Rating maksimal 5 bintang."),
  content: z
    .string()
    .trim()
    .min(10, "Isi testimoni minimal 10 karakter.")
    .max(600, "Isi testimoni maksimal 600 karakter."),
  productId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (!val || val.length === 0 ? null : val)),
  isPublished: z.boolean().default(true),
});

export const updateTestimonialSchema = testimonialPayloadSchema.extend({
  id: z.string().trim().min(1, "ID testimoni wajib diisi."),
});

export const toggleTestimonialPublishSchema = z.object({
  id: z.string().trim().min(1, "ID testimoni wajib diisi."),
  isPublished: z.boolean(),
});

const testimonialBulkIdsSchema = z
  .array(z.string().trim().min(1, "ID testimoni tidak valid.").max(64))
  .min(1, "Pilih minimal satu testimoni.")
  .max(
    MAX_BULK_BATCH_SIZE,
    `Maksimal ${MAX_BULK_BATCH_SIZE} testimoni per aksi massal.`,
  )
  .refine(
    (items) => new Set(items).size === items.length,
    "Daftar ID testimoni tidak boleh mengandung duplikat.",
  );

export const deleteTestimonialSchema = z.object({
  id: z.string().trim().min(1, "ID testimoni wajib diisi."),
});

export const bulkToggleTestimonialsSchema = z.object({
  ids: testimonialBulkIdsSchema,
  isPublished: z.boolean(),
});

export const bulkDeleteTestimonialsSchema = z.object({
  ids: testimonialBulkIdsSchema,
  confirmationText: destructiveConfirmationSchema,
});

export type TestimonialFormInput = z.input<typeof testimonialPayloadSchema>;
export type ParsedTestimonialInput = z.output<typeof testimonialPayloadSchema>;
export type UpdateTestimonialFormInput = z.input<
  typeof updateTestimonialSchema
>;
export type ToggleTestimonialPublishInput = z.infer<
  typeof toggleTestimonialPublishSchema
>;
export type DeleteTestimonialInput = z.infer<typeof deleteTestimonialSchema>;
export type BulkToggleTestimonialsInput = z.infer<
  typeof bulkToggleTestimonialsSchema
>;
export type BulkDeleteTestimonialsInput = z.infer<
  typeof bulkDeleteTestimonialsSchema
>;
