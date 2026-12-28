import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";
import {
  AuditCategory,
  AuditStatus,
  Prisma,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

const SENSITIVE_KEY_PATTERN =
  /pass(word)?|secret|token|cookie|auth(orization)?|totp|backup|otp|private|key/i;

const MAX_METADATA_DEPTH = 3;
const MAX_METADATA_STRING_LENGTH = 256;
const MAX_METADATA_ARRAY_LENGTH = 20;
const MAX_USER_AGENT_LENGTH = 512;

export type AdminAuditAction =
  | "AUTH_LOGIN_SUCCESS"
  | "AUTH_LOGIN_FAILED"
  | "AUTH_LOGIN_BLOCKED_EMAIL"
  | "AUTH_LOGOUT"
  | "AUTH_2FA_VERIFY_SUCCESS"
  | "AUTH_2FA_VERIFY_FAILED"
  | "AUTH_BACKUP_CODE_USED"
  | "AUTH_BACKUP_CODE_FAILED"
  | "SECURITY_2FA_ENABLED"
  | "SECURITY_2FA_DISABLED"
  | "SECURITY_BACKUP_CODES_REGENERATED"
  | "SECURITY_PASSWORD_CHANGED"
  | "SECURITY_PASSWORD_CHANGE_FAILED"
  | "SECURITY_SESSION_REVOKED"
  | "SECURITY_OTHER_SESSIONS_REVOKED"
  | "SECURITY_RATE_LIMIT_EXCEEDED"
  | "SECURITY_INVALID_UPLOAD_BLOCKED"
  | "SECURITY_INVALID_PUBLIC_ID_BLOCKED"
  | "SECURITY_DESTRUCTIVE_CONFIRMATION_FAILED"
  | "SECURITY_INVALID_SETTINGS_URL_BLOCKED"
  | "PRODUCT_CREATED"
  | "PRODUCT_UPDATED"
  | "PRODUCT_STATUS_TOGGLED"
  | "PRODUCT_DELETED"
  | "PRODUCT_BULK_TOGGLED"
  | "PRODUCT_BULK_DELETED"
  | "PRODUCT_DUPLICATED"
  | "PRODUCT_IMAGES_REORDERED"
  | "TESTIMONIAL_CREATED"
  | "TESTIMONIAL_UPDATED"
  | "TESTIMONIAL_PUBLISH_TOGGLED"
  | "TESTIMONIAL_DELETED"
  | "TESTIMONIAL_BULK_TOGGLED"
  | "TESTIMONIAL_BULK_DELETED"
  | "SETTINGS_PROFILE_UPDATED"
  | "SETTINGS_ANNOUNCEMENT_UPDATED"
  | "EXPORT_PRODUCTS"
  | "EXPORT_TESTIMONIALS"
  | "EXPORT_AUDIT_LOGS"
  | "MEDIA_UPLOADED"
  | "MEDIA_EXTERNAL_URL_VALIDATED"
  | "MEDIA_DELETED"
  | "MEDIA_ORPHAN_SCAN_COMPLETED"
  | "MEDIA_ORPHAN_CLEANUP";

export interface CappedIdsMetadata {
  count: number;
  sampleIds: string[];
  truncated: boolean;
}

export function buildCappedIdsMetadata(
  ids: readonly string[],
  maxSample = MAX_METADATA_ARRAY_LENGTH,
): CappedIdsMetadata {
  return {
    count: ids.length,
    sampleIds: ids.slice(0, maxSample),
    truncated: ids.length > maxSample,
  };
}

export interface RequestAuditContext {
  ipAddress: string | null;
  userAgent: string | null;
}

export interface AdminAuditLogInput {
  actorUserId?: string | null;
  actorEmail?: string | null;
  action: AdminAuditAction;
  category: AuditCategory;
  status: AuditStatus;
  targetType?: string | null;
  targetId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
  requestHeaders?: Headers;
}

function sanitizeControlChars(value: string, maxLength: number): string {
  return value
    .replace(/[\r\n\t\x00-\x1F\x7F]+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function parseValidatedIp(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  const candidate = raw.trim().replace(/^\[|\]$/g, "");
  if (!candidate || candidate.length > 64) {
    return null;
  }
  return isIP(candidate) !== 0 ? candidate : null;
}

export function extractRequestContextFromHeaders(
  headerSource: Headers,
): RequestAuditContext {
  const trustProxyHeaders = process.env.TRUST_PROXY_HEADERS === "true";

  let ipAddress: string | null = null;
  if (trustProxyHeaders) {
    const cfIp = parseValidatedIp(headerSource.get("cf-connecting-ip"));
    const realIp = parseValidatedIp(headerSource.get("x-real-ip"));
    const forwardedRaw = headerSource.get("x-forwarded-for");
    const firstForwarded = forwardedRaw
      ? parseValidatedIp(forwardedRaw.split(",")[0])
      : null;

    ipAddress = cfIp ?? realIp ?? firstForwarded ?? null;
  }

  const rawUa = headerSource.get("user-agent");
  const userAgent = rawUa
    ? sanitizeControlChars(rawUa, MAX_USER_AGENT_LENGTH) || null
    : null;

  return { ipAddress, userAgent };
}

export async function extractRequestContext(
  requestHeaders?: Headers,
): Promise<RequestAuditContext> {
  if (requestHeaders) {
    return extractRequestContextFromHeaders(requestHeaders);
  }

  try {
    const incomingHeaders = await headers();
    return extractRequestContextFromHeaders(incomingHeaders);
  } catch {
    return { ipAddress: null, userAgent: null };
  }
}

function sanitizeAuditValue(
  value: unknown,
  depth: number,
): Prisma.InputJsonValue | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    return sanitizeControlChars(value, MAX_METADATA_STRING_LENGTH);
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (depth >= MAX_METADATA_DEPTH) {
    return "[TRUNCATED]";
  }
  if (Array.isArray(value)) {
    const items: Array<Prisma.InputJsonValue | null> = [];
    for (const item of value.slice(0, MAX_METADATA_ARRAY_LENGTH)) {
      const sanitizedItem = sanitizeAuditValue(item, depth + 1);
      if (sanitizedItem !== undefined) {
        items.push(sanitizedItem);
      }
    }
    return items;
  }
  if (typeof value === "object") {
    const out: Record<string, Prisma.InputJsonValue | null> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        continue;
      }
      const safeKey = sanitizeControlChars(key, 64);
      if (!safeKey) {
        continue;
      }
      const sanitizedEntry = sanitizeAuditValue(entry, depth + 1);
      if (sanitizedEntry !== undefined) {
        out[safeKey] = sanitizedEntry;
      }
    }
    return out;
  }

  return undefined;
}

