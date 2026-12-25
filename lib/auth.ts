import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { writeAdminAuditLog } from "@/lib/audit";
import { ADMIN_COOKIE_PREFIX, ADMIN_SESSION_TTL_SECONDS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";

export const APP_NAME = "Kopi Rakyat";

const PLACEHOLDER_SECRETS = [
  "replace-with",
  "changeme",
  "dev-build-only",
  "your-secret",
  "example",
];

function isProductionBuildPhase(): boolean {
  return process.env.NEXT_PHASE === "phase-production-build";
}

function isLocalhostUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
}

export function getConfiguredAdminEmail(): string {
  const email = (process.env.SEED_ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (email) {
    return email;
  }

  if (isProductionBuildPhase()) {
    return "admin@kopirakyat.id";
  }

  throw new Error("[auth] SEED_ADMIN_EMAIL wajib dikonfigurasi di .env.");
}

function resolveBetterAuthSecret(): string {
  const secret = (process.env.BETTER_AUTH_SECRET ?? "").trim();
  const isProdRuntime =
    process.env.NODE_ENV === "production" && !isProductionBuildPhase();

  const lower = secret.toLowerCase();
  const isPlaceholder =
    !secret ||
    secret.length < 32 ||
    PLACEHOLDER_SECRETS.some((marker) => lower.includes(marker));

  if (!isPlaceholder) {
    return secret;
  }

  if (!isProdRuntime) {
    return secret.length >= 32
      ? secret
      : "dev-build-only-kopi-rakyat-better-auth-secret-32chars";
  }

  throw new Error(
    "[auth] BETTER_AUTH_SECRET wajib dikonfigurasi (minimal 32 karakter acak non-placeholder) di production.",
  );
}

function resolveBaseUrl(): URL {
  const raw = (process.env.BETTER_AUTH_URL ?? "http://localhost:3001").trim();
  let parsed: URL;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error("[auth] BETTER_AUTH_URL bukan URL yang valid.");
  }

  const isProdRuntime =
    process.env.NODE_ENV === "production" && !isProductionBuildPhase();

  if (isProdRuntime && parsed.protocol !== "https:" && !isLocalhostUrl(parsed)) {
    throw new Error(
      "[auth] BETTER_AUTH_URL wajib menggunakan HTTPS di lingkungan production.",
    );
  }

  return parsed;
}

export function getTrustedOrigins(): string[] {
  const origins = new Set<string>();
  const baseUrl = resolveBaseUrl();
  origins.add(baseUrl.origin);

  const extra = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  for (const candidate of extra) {
    try {
      const parsed = new URL(candidate);
      // Jangan pernah mengizinkan origin storefront lokal (:3000) sebagai admin origin
      if (isLocalhostUrl(parsed) && parsed.port === "3000") {
        continue;
      }
      origins.add(parsed.origin);
    } catch {
      // Abaikan entri origin tidak valid
    }
  }

  return Array.from(origins);
}

