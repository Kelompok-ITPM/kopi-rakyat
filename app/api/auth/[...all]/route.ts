import { toNextJsHandler } from "better-auth/next-js";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { writeAdminAuditLog } from "@/lib/audit";
import {
  APP_NAME,
  getAdminSession,
  getAuth,
  getConfiguredAdminEmail,
  isAdminSurface,
  type AdminSessionContext,
} from "@/lib/auth";

let cachedHandler: ReturnType<typeof toNextJsHandler> | undefined;

function getAuthHandler() {
  if (!cachedHandler) {
    cachedHandler = toNextJsHandler(getAuth());
  }
  return cachedHandler;
}

const SPOOFABLE_PROXY_HEADERS = [
  "x-forwarded-for",
  "x-real-ip",
  "cf-connecting-ip",
  "x-client-ip",
  "x-vercel-forwarded-for",
  "true-client-ip",
  "forwarded",
] as const;

const PRE_SESSION_AUDIT_PATHS = new Set([
  "/sign-out",
  "/two-factor/verify-totp",
  "/two-factor/disable",
  "/two-factor/generate-backup-codes",
  "/change-password",
]);

function buildSanitizedHeaders(incoming: Headers): Headers {
  const sanitized = new Headers(incoming);
  if (process.env.TRUST_PROXY_HEADERS !== "true") {
    for (const headerName of SPOOFABLE_PROXY_HEADERS) {
      sanitized.delete(headerName);
    }
  }
  return sanitized;
}

function getAuthSubpath(urlString: string): string {
  try {
    const pathname = new URL(urlString).pathname;
    const stripped = pathname.replace(/^\/api\/auth(?=\/|$)/i, "");
    return stripped.replace(/\/+$/, "") || "/";
  } catch {
    return "/";
  }
}

function extractSafePostFields(
  subpath: string,
  bodyText: string,
): { submittedEmail: string | null; revokeOtherSessions: boolean } {
  if (!bodyText) {
    return { submittedEmail: null, revokeOtherSessions: false };
  }

  if (subpath !== "/sign-in/email" && subpath !== "/change-password") {
    return { submittedEmail: null, revokeOtherSessions: false };
  }

  try {
    const parsed = JSON.parse(bodyText) as Record<string, unknown>;
    const submittedEmail =
      subpath === "/sign-in/email" && typeof parsed.email === "string"
        ? parsed.email.trim().toLowerCase() || null
        : null;
    const revokeOtherSessions =
      subpath === "/change-password"
        ? Boolean(parsed.revokeOtherSessions)
        : false;
    return { submittedEmail, revokeOtherSessions };
  } catch {
    return { submittedEmail: null, revokeOtherSessions: false };
  }
}

async function readSafeResponseMetadata(response: Response): Promise<{
  twoFactorRedirect: boolean;
  userId: string | null;
  userEmail: string | null;
}> {
  try {
    const cloned = response.clone();
    const contentType = cloned.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return { twoFactorRedirect: false, userId: null, userEmail: null };
    }

    const body = (await cloned.json()) as Record<string, unknown>;
    const userObj =
      body.user && typeof body.user === "object"
        ? (body.user as Record<string, unknown>)
        : null;

    return {
      twoFactorRedirect: body.twoFactorRedirect === true,
      userId: typeof userObj?.id === "string" ? userObj.id : null,
      userEmail: typeof userObj?.email === "string" ? userObj.email : null,
    };
  } catch {
    return { twoFactorRedirect: false, userId: null, userEmail: null };
  }
}

