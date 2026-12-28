import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const INTERNAL_REVALIDATE_HEADER = "x-internal-revalidate-secret";

const REVALIDATE_SECRET_CONTEXT = "kopi-rakyat:internal-revalidate:v1";
const MIN_SECRET_LENGTH = 32;
export const MAX_REVALIDATE_ITEMS = 50;
const REVALIDATE_TIMEOUT_MS = 3000;
const DEFAULT_STOREFRONT_INTERNAL_ORIGIN = "http://127.0.0.1:3000";

export const PRODUCT_SLUG_REVALIDATE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const PRODUCT_ID_REVALIDATE_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

export const internalRevalidatePayloadSchema = z.discriminatedUnion("scope", [
  z
    .object({
      scope: z.literal("products"),
      slugs: z
        .array(
          z.string().min(1).max(140).regex(PRODUCT_SLUG_REVALIDATE_REGEX),
        )
        .max(MAX_REVALIDATE_ITEMS)
        .optional(),
    })
    .strict(),
  z
    .object({
      scope: z.literal("testimonials"),
      productIds: z
        .array(z.string().regex(PRODUCT_ID_REVALIDATE_REGEX))
        .max(MAX_REVALIDATE_ITEMS)
        .optional(),
    })
    .strict(),
  z
    .object({
      scope: z.literal("store-settings"),
    })
    .strict(),
]);

export type InternalRevalidatePayload = z.infer<
  typeof internalRevalidatePayloadSchema
>;

function resolveInternalRevalidateSecret(): string | null {
  const explicitSecret = (process.env.INTERNAL_REVALIDATE_SECRET ?? "").trim();
  if (explicitSecret.length >= MIN_SECRET_LENGTH) {
    return explicitSecret;
  }

  const betterAuthSecret = (process.env.BETTER_AUTH_SECRET ?? "").trim();
  if (betterAuthSecret.length >= MIN_SECRET_LENGTH) {
    return createHmac("sha256", betterAuthSecret)
      .update(REVALIDATE_SECRET_CONTEXT)
      .digest("hex");
  }

  return null;
}

function sha256Digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export function verifyInternalRevalidateSecret(
  providedHeader: string | null,
): boolean {
  if (typeof providedHeader !== "string") {
    return false;
  }

  const trimmed = providedHeader.trim();
  if (trimmed.length === 0) {
    return false;
  }

  const expected = resolveInternalRevalidateSecret();
  if (!expected) {
    return false;
  }

  const providedHash = sha256Digest(trimmed);
  const expectedHash = sha256Digest(expected);
  return timingSafeEqual(providedHash, expectedHash);
}

function isLocalLoopbackHostname(hostname: string): boolean {
  const normalized = hostname.toLowerCase();
  return (
    normalized === "localhost" ||
    normalized === "127.0.0.1" ||
    normalized === "::1" ||
    normalized === "[::1]"
  );
}

export function resolveStorefrontInternalOrigin(): string | null {
  const candidate =
    (process.env.STOREFRONT_INTERNAL_URL ?? "").trim() ||
    (process.env.NEXT_PUBLIC_STOREFRONT_URL ?? "").trim() ||
    DEFAULT_STOREFRONT_INTERNAL_ORIGIN;

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.username || parsed.password) {
    return null;
  }

  if (parsed.protocol === "http:") {
    if (!isLocalLoopbackHostname(parsed.hostname)) {
      return null;
    }
  } else if (parsed.protocol !== "https:") {
    return null;
  }

  if (!parsed.hostname) {
    return null;
  }

  return parsed.origin.replace(/\/+$/, "");
}

function sanitizeRevalidateItems(
  items: readonly string[] | undefined,
  pattern: RegExp,
  maxLength: number,
): string[] {
  if (!items || items.length === 0) {
    return [];
  }

  const unique: string[] = [];
  const seen = new Set<string>();

  for (const raw of items) {
    const trimmed = raw.trim();
    if (
      !trimmed ||
      trimmed.length > maxLength ||
      !pattern.test(trimmed) ||
      seen.has(trimmed)
    ) {
      continue;
    }
    seen.add(trimmed);
    unique.push(trimmed);
    if (unique.length >= MAX_REVALIDATE_ITEMS) {
      break;
    }
  }

  return unique;
}

export async function notifyStorefrontRevalidate(
  payload: InternalRevalidatePayload,
): Promise<boolean> {
  const normalizedPayload: InternalRevalidatePayload =
    payload.scope === "products"
      ? (() => {
          const slugs = sanitizeRevalidateItems(
            payload.slugs,
            PRODUCT_SLUG_REVALIDATE_REGEX,
            140,
          );
          return slugs.length > 0
            ? { scope: "products", slugs }
            : { scope: "products" };
        })()
      : payload.scope === "testimonials"
        ? (() => {
            const productIds = sanitizeRevalidateItems(
              payload.productIds,
              PRODUCT_ID_REVALIDATE_REGEX,
              64,
            );
            return productIds.length > 0
              ? { scope: "testimonials", productIds }
              : { scope: "testimonials" };
          })()
        : { scope: "store-settings" };

  const secret = resolveInternalRevalidateSecret();
  if (!secret) {
    console.warn(
      `[revalidate-storefront] Secret internal tidak tersedia; melewati revalidasi scope="${normalizedPayload.scope}".`,
    );
    return false;
  }

  const origin = resolveStorefrontInternalOrigin();
  if (!origin) {
    console.warn(
      `[revalidate-storefront] Origin storefront internal tidak valid; melewati revalidasi scope="${normalizedPayload.scope}".`,
    );
    return false;
  }

  try {
    const response = await fetch(`${origin}/api/internal/revalidate`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [INTERNAL_REVALIDATE_HEADER]: secret,
      },
      body: JSON.stringify(normalizedPayload),
      cache: "no-store",
      signal: AbortSignal.timeout(REVALIDATE_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.warn(
        `[revalidate-storefront] Storefront mengembalikan HTTP ${response.status} untuk scope="${normalizedPayload.scope}".`,
      );
      return false;
    }

    return true;
  } catch (error) {
    const reason = error instanceof Error ? error.name : "unknown_error";
    console.warn(
      `[revalidate-storefront] Gagal memicu revalidasi storefront untuk scope="${normalizedPayload.scope}" (${reason}).`,
    );
    return false;
  }
}