function createAuthOptions() {
  const isProd = process.env.NODE_ENV === "production";
  const trustProxyHeaders = process.env.TRUST_PROXY_HEADERS === "true";
  const baseUrl = resolveBaseUrl();
  const useSecureCookies = isProd && baseUrl.protocol === "https:";

  return {
    appName: APP_NAME,
    baseURL: baseUrl.toString().replace(/\/+$/, ""),
    secret: resolveBetterAuthSecret(),
    trustedOrigins: getTrustedOrigins(),

    database: prismaAdapter(prisma, {
      provider: "mysql",
    }),

    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
    },

    session: {
      expiresIn: ADMIN_SESSION_TTL_SECONDS, // 86400 detik (24 jam)
      updateAge: 60 * 60 * 6, // 21600 detik (6 jam)
      freshAge: 60 * 15, // 900 detik (15 menit)
      cookieCache: {
        enabled: false,
      },
    },

    rateLimit: {
      enabled: true,
      storage: "database" as const,
      modelName: "rateLimit",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": {
          window: 60 * 15,
          max: 5,
        },
        "/two-factor/verify-totp": {
          window: 60 * 5,
          max: 5,
        },
        "/two-factor/verify-backup-code": {
          window: 60 * 5,
          max: 5,
        },
        "/change-password": {
          window: 60 * 15,
          max: 5,
        },
        "/two-factor/enable": {
          window: 60 * 15,
          max: 10,
        },
        "/two-factor/disable": {
          window: 60 * 15,
          max: 5,
        },
        "/two-factor/generate-backup-codes": {
          window: 60 * 15,
          max: 5,
        },
      },
    },

    advanced: {
      cookiePrefix: ADMIN_COOKIE_PREFIX,
      useSecureCookies,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax" as const,
        path: "/",
        secure: useSecureCookies,
      },
      ipAddress: {
        ipAddressHeaders: trustProxyHeaders
          ? ["cf-connecting-ip", "x-real-ip", "x-forwarded-for"]
          : [],
        disableIpTracking: false,
      },
    },

    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const allowedEmail = getConfiguredAdminEmail();
            const normalized = user.email.trim().toLowerCase();
            if (normalized !== allowedEmail) {
              await writeAdminAuditLog({
                actorEmail: normalized,
                action: "AUTH_LOGIN_BLOCKED_EMAIL",
                category: AuditCategory.AUTH,
                status: AuditStatus.BLOCKED,
                metadata: { reason: "unauthorized_email_signup" },
              });
              throw new APIError("FORBIDDEN", {
                message: "Pendaftaran akun baru dinonaktifkan.",
              });
            }

            const existingCount = await prisma.user.count();
            if (existingCount > 0) {
              throw new APIError("FORBIDDEN", {
                message: "Hanya satu akun admin yang diizinkan.",
              });
            }

            return { data: { ...user, email: normalized } };
          },
        },
      },
      session: {
        create: {
          before: async (session) => {
            const allowedEmail = getConfiguredAdminEmail();
            const user = await prisma.user.findUnique({
              where: { id: session.userId },
              select: { id: true, email: true },
            });

            if (!user || user.email.trim().toLowerCase() !== allowedEmail) {
              await writeAdminAuditLog({
                actorUserId: user?.id ?? null,
                actorEmail: user?.email ?? null,
                action: "AUTH_LOGIN_BLOCKED_EMAIL",
                category: AuditCategory.AUTH,
                status: AuditStatus.BLOCKED,
                metadata: { reason: "unauthorized_email" },
              });
              throw new APIError("FORBIDDEN", {
                message: "Akun tidak diizinkan mengakses panel admin.",
              });
            }

            return { data: session };
          },
        },
      },
    },

    plugins: [
      twoFactor({
        issuer: APP_NAME,
        totpOptions: {
          digits: 6,
          period: 30,
        },
        backupCodeOptions: {
          amount: 10,
          length: 10,
          storeBackupCodes: "encrypted" as const,
        },
      }),
      // nextCookies() WAJIB berada di urutan paling akhir untuk Next.js 16 App Router
      nextCookies(),
    ],
  } satisfies BetterAuthOptions;
}

function createAuthInstance() {
  return betterAuth(createAuthOptions());
}

export type AuthInstance = ReturnType<typeof createAuthInstance>;

const globalForAuth = globalThis as typeof globalThis & {
  __kopiRakyatBetterAuth?: AuthInstance;
};

/**
 * Lazy singleton agar `next build` tidak gagal mengevaluasi Better Auth
 * saat module graph diimpor sebelum env runtime tersedia.
 */
export function getAuth(): AuthInstance {
  if (!globalForAuth.__kopiRakyatBetterAuth) {
    globalForAuth.__kopiRakyatBetterAuth = createAuthInstance();
  }
  return globalForAuth.__kopiRakyatBetterAuth;
}

export const auth: AuthInstance = new Proxy({} as AuthInstance, {
  get(_target, prop, receiver) {
    const instance = getAuth();
    const value = Reflect.get(instance, prop, receiver);
    return typeof value === "function" ? value.bind(instance) : value;
  },
  has(_target, prop) {
    return Reflect.has(getAuth(), prop);
  },
});

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  twoFactorEnabled: boolean;
}

export interface AdminSessionMeta {
  id: string;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AdminSessionContext {
  user: AdminSessionUser;
  session: AdminSessionMeta;
}

export function isAdminSurface(): boolean {
  return process.env.APP_SURFACE === "admin";
}

export async function getAdminSession(
  requestHeaders?: Headers,
): Promise<AdminSessionContext | null> {
  if (!isAdminSurface()) {
    return null;
  }

  try {
    const incomingHeaders = requestHeaders ?? (await headers());
    const result = await getAuth().api.getSession({
      headers: incomingHeaders,
    });

    if (!result?.user || !result?.session) {
      return null;
    }

    const allowedEmail = getConfiguredAdminEmail();
    if (result.user.email.trim().toLowerCase() !== allowedEmail) {
      return null;
    }

    return {
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        twoFactorEnabled: Boolean(result.user.twoFactorEnabled),
      },
      session: {
        id: result.session.id,
        expiresAt: new Date(result.session.expiresAt),
        ipAddress: result.session.ipAddress ?? null,
        userAgent: result.session.userAgent ?? null,
      },
    };
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<AdminSessionContext> {
  if (!isAdminSurface()) {
    notFound();
  }

  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return session;
}

export async function requireAdminAction(): Promise<
  | { ok: true; admin: AdminSessionUser; session: AdminSessionMeta }
  | { ok: false; error: string }
> {
  if (!isAdminSurface()) {
    return {
      ok: false,
      error: "Akses admin tidak tersedia pada permukaan aplikasi ini.",
    };
  }

  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false,
      error: "Sesi tidak valid. Silakan masuk kembali.",
    };
  }

  return {
    ok: true,
    admin: session.user,
    session: session.session,
  };
}
