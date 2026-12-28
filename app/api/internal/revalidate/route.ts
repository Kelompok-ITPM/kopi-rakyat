import { revalidatePath, revalidateTag } from "next/cache";
import { isAdminSurface } from "@/lib/auth";
import {
  INTERNAL_REVALIDATE_HEADER,
  internalRevalidatePayloadSchema,
  verifyInternalRevalidateSecret,
} from "@/lib/revalidate-storefront";

const INTERNAL_SECURITY_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy":
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
} as const;

function stealthNotFoundResponse(isHead = false): Response {
  return new Response(isHead ? null : "Not Found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...INTERNAL_SECURITY_HEADERS,
    },
  });
}

function internalJsonResponse(
  body: { ok: true } | { ok: false; error: string },
  status: 200 | 400,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...INTERNAL_SECURITY_HEADERS,
    },
  });
}

export async function POST(request: Request): Promise<Response> {
  if (isAdminSurface()) {
    return stealthNotFoundResponse();
  }

  const providedSecret = request.headers.get(INTERNAL_REVALIDATE_HEADER);
  if (!verifyInternalRevalidateSecret(providedSecret)) {
    return stealthNotFoundResponse();
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return internalJsonResponse(
      { ok: false, error: "Invalid revalidation payload" },
      400,
    );
  }

  const parsed = internalRevalidatePayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    return internalJsonResponse(
      { ok: false, error: "Invalid revalidation payload" },
      400,
    );
  }

  if (parsed.data.scope === "products") {
    revalidateTag("products", { expire: 0 });
    revalidatePath("/id");
    revalidatePath("/en");
    revalidatePath("/id/katalog");
    revalidatePath("/en/katalog");

    const uniqueSlugs = new Set(parsed.data.slugs ?? []);
    for (const slug of uniqueSlugs) {
      revalidateTag(`product:${slug}`, { expire: 0 });
      revalidatePath(`/id/produk/${slug}`);
      revalidatePath(`/en/produk/${slug}`);
    }
  } else if (parsed.data.scope === "testimonials") {
    revalidateTag("testimonials", { expire: 0 });
    revalidatePath("/id");
    revalidatePath("/en");
    revalidatePath("/id/review");
    revalidatePath("/en/review");

    const uniqueProductIds = new Set(parsed.data.productIds ?? []);
    for (const productId of uniqueProductIds) {
      revalidateTag(`product-testimonials:${productId}`, { expire: 0 });
    }
  } else {
    revalidateTag("store-settings", { expire: 0 });
    revalidatePath("/id", "layout");
    revalidatePath("/en", "layout");

    for (const path of [
      "/id",
      "/en",
      "/id/katalog",
      "/en/katalog",
      "/id/about-us",
      "/en/about-us",
      "/id/review",
      "/en/review",
      "/id/policy",
      "/en/policy",
      "/id/policy/refund",
      "/en/policy/refund",
      "/id/policy/shipping",
      "/en/policy/shipping",
    ]) {
      revalidatePath(path);
    }
  }

  return internalJsonResponse({ ok: true }, 200);
}

export function GET(): Response {
  return stealthNotFoundResponse();
}

export function HEAD(): Response {
  return stealthNotFoundResponse(true);
}

export function PUT(): Response {
  return stealthNotFoundResponse();
}

export function PATCH(): Response {
  return stealthNotFoundResponse();
}

export function DELETE(): Response {
  return stealthNotFoundResponse();
}

export function OPTIONS(): Response {
  return stealthNotFoundResponse();
}