async function recordAuthHttpAudit(params: {
  subpath: string;
  response: Response;
  sanitizedHeaders: Headers;
  preSession: AdminSessionContext | null;
  submittedEmail: string | null;
  revokeOtherSessions: boolean;
}): Promise<void> {
  const {
    subpath,
    response,
    sanitizedHeaders,
    preSession,
    submittedEmail,
    revokeOtherSessions,
  } = params;

  if (response.status === 429) {
    const retryAfterHeader = response.headers.get("x-retry-after");
    const retryAfterSeconds = retryAfterHeader
      ? Number.parseInt(retryAfterHeader, 10) || 60
      : 60;

    await writeAdminAuditLog({
      actorUserId: preSession?.user.id ?? null,
      actorEmail: preSession?.user.email ?? submittedEmail,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "auth_endpoint",
      targetId: subpath,
      metadata: {
        limitAction: `auth:${subpath}`,
        retryAfterSeconds,
      },
      requestHeaders: sanitizedHeaders,
    });
    return;
  }

  const isSuccess = response.status >= 200 && response.status < 300;
  const respMeta = isSuccess
    ? await readSafeResponseMetadata(response)
    : { twoFactorRedirect: false, userId: null, userEmail: null };

  if (subpath === "/sign-in/email") {
    if (isSuccess) {
      if (!respMeta.twoFactorRedirect) {
        await writeAdminAuditLog({
          actorUserId: respMeta.userId,
          actorEmail: respMeta.userEmail ?? submittedEmail,
          action: "AUTH_LOGIN_SUCCESS",
          category: AuditCategory.AUTH,
          status: AuditStatus.SUCCESS,
          targetType: "session",
          metadata: { twoFactorRequired: false },
          requestHeaders: sanitizedHeaders,
        });
      }
      return;
    }

    const allowedEmail = getConfiguredAdminEmail();
    const isBlockedEmail =
      Boolean(submittedEmail) && submittedEmail !== allowedEmail;

    await writeAdminAuditLog({
      actorEmail: submittedEmail,
      action: isBlockedEmail ? "AUTH_LOGIN_BLOCKED_EMAIL" : "AUTH_LOGIN_FAILED",
      category: AuditCategory.AUTH,
      status: isBlockedEmail ? AuditStatus.BLOCKED : AuditStatus.FAILURE,
      targetType: "auth",
      metadata: {
        reason: isBlockedEmail ? "unauthorized_email" : "invalid_credentials",
      },
      requestHeaders: sanitizedHeaders,
    });
    return;
  }

  if (subpath === "/sign-out") {
    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: preSession?.user.id ?? null,
        actorEmail: preSession?.user.email ?? null,
        action: "AUTH_LOGOUT",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "session",
        targetId: preSession?.session.id ?? null,
        metadata: { sessionId: preSession?.session.id ?? null },
        requestHeaders: sanitizedHeaders,
      });
    }
    return;
  }

  if (subpath === "/two-factor/verify-totp") {
    const isSetupVerification =
      Boolean(preSession) && !preSession?.user.twoFactorEnabled;

    if (isSetupVerification) {
      if (isSuccess) {
        await writeAdminAuditLog({
          actorUserId: preSession?.user.id ?? null,
          actorEmail: preSession?.user.email ?? null,
          action: "SECURITY_2FA_ENABLED",
          category: AuditCategory.SECURITY,
          status: AuditStatus.SUCCESS,
          targetType: "two_factor",
          targetId: preSession?.user.id ?? null,
          metadata: { issuer: APP_NAME },
          requestHeaders: sanitizedHeaders,
        });
      } else {
        await writeAdminAuditLog({
          actorUserId: preSession?.user.id ?? null,
          actorEmail: preSession?.user.email ?? null,
          action: "AUTH_2FA_VERIFY_FAILED",
          category: AuditCategory.AUTH,
          status: AuditStatus.FAILURE,
          targetType: "two_factor",
          metadata: { method: "totp", phase: "setup" },
          requestHeaders: sanitizedHeaders,
        });
      }
      return;
    }

    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: respMeta.userId,
        actorEmail: respMeta.userEmail ?? getConfiguredAdminEmail(),
        action: "AUTH_2FA_VERIFY_SUCCESS",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "two_factor",
        metadata: { method: "totp" },
        requestHeaders: sanitizedHeaders,
      });
      await writeAdminAuditLog({
        actorUserId: respMeta.userId,
        actorEmail: respMeta.userEmail ?? getConfiguredAdminEmail(),
        action: "AUTH_LOGIN_SUCCESS",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "session",
        metadata: { twoFactorRequired: true },
        requestHeaders: sanitizedHeaders,
      });
    } else {
      await writeAdminAuditLog({
        actorEmail: getConfiguredAdminEmail(),
        action: "AUTH_2FA_VERIFY_FAILED",
        category: AuditCategory.AUTH,
        status: AuditStatus.FAILURE,
        targetType: "two_factor",
        metadata: { method: "totp" },
        requestHeaders: sanitizedHeaders,
      });
    }
    return;
  }

  if (subpath === "/two-factor/verify-backup-code") {
    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: respMeta.userId,
        actorEmail: respMeta.userEmail ?? getConfiguredAdminEmail(),
        action: "AUTH_BACKUP_CODE_USED",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "two_factor",
        metadata: { method: "backup_code" },
        requestHeaders: sanitizedHeaders,
      });
      await writeAdminAuditLog({
        actorUserId: respMeta.userId,
        actorEmail: respMeta.userEmail ?? getConfiguredAdminEmail(),
        action: "AUTH_LOGIN_SUCCESS",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "session",
        metadata: { twoFactorRequired: true },
        requestHeaders: sanitizedHeaders,
      });
    } else {
      await writeAdminAuditLog({
        actorEmail: getConfiguredAdminEmail(),
        action: "AUTH_BACKUP_CODE_FAILED",
        category: AuditCategory.AUTH,
        status: AuditStatus.FAILURE,
        targetType: "two_factor",
        metadata: { method: "backup_code" },
        requestHeaders: sanitizedHeaders,
      });
    }
    return;
  }

  if (subpath === "/two-factor/disable") {
    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: preSession?.user.id ?? null,
        actorEmail: preSession?.user.email ?? null,
        action: "SECURITY_2FA_DISABLED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.SUCCESS,
        targetType: "two_factor",
        targetId: preSession?.user.id ?? null,
        metadata: {},
        requestHeaders: sanitizedHeaders,
      });
    }
    return;
  }

  if (subpath === "/two-factor/generate-backup-codes") {
    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: preSession?.user.id ?? null,
        actorEmail: preSession?.user.email ?? null,
        action: "SECURITY_BACKUP_CODES_REGENERATED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.SUCCESS,
        targetType: "two_factor",
        targetId: preSession?.user.id ?? null,
        metadata: { count: 10 },
        requestHeaders: sanitizedHeaders,
      });
    }
    return;
  }

  if (subpath === "/change-password") {
    if (isSuccess) {
      await writeAdminAuditLog({
        actorUserId: preSession?.user.id ?? null,
        actorEmail: preSession?.user.email ?? null,
        action: "SECURITY_PASSWORD_CHANGED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.SUCCESS,
        targetType: "user",
        targetId: preSession?.user.id ?? null,
        metadata: { revokedOtherSessions: revokeOtherSessions },
        requestHeaders: sanitizedHeaders,
      });
    } else {
      await writeAdminAuditLog({
        actorUserId: preSession?.user.id ?? null,
        actorEmail: preSession?.user.email ?? null,
        action: "SECURITY_PASSWORD_CHANGE_FAILED",
        category: AuditCategory.SECURITY,
        status: AuditStatus.FAILURE,
        targetType: "user",
        targetId: preSession?.user.id ?? null,
        metadata: { reason: "invalid_current_password_or_policy" },
        requestHeaders: sanitizedHeaders,
      });
    }
  }
}

