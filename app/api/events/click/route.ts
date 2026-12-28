import { randomUUID } from "node:crypto";
import { extractRequestContextFromHeaders } from "@/lib/audit";
import { isAdminSurface } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumePublicClickRateLimit } from "@/lib/rate-limit";
import {
  getWibDateKey,
  MAX_CLICK_BODY_BYTES,
  OUTBOUND_CLICK_NONE_PRODUCT_KEY,
  outboundClickPayloadSchema,
} from "@/lib/validators/analytics";

const CLICK_API_SECURITY_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy":
    "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
} as const;

const BOT_USER_AGENT_REGEX =
  /\b(?:bot|crawl|crawler|spider|slurp|mediapartners|facebookexternalhit|whatsapp|telegrambot|discordbot|bingpreview|googlebot|bingbot|yandex|baiduspider|duckduckbot|semrush|ahrefs|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot|applebot|headlesschrome|phantomjs|slimerjs|playwright|puppeteer|selenium|python-requests|python-urllib|curl|wget|httpie|scrapy|go-http-client|libwww-perl|java\/|okhttp|axios|node-fetch|undici)\b/i;

const ALLOWED_CONTENT_TYPES = new Set(["application/json", "text/plain"]);

function stealthNotFoundResponse(isHead = false): Response {
  return new Response(isHead ? null : "Not Found", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      ...CLICK_API_SECURITY_HEADERS,
    },
  });
}

function methodNotAllowedResponse(isHead = false): Response {
  if (isAdminSurface()) {
    return stealthNotFoundResponse(isHead);
  }
  return new Response(isHead ? null : JSON.stringify({ ok: false }), {
    status: 405,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Allow: "POST",
      ...CLICK_API_SECURITY_HEADERS,
    },
  });
}

function publicClickJsonError(
  status: 400 | 403 | 413 | 415 | 429,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify({ ok: false }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...CLICK_API_SECURITY_HEADERS,
      ...(extraHeaders ?? {}),
    },
  });
}

function noContentResponse(): Response {
  return new Response(null, {
    status: 204,
    headers: {
      ...CLICK_API_SECURITY_HEADERS,
    },
  });
}

