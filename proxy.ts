import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { ADMIN_COOKIE_PREFIX } from "@/lib/constants";
import { DEFAULT_LOCALE, isValidLocale } from "@/lib/i18n";
import { getAllowedImageDomains } from "@/lib/validators/image-url";

const isProd = process.env.NODE_ENV === "production";
const isDev = process.env.NODE_ENV === "development";

const AUTH_API_CSP =
  "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

function isHttpsRequest(request: NextRequest): boolean {
  if (request.nextUrl.protocol === "https:") {
    return true;
  }
  if (process.env.TRUST_PROXY_HEADERS === "true") {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === "https") {
      return true;
    }
  }
  return false;
}

/**
 * Membangun CSP ketat untuk halaman admin (`/admin/*`).
 *
 * Strategi `script-src`: menggunakan Documented Fallback (`b-7` §4.3)
 * `script-src 'self' 'unsafe-inline'` (tanpa `'unsafe-eval'` di production,
 * tanpa wildcard `*`, tanpa domain eksternal) karena Next.js 16 `cacheComponents: true`
 * mem-prerender static shell PPR (`x-nextjs-prerender: 1`) sehingga 11 tag `<script>`
 * static shell tidak menerima atribut `nonce` per-request.
 */
function buildAdminCsp(request: NextRequest): string {
  const allowedImageOrigins = Array.from(getAllowedImageDomains())
    .map((domain) => `https://${domain}`)
    .join(" ");

  const connectSrc = isDev
    ? "'self' http://localhost:3001 ws://localhost:3001"
    : "'self'";

  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self' 'unsafe-inline'";

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${allowedImageOrigins}`,
    "font-src 'self'",
    `connect-src ${connectSrc}`,
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  // Hanya aktifkan upgrade-insecure-requests pada HTTPS production (bukan HTTP lokal :3001)
  if (isProd && isHttpsRequest(request)) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

function applyBaseSecurityHeaders(response: NextResponse): void {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  );
  if (isProd) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
}

function applyPublicSecurityHeaders(response: NextResponse): NextResponse {
  applyBaseSecurityHeaders(response);
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Cross-Origin-Resource-Policy", "same-site");
  return response;
}

function applyAdminPageSecurityHeaders(
  response: NextResponse,
  cspValue?: string,
): NextResponse {
  applyBaseSecurityHeaders(response);
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "same-origin");
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private",
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  if (cspValue) {
    response.headers.set("Content-Security-Policy", cspValue);
  }
  return response;
}

function applyAuthApiSecurityHeaders(response: NextResponse): NextResponse {
  applyBaseSecurityHeaders(response);
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  response.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private",
  );
  response.headers.set("Pragma", "no-cache");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");
  response.headers.set("Cross-Origin-Resource-Policy", "same-origin");
  response.headers.set("Content-Security-Policy", AUTH_API_CSP);
  return response;
}

function normalizePathnameForGuard(
  rawPathname: string,
): { ok: true; normalized: string } | { ok: false } {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rawPathname);
  } catch {
    return { ok: false };
  }

  const normalized = decoded.replace(/\/{2,}/g, "/").toLowerCase();
  return { ok: true, normalized };
}

function isAdminPath(normalizedPath: string): boolean {
  return normalizedPath === "/admin" || normalizedPath.startsWith("/admin/");
}

function isAuthApiPath(normalizedPath: string): boolean {
  return (
    normalizedPath === "/api/auth" || normalizedPath.startsWith("/api/auth/")
  );
}

function hasTwoFactorChallengeCookie(request: NextRequest): boolean {
  return Boolean(
    request.cookies.get(`__Secure-${ADMIN_COOKIE_PREFIX}.two_factor`)?.value ??
      request.cookies.get(`${ADMIN_COOKIE_PREFIX}.two_factor`)?.value,
  );
}

function plainErrorResponse(
  status: 400 | 404,
  body: string,
  surface: "public" | "admin",
): NextResponse {
  const response = new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
  return surface === "admin"
    ? applyAdminPageSecurityHeaders(response)
    : applyPublicSecurityHeaders(response);
}

export function proxy(request: NextRequest) {
  const surface = process.env.APP_SURFACE === "admin" ? "admin" : "public";
  const rawPathname = (() => {
    try {
      return new URL(request.url).pathname;
    } catch {
      return request.nextUrl.pathname;
    }
  })();
  const { pathname, search } = request.nextUrl;

  const normalizedResult = normalizePathnameForGuard(rawPathname);
  if (!normalizedResult.ok) {
    return plainErrorResponse(400, "Bad Request", surface);
  }

  const norm = normalizedResult.normalized;

  if (surface === "admin") {
    const adminCsp = buildAdminCsp(request);
    if (norm === "/") {
      const redirectResp = NextResponse.redirect(
        new URL("/admin", request.url),
      );
      return applyAdminPageSecurityHeaders(redirectResp, adminCsp);
    }

    if (isAuthApiPath(norm)) {
      return applyAuthApiSecurityHeaders(NextResponse.next());
    }

    if (!isAdminPath(norm)) {
      return plainErrorResponse(404, "Not Found", "admin");
    }

    const isLoginRoute =
      norm === "/admin/login" || norm.startsWith("/admin/login/");
    const isTwoFactorRoute =
      norm === "/admin/2fa" || norm.startsWith("/admin/2fa/");

    const sessionCookie = getSessionCookie(request, {
      cookiePrefix: ADMIN_COOKIE_PREFIX,
    });

    if (isTwoFactorRoute) {
      if (!sessionCookie && !hasTwoFactorChallengeCookie(request)) {
        const redirectResp = NextResponse.redirect(
          new URL("/admin/login", request.url),
        );
        return applyAdminPageSecurityHeaders(redirectResp, adminCsp);
      }
    } else if (!isLoginRoute && !sessionCookie) {
      const redirectResp = NextResponse.redirect(
        new URL("/admin/login", request.url),
      );
      return applyAdminPageSecurityHeaders(redirectResp, adminCsp);
    }

    const response = NextResponse.next();
    return applyAdminPageSecurityHeaders(response, adminCsp);
  }

  // Public surface (:3000)
  if (isAdminPath(norm) || isAuthApiPath(norm)) {
    return plainErrorResponse(404, "Not Found", "public");
  }

  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";

  if (isValidLocale(firstSegment)) {
    return applyPublicSecurityHeaders(NextResponse.next());
  }

  const targetPath =
    pathname === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${pathname}`;
  const redirectResp = NextResponse.redirect(
    new URL(`${targetPath}${search}`, request.url),
  );
  return applyPublicSecurityHeaders(redirectResp);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
  ],
};
