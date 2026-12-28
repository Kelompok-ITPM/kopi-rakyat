import type { NextConfig } from "next";
import { getAllowedImageDomains } from "./lib/validators/image-url";

const isProd = process.env.NODE_ENV === "production";

const allowedImageRemotePatterns = Array.from(getAllowedImageDomains()).map(
  (hostname) => ({
    protocol: "https" as const,
    hostname,
    pathname: "/**",
  }),
);

const isHttpsProd =
  isProd && (process.env.BETTER_AUTH_URL ?? "").trim().startsWith("https://");

const hstsHeader = isHttpsProd
  ? [
      {
        key: "Strict-Transport-Security",
        value: "max-age=31536000; includeSubDomains",
      },
    ]
  : [];

const baseSecurityHeaders = [
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "same-site",
  },
  ...hstsHeader,
];

const adminPageSecurityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "same-origin",
  },
  {
    key: "Cache-Control",
    value: "no-store, no-cache, must-revalidate, private",
  },
  {
    key: "Pragma",
    value: "no-cache",
  },
  {
    key: "X-Robots-Tag",
    value: "noindex, nofollow, noarchive",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "same-origin",
  },
];

const authApiSecurityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Referrer-Policy",
    value: "no-referrer",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Cache-Control",
    value: "no-store, no-cache, must-revalidate, private",
  },
  {
    key: "Pragma",
    value: "no-cache",
  },
  {
    key: "X-Robots-Tag",
    value: "noindex, nofollow, noarchive",
  },
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "same-origin",
  },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  experimental: {
    agentFeedback: process.env.NODE_ENV === "development",
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns: allowedImageRemotePatterns,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: baseSecurityHeaders,
      },
      {
        source: "/admin",
        headers: adminPageSecurityHeaders,
      },
      {
        source: "/admin/:path*",
        headers: adminPageSecurityHeaders,
      },
      {
        source: "/api/auth",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/auth/:path*",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/internal",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/internal/:path*",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/admin",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/admin/:path*",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/events",
        headers: authApiSecurityHeaders,
      },
      {
        source: "/api/events/:path*",
        headers: authApiSecurityHeaders,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