export async function GET(request: Request): Promise<Response> {
  if (!isAdminSurface()) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const sanitizedHeaders = buildSanitizedHeaders(request.headers);
  const sanitizedRequest = new Request(request.url, {
    method: "GET",
    headers: sanitizedHeaders,
  });

  const response = await getAuthHandler().GET(sanitizedRequest);

  if (response.status === 429) {
    const subpath = getAuthSubpath(request.url);
    await recordAuthHttpAudit({
      subpath,
      response,
      sanitizedHeaders,
      preSession: null,
      submittedEmail: null,
      revokeOtherSessions: false,
    });
  }

  return response;
}

export async function POST(request: Request): Promise<Response> {
  if (!isAdminSurface()) {
    return new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const subpath = getAuthSubpath(request.url);
  const sanitizedHeaders = buildSanitizedHeaders(request.headers);
  const bodyText = await request.text();
  const { submittedEmail, revokeOtherSessions } = extractSafePostFields(
    subpath,
    bodyText,
  );

  const preSession = PRE_SESSION_AUDIT_PATHS.has(subpath)
    ? await getAdminSession(sanitizedHeaders)
    : null;

  const sanitizedRequest = new Request(request.url, {
    method: "POST",
    headers: sanitizedHeaders,
    body: bodyText.length > 0 ? bodyText : undefined,
  });

  const response = await getAuthHandler().POST(sanitizedRequest);

  await recordAuthHttpAudit({
    subpath,
    response,
    sanitizedHeaders,
    preSession,
    submittedEmail,
    revokeOtherSessions,
  });

  return response;
}
