export const COFFEE_CATEGORIES = ["Robusta", "Arabica", "Excelsa"] as const;
export type CoffeeCategory = (typeof COFFEE_CATEGORIES)[number];

export const COFFEE_SIZES = ["100gr", "500gr", "1000gr"] as const;
export type CoffeeSize = (typeof COFFEE_SIZES)[number];

export const GRIND_OPTIONS = ["Biji Utuh", "Kasar", "Sedang", "Halus"] as const;
export type GrindOption = (typeof GRIND_OPTIONS)[number];

export const TESTIMONIAL_SOURCES = [
  "Shopee",
  "WhatsApp",
  "Google",
  "Lainnya",
] as const;
export type TestimonialSource = (typeof TESTIMONIAL_SOURCES)[number];

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/avif",
  "image/webp",
  "image/jpeg",
  "image/png",
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ADMIN_SESSION_COOKIE_NAME = "kr_admin_session";
export const ADMIN_SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