export function sanitizeAuditMetadata(
  metadata: Record<string, unknown> | Prisma.JsonValue | null | undefined,
): Prisma.InputJsonValue | undefined {
  if (!metadata || typeof metadata !== "object") {
    return undefined;
  }
  const sanitized = sanitizeAuditValue(metadata, 0);
  if (sanitized === null || sanitized === undefined) {
    return undefined;
  }
  return sanitized;
}

export async function writeAdminAuditLog(
  input: AdminAuditLogInput,
): Promise<void> {
  try {
    const ctx =
      input.ipAddress !== undefined && input.userAgent !== undefined
        ? {
            ipAddress: parseValidatedIp(input.ipAddress),
            userAgent: input.userAgent
              ? sanitizeControlChars(input.userAgent, MAX_USER_AGENT_LENGTH)
              : null,
          }
        : await extractRequestContext(input.requestHeaders);

    const safeActorEmail = input.actorEmail
      ? sanitizeControlChars(input.actorEmail.toLowerCase(), 255) || null
      : null;
    const safeActorUserId = input.actorUserId
      ? sanitizeControlChars(input.actorUserId, 191) || null
      : null;
    const safeTargetType = input.targetType
      ? sanitizeControlChars(input.targetType, 48) || null
      : null;
    const safeTargetId = input.targetId
      ? sanitizeControlChars(input.targetId, 128) || null
      : null;

    const sanitizedMeta = sanitizeAuditMetadata(input.metadata);

    await prisma.adminAuditLog.create({
      data: {
        actorUserId: safeActorUserId,
        actorEmail: safeActorEmail,
        action: input.action,
        category: input.category,
        status: input.status,
        targetType: safeTargetType,
        targetId: safeTargetId,
        ipAddress:
          input.ipAddress !== undefined
            ? parseValidatedIp(input.ipAddress)
            : ctx.ipAddress,
        userAgent:
          input.userAgent !== undefined
            ? input.userAgent
              ? sanitizeControlChars(input.userAgent, MAX_USER_AGENT_LENGTH)
              : null
            : ctx.userAgent,
        metadata: sanitizedMeta,
      },
    });
  } catch (error) {
    console.error("[audit] Gagal menulis AdminAuditLog:", input.action, error);
  }
}
