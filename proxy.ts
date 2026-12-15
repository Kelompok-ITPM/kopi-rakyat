import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_SESSION_COOKIE_NAME } from "@/lib/constants";
import { DEFAULT_LOCALE, isValidLocale } from "@/lib/i18n";

export function proxy(request: NextRequest) {
  const surface = process.env.APP_SURFACE === "admin" ? "admin" : "public";
  const { pathname, search } = request.nextUrl;

  if (surface === "admin") {
    if (pathname === "/") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    const isAdminRoute =
      pathname === "/admin" || pathname.startsWith("/admin/");
    if (!isAdminRoute) {
      return new NextResponse("Not Found", { status: 404 });
    }

    const isLoginRoute =
      pathname === "/admin/login" || pathname.startsWith("/admin/login/");
    if (isLoginRoute) {
      return NextResponse.next();
    }

    const hasSessionCookie = Boolean(
      request.cookies.get(ADMIN_SESSION_COOKIE_NAME)?.value,
    );
    if (!hasSessionCookie) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    return NextResponse.next();
  }

  // Public surface (:3000)
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const segments = pathname.split("/").filter(Boolean);
  const firstSegment = segments[0] ?? "";

  if (isValidLocale(firstSegment)) {
    return NextResponse.next();
  }

  const targetPath =
    pathname === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${pathname}`;
  return NextResponse.redirect(new URL(`${targetPath}${search}`, request.url));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|txt|xml)$).*)",
  ],
};
