import {
  AuditCategory,
  AuditStatus,
  CoffeeSize,
  Prisma,
} from "@/generated/prisma/client";
import {
  extractRequestContextFromHeaders,
  sanitizeAuditMetadata,
  writeAdminAuditLog,
  type AdminAuditAction,
} from "@/lib/audit";
import { getAdminSession, isAdminSurface } from "@/lib/auth";
import {
  AUDIT_EXPORT_COLUMNS,
  PRODUCT_EXPORT_COLUMNS,
  serializeRowsToCsv,
  serializeRowsToJson,
  TESTIMONIAL_EXPORT_COLUMNS,
  type AuditLogExportRow,
  type ProductExportRow,
  type TestimonialExportRow,
} from "@/lib/export-serializer";
import { parseGrindOptions } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import { getWibDateKey } from "@/lib/validators/analytics";
import {
  parseAdminExportSearchParams,
  type AuditExportQuery,
  type ProductsExportQuery,
  type TestimonialsExportQuery,
} from "@/lib/validators/export";

const MAX_PRODUCT_EXPORT_ROWS = 2000;
const MAX_TESTIMONIAL_EXPORT_ROWS = 5000;
const MAX_AUDIT_EXPORT_ROWS = 5000;

const EXPORT_SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Frame-Options": "DENY",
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
      ...EXPORT_SECURITY_HEADERS,
    },
  });
}

function exportJsonError(
  status: 400 | 401 | 403 | 405 | 429 | 500,
  error: string,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...EXPORT_SECURITY_HEADERS,
      ...(extraHeaders ?? {}),
    },
  });
}

function methodNotAllowedResponse(): Response {
  if (!isAdminSurface()) {
    return stealthNotFoundResponse();
  }
  return exportJsonError(405, "Method Not Allowed", { Allow: "GET" });
}

async function queryProductsForExport(
  query: ProductsExportQuery,
): Promise<{ rows: ProductExportRow[]; truncated: boolean }> {
  const where: Prisma.ProductWhereInput = {};

  if (query.category !== "ALL") {
    where.category = query.category;
  }
  if (query.status === "ACTIVE") {
    where.isActive = true;
  } else if (query.status === "INACTIVE") {
    where.isActive = false;
  }
  if (query.featured === "FEATURED") {
    where.isFeatured = true;
  } else if (query.featured === "STANDARD") {
    where.isFeatured = false;
  }
  if (query.q) {
    where.OR = [
      { name: { contains: query.q } },
      { slug: { contains: query.q } },
      { origin: { contains: query.q } },
      { notes: { contains: query.q } },
    ];
  }
  if (query.health === "no-image") {
    where.images = { none: {} };
  } else if (query.health === "no-tokopedia") {
    where.tokopediaUrl = null;
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    query.sort === "name-asc"
      ? [{ name: "asc" }]
      : [{ createdAt: "desc" }];

  const rawRows = await prisma.product.findMany({
    where,
    orderBy,
    take: MAX_PRODUCT_EXPORT_ROWS + 1,
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      origin: true,
      roastLevel: true,
      notes: true,
      description: true,
      grindOptions: true,
      shopeeUrl: true,
      tokopediaUrl: true,
      isFeatured: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
      sizes: {
        select: {
          size: true,
          price: true,
          isAvailable: true,
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          url: true,
        },
      },
    },
  });

  const filtered =
    query.health === "incomplete-sizes"
      ? rawRows.filter((row) => {
          const availableCount = row.sizes.filter((s) => s.isAvailable).length;
          return row.sizes.length < 3 || availableCount < 3;
        })
      : rawRows;

  const truncated = filtered.length > MAX_PRODUCT_EXPORT_ROWS;
  const bounded = filtered.slice(0, MAX_PRODUCT_EXPORT_ROWS);

  const mapped: ProductExportRow[] = bounded.map((row) => {
    const sizePrice = (targetSize: CoffeeSize): number | null => {
      const found = row.sizes.find((item) => item.size === targetSize);
      return found ? found.price : null;
    };

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      category: row.category,
      origin: row.origin,
      roastLevel: row.roastLevel,
      notes: row.notes,
      description: row.description,
      grindOptions: parseGrindOptions(row.grindOptions),
      shopeeUrl: row.shopeeUrl,
      tokopediaUrl: row.tokopediaUrl,
      isFeatured: row.isFeatured,
      isActive: row.isActive,
      price100gr: sizePrice(CoffeeSize.G100),
      price500gr: sizePrice(CoffeeSize.G500),
      price1000gr: sizePrice(CoffeeSize.G1000),
      imageCount: row.images.length,
      primaryImageUrl: row.images[0]?.url ?? null,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  });

  if (query.sort === "price-asc" || query.sort === "price-desc") {
    const minPrice = (item: ProductExportRow): number => {
      const prices = [item.price100gr, item.price500gr, item.price1000gr].filter(
        (p): p is number => typeof p === "number",
      );
      return prices.length > 0 ? Math.min(...prices) : Number.MAX_SAFE_INTEGER;
    };

    mapped.sort((a, b) =>
      query.sort === "price-asc"
        ? minPrice(a) - minPrice(b)
        : minPrice(b) - minPrice(a),
    );
  }

  return { rows: mapped, truncated };
}