function parseOriginSafe(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function getBlockedAdminOrigins(): Set<string> {
  const blocked = new Set<string>();
  const adminCandidates = [
    process.env.BETTER_AUTH_URL,
    process.env.ADMIN_ORIGIN,
    process.env.NEXT_PUBLIC_ADMIN_AUTH_URL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ];

  for (const item of adminCandidates) {
    const origin = parseOriginSafe(item);
    if (origin) {
      blocked.add(origin);
    }
  }
  return blocked;
}

function isLocalLoopbackOrigin(origin: string): boolean {
  try {
    const host = new URL(origin)
      .hostname.toLowerCase()
      .replace(/^\[|\]$/g, "");
    return host === "localhost" || host === "127.0.0.1" || host === "::1";
  } catch {
    return false;
  }
}

function isDisallowedAdminOrigin(
  origin: string,
  blockedAdminOrigins: Set<string>,
): boolean {
  if (blockedAdminOrigins.has(origin)) {
    return true;
  }
  try {
    const parsed = new URL(origin);
    if (parsed.port === "3001") {
      return true;
    }
  } catch {
    return true;
  }
  return false;
}

function resolveAllowedPublicOrigins(
  request: Request,
  blockedAdminOrigins: Set<string>,
): Set<string> {
  const allowed = new Set<string>();

  const explicitEnvCandidates: Array<string | undefined> = [
    process.env.NEXT_PUBLIC_STOREFRONT_URL,
    process.env.STOREFRONT_INTERNAL_URL,
    ...(process.env.STOREFRONT_PUBLIC_ORIGINS ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ];

  for (const raw of explicitEnvCandidates) {
    const origin = parseOriginSafe(raw);
    if (!origin) {
      continue;
    }
    if (isDisallowedAdminOrigin(origin, blockedAdminOrigins)) {
      continue;
    }
    allowed.add(origin);
  }

  // Di production, JANGAN masukkan request.url jika minimal 1 origin env eksplisit tersedia.
  // Fallback request.url hanya diizinkan pada non-production ATAU saat seluruh env eksplisit
  // kosong DAN hostname request.url adalah loopback lokal (localhost / 127.0.0.1 / ::1).
  const isProd = process.env.NODE_ENV === "production";
  const reqOrigin = parseOriginSafe(request.url);

  if (reqOrigin && !isDisallowedAdminOrigin(reqOrigin, blockedAdminOrigins)) {
    if (!isProd) {
      allowed.add(reqOrigin);
    } else if (allowed.size === 0 && isLocalLoopbackOrigin(reqOrigin)) {
      allowed.add(reqOrigin);
    }
  }

  return allowed;
}

function isPrefetchRequest(headers: Headers): boolean {
  const purposeHeaders = [
    headers.get("purpose"),
    headers.get("sec-purpose"),
    headers.get("x-purpose"),
  ];

  return purposeHeaders.some((value) => {
    if (!value) {
      return false;
    }
    const lower = value.toLowerCase();
    return lower.includes("prefetch") || lower.includes("preview");
  });
}

function isBotOrAutomationUserAgent(rawUa: string | null): boolean {
  if (!rawUa) {
    return true;
  }
  const trimmed = rawUa.trim();
  if (trimmed.length < 8) {
    return true;
  }
  return BOT_USER_AGENT_REGEX.test(trimmed);
}

async function readBoundedBodyText(
  request: Request,
  maxBytes: number,
): Promise<{ ok: true; text: string } | { ok: false; status: 400 | 413 }> {
  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const parsedLen = Number(contentLengthHeader.trim());
    if (
      !Number.isFinite(parsedLen) ||
      !Number.isInteger(parsedLen) ||
      parsedLen < 0 ||
      parsedLen > maxBytes
    ) {
      return { ok: false, status: 413 };
    }
  }

  const body = request.body;
  if (!body) {
    return { ok: false, status: 400 };
  }

  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (!value) {
        continue;
      }

      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder("utf-8", { fatal: false }).decode(combined);
  return { ok: true, text };
}

export async function POST(request: Request): Promise<Response> {
  // 1. Surface guard (defense-in-depth)
  if (isAdminSurface()) {
    return stealthNotFoundResponse();
  }

  // 2. Content-Type guard
  const mediaType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (!ALLOWED_CONTENT_TYPES.has(mediaType)) {
    return publicClickJsonError(415);
  }

  // 3. Origin & Fetch Metadata guard
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite && secFetchSite !== "same-origin") {
    return publicClickJsonError(403);
  }

  const blockedAdminOrigins = getBlockedAdminOrigins();
  const allowedOrigins = resolveAllowedPublicOrigins(
    request,
    blockedAdminOrigins,
  );
  const requestOrigin =
    parseOriginSafe(request.headers.get("origin")) ??
    parseOriginSafe(request.headers.get("referer"));

  if (
    !requestOrigin ||
    isDisallowedAdminOrigin(requestOrigin, blockedAdminOrigins) ||
    !allowedOrigins.has(requestOrigin)
  ) {
    return publicClickJsonError(403);
  }

  // 4. Bot, crawler & prefetch silent filter (zero DB read/write)
  if (
    isPrefetchRequest(request.headers) ||
    isBotOrAutomationUserAgent(request.headers.get("user-agent"))
  ) {
    return noContentResponse();
  }

  // 5. Strict body size guard (<= 512 bytes, stream-capped)
  const bodyResult = await readBoundedBodyText(request, MAX_CLICK_BODY_BYTES);
  if (!bodyResult.ok) {
    return publicClickJsonError(bodyResult.status);
  }

  // 6. Strict Zod validation
  let rawJson: unknown;
  try {
    rawJson = JSON.parse(bodyResult.text);
  } catch {
    return publicClickJsonError(400);
  }

  const parsed = outboundClickPayloadSchema.safeParse(rawJson);
  if (!parsed.success) {
    return publicClickJsonError(400);
  }

  const data = parsed.data;
  const isPdp =
    data.target === "SHOPEE_PDP" || data.target === "TOKOPEDIA_PDP";
  const productId = isPdp ? data.productId : null;
  const productKey = isPdp ? data.productId : OUTBOUND_CLICK_NONE_PRODUCT_KEY;
  const dateKey = getWibDateKey();

  // 7. MariaDB 3-tier public rate limit (isolated table, zero raw IP, zero audit log)
  const reqCtx = extractRequestContextFromHeaders(request.headers);
  const rl = await consumePublicClickRateLimit({
    ipAddress: reqCtx.ipAddress,
    dateKeyWib: dateKey,
    target: data.target,
    productKey,
  });

  if (!rl.allowed) {
    return publicClickJsonError(429, {
      "Retry-After": String(rl.retryAfterSeconds),
    });
  }

  // 8. Active product verification (PDP targets only)
  if (isPdp) {
    const product = await prisma.product.findFirst({
      where: {
        id: data.productId,
        isActive: true,
      },
      select: {
        id: true,
        tokopediaUrl: true,
      },
    });

    if (!product) {
      return publicClickJsonError(400);
    }

    if (data.target === "TOKOPEDIA_PDP" && !product.tokopediaUrl) {
      return publicClickJsonError(400);
    }
  }

  // 9. Atomic daily upsert (WIB Asia/Jakarta, single round-trip, race-free)
  try {
    const rowId = randomUUID();
    await prisma.$executeRaw`
      INSERT INTO outbound_click_daily
        (\`id\`, \`dateKey\`, \`target\`, \`productId\`, \`productKey\`, \`count\`, \`updatedAt\`)
      VALUES
        (${rowId}, ${dateKey}, ${data.target}, ${productId}, ${productKey}, 1, NOW(3))
      ON DUPLICATE KEY UPDATE
        \`count\` = \`count\` + 1,
        \`updatedAt\` = NOW(3)
    `;
  } catch (error) {
    console.error("[events/click] Gagal mencatat klik outbound:", error);
  }

  return noContentResponse();
}

export function GET(): Response {
  return methodNotAllowedResponse();
}

export function HEAD(): Response {
  return methodNotAllowedResponse(true);
}

export function PUT(): Response {
  return methodNotAllowedResponse();
}

export function PATCH(): Response {
  return methodNotAllowedResponse();
}

export function DELETE(): Response {
  return methodNotAllowedResponse();
}

export function OPTIONS(): Response {
  return methodNotAllowedResponse();
}