async function queryTestimonialsForExport(
  query: TestimonialsExportQuery,
): Promise<{ rows: TestimonialExportRow[]; truncated: boolean }> {
  const where: Prisma.TestimonialWhereInput = {};

  if (query.source !== "ALL") {
    where.source = query.source;
  }
  if (query.rating === "5") {
    where.rating = 5;
  } else if (query.rating === "4") {
    where.rating = 4;
  } else if (query.rating === "low") {
    where.rating = { lte: 3 };
  }
  if (query.status === "PUBLISHED") {
    where.isPublished = true;
  } else if (query.status === "HIDDEN") {
    where.isPublished = false;
  }
  if (query.q) {
    where.OR = [
      { authorName: { contains: query.q } },
      { content: { contains: query.q } },
    ];
  }

  const orderBy: Prisma.TestimonialOrderByWithRelationInput[] =
    query.sort === "rating-desc"
      ? [{ rating: "desc" }, { createdAt: "desc" }]
      : query.sort === "rating-asc"
        ? [{ rating: "asc" }, { createdAt: "desc" }]
        : query.sort === "author-asc"
          ? [{ authorName: "asc" }]
          : [{ createdAt: "desc" }];

  const rawRows = await prisma.testimonial.findMany({
    where,
    orderBy,
    take: MAX_TESTIMONIAL_EXPORT_ROWS + 1,
    select: {
      id: true,
      authorName: true,
      source: true,
      rating: true,
      content: true,
      productId: true,
      isPublished: true,
      createdAt: true,
      updatedAt: true,
      product: {
        select: {
          name: true,
        },
      },
    },
  });

  const truncated = rawRows.length > MAX_TESTIMONIAL_EXPORT_ROWS;
  const bounded = rawRows.slice(0, MAX_TESTIMONIAL_EXPORT_ROWS);

  const mapped: TestimonialExportRow[] = bounded.map((row) => ({
    id: row.id,
    authorName: row.authorName,
    source: row.source,
    rating: row.rating,
    content: row.content,
    productId: row.productId,
    productName: row.product?.name ?? null,
    isPublished: row.isPublished,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));

  return { rows: mapped, truncated };
}

async function queryAuditLogsForExport(
  query: AuditExportQuery,
): Promise<{ rows: AuditLogExportRow[]; truncated: boolean }> {
  const where: Prisma.AdminAuditLogWhereInput = {};

  if (query.category !== "ALL") {
    where.category = query.category;
  }
  if (query.status !== "ALL") {
    where.status = query.status;
  }
  if (query.q) {
    where.OR = [
      { action: { contains: query.q } },
      { actorEmail: { contains: query.q } },
      { targetType: { contains: query.q } },
      { targetId: { contains: query.q } },
    ];
  }

  const rawRows = await prisma.adminAuditLog.findMany({
    where,
    orderBy: [{ createdAt: "desc" }],
    take: MAX_AUDIT_EXPORT_ROWS + 1,
    select: {
      id: true,
      createdAt: true,
      category: true,
      action: true,
      status: true,
      actorEmail: true,
      targetType: true,
      targetId: true,
      ipAddress: true,
      userAgent: true,
      metadata: true,
    },
  });

  const truncated = rawRows.length > MAX_AUDIT_EXPORT_ROWS;
  const bounded = rawRows.slice(0, MAX_AUDIT_EXPORT_ROWS);

  const mapped: AuditLogExportRow[] = bounded.map((row) => ({
    id: row.id,
    createdAt: row.createdAt.toISOString(),
    category: row.category,
    action: row.action,
    status: row.status,
    actorEmail: row.actorEmail,
    targetType: row.targetType,
    targetId: row.targetId,
    ipAddress: row.ipAddress,
    userAgent: row.userAgent,
    // Re-sanitasi metadata saat serialisasi (defense-in-depth zero secret leakage)
    metadata: sanitizeAuditMetadata(row.metadata) ?? null,
  }));

  return { rows: mapped, truncated };
}

export async function GET(request: Request): Promise<Response> {
  // 1. Surface guard
  if (!isAdminSurface()) {
    return stealthNotFoundResponse();
  }

  // 2. Cross-site Fetch Metadata guard
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    return exportJsonError(
      403,
      "Permintaan ekspor lintas situs ditolak.",
    );
  }

  // 3. Real-time session guard (JSON 401, bukan HTML redirect)
  const session = await getAdminSession(request.headers);
  if (!session) {
    return exportJsonError(401, "Sesi tidak valid. Silakan masuk kembali.");
  }

  // 4. MariaDB rate limit (data_export + data_export_hourly)
  const reqCtx = extractRequestContextFromHeaders(request.headers);
  const rl = await consumeAdminRateLimit({
    action: "data_export",
    userId: session.user.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: session.user.id,
      actorEmail: session.user.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "export",
      metadata: {
        limitAction: "data_export",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      requestHeaders: request.headers,
    });

    return exportJsonError(
      429,
      `Terlalu banyak permintaan ekspor. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
      { "Retry-After": String(rl.retryAfterSeconds) },
    );
  }

  // 5. Strict Zod query validation
  let searchParams: URLSearchParams;
  try {
    searchParams = new URL(request.url).searchParams;
  } catch {
    return exportJsonError(400, "Parameter query ekspor tidak valid.");
  }

  const parsed = parseAdminExportSearchParams(searchParams);
  if (!parsed.success) {
    return exportJsonError(400, "Parameter query ekspor tidak valid.");
  }

  const query = parsed.data;
  const exportedAt = new Date().toISOString();
  const dateKeyWib = getWibDateKey();

  const { resource, format, ...filters } = query;

  try {
    let bodyText: string;
    let rowCount: number;
    let truncated: boolean;
    let auditAction: AdminAuditAction;

    if (query.resource === "products") {
      const result = await queryProductsForExport(query);
      rowCount = result.rows.length;
      truncated = result.truncated;
      auditAction = "EXPORT_PRODUCTS";
      bodyText =
        format === "csv"
          ? serializeRowsToCsv(PRODUCT_EXPORT_COLUMNS, result.rows)
          : serializeRowsToJson({
              exportedAt,
              resource,
              count: rowCount,
              truncated,
              filters,
              items: result.rows,
            });
    } else if (query.resource === "testimonials") {
      const result = await queryTestimonialsForExport(query);
      rowCount = result.rows.length;
      truncated = result.truncated;
      auditAction = "EXPORT_TESTIMONIALS";
      bodyText =
        format === "csv"
          ? serializeRowsToCsv(TESTIMONIAL_EXPORT_COLUMNS, result.rows)
          : serializeRowsToJson({
              exportedAt,
              resource,
              count: rowCount,
              truncated,
              filters,
              items: result.rows,
            });
    } else {
      const result = await queryAuditLogsForExport(query);
      rowCount = result.rows.length;
      truncated = result.truncated;
      auditAction = "EXPORT_AUDIT_LOGS";
      bodyText =
        format === "csv"
          ? serializeRowsToCsv(AUDIT_EXPORT_COLUMNS, result.rows)
          : serializeRowsToJson({
              exportedAt,
              resource,
              count: rowCount,
              truncated,
              filters,
              items: result.rows,
            });
    }

    await writeAdminAuditLog({
      actorUserId: session.user.id,
      actorEmail: session.user.email,
      action: auditAction,
      category: AuditCategory.EXPORT,
      status: AuditStatus.SUCCESS,
      targetType: "export",
      targetId: resource,
      metadata: {
        format,
        rowCount,
        truncated,
        filters,
      },
      requestHeaders: request.headers,
    });

    const filename = `kopi-rakyat-${resource}-${dateKeyWib}.${format}`;
    const contentType =
      format === "csv"
        ? "text/csv; charset=utf-8"
        : "application/json; charset=utf-8";

    return new Response(bodyText, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        ...EXPORT_SECURITY_HEADERS,
      },
    });
  } catch (error) {
    console.error("[admin/export] Gagal mengekspor data:", resource, error);
    return exportJsonError(500, "Gagal memproses ekspor data. Silakan coba lagi.");
  }
}

export function POST(): Response {
  return methodNotAllowedResponse();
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
