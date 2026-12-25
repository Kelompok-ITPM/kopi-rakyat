"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { extractRequestContext, writeAdminAuditLog } from "@/lib/audit";
import { getAuth, requireAdminAction } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { consumeAdminRateLimit } from "@/lib/rate-limit";
import {
  changePasswordSchema,
  revokeSessionSchema,
  type ChangePasswordInput,
  type RevokeSessionInput,
} from "@/lib/validators/auth";

export type SecurityActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

function mapZodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const flattened = z.flattenError(error);
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      result[key] = messages;
    }
  }
  return result;
}

export async function changeAdminPasswordAction(
  input: ChangePasswordInput,
): Promise<SecurityActionResult<{ revokedOtherSessions: boolean }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const incomingHeaders = await headers();
  const reqCtx = await extractRequestContext(incomingHeaders);

  const rl = await consumeAdminRateLimit({
    action: "security_sensitive",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "user",
      targetId: auth.admin.id,
      metadata: {
        limitAction: "security_sensitive",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      requestHeaders: incomingHeaders,
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_PASSWORD_CHANGE_FAILED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.FAILURE,
      targetType: "user",
      targetId: auth.admin.id,
      metadata: { reason: "validation_failed" },
      requestHeaders: incomingHeaders,
    });
    return {
      ok: false,
      error: "Periksa kembali kata sandi yang dimasukkan.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  const { currentPassword, newPassword, revokeOtherSessions } = parsed.data;

  try {
    await getAuth().api.changePassword({
      headers: incomingHeaders,
      body: {
        currentPassword,
        newPassword,
        revokeOtherSessions,
      },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_PASSWORD_CHANGED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.SUCCESS,
      targetType: "user",
      targetId: auth.admin.id,
      metadata: { revokedOtherSessions: revokeOtherSessions },
      requestHeaders: incomingHeaders,
    });

    revalidatePath("/admin/security");
    return { ok: true, data: { revokedOtherSessions: revokeOtherSessions } };
  } catch (error) {
    console.error("[changeAdminPasswordAction] Gagal mengganti kata sandi:", error);
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_PASSWORD_CHANGE_FAILED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.FAILURE,
      targetType: "user",
      targetId: auth.admin.id,
      metadata: { reason: "invalid_current_password" },
      requestHeaders: incomingHeaders,
    });
    return {
      ok: false,
      error:
        "Kata sandi saat ini tidak sesuai atau sesi tidak lagi segar. Silakan coba lagi.",
    };
  }
}

export async function revokeAdminSessionAction(
  input: RevokeSessionInput,
): Promise<SecurityActionResult<{ revokedSessionId: string }>> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "security_session_revoke",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "session",
      metadata: {
        limitAction: "security_session_revoke",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  const parsed = revokeSessionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "ID sesi tidak valid.",
      fieldErrors: mapZodFieldErrors(parsed.error),
    };
  }

  if (parsed.data.sessionId === auth.session.id) {
    return {
      ok: false,
      error: "Gunakan tombol Keluar untuk mengakhiri sesi yang sedang aktif.",
    };
  }

  try {
    const deleted = await prisma.session.deleteMany({
      where: {
        id: parsed.data.sessionId,
        userId: auth.admin.id,
      },
    });

    if (deleted.count === 0) {
      return {
        ok: false,
        error: "Sesi tidak ditemukan atau sudah berakhir.",
      };
    }

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_SESSION_REVOKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.SUCCESS,
      targetType: "session",
      targetId: parsed.data.sessionId,
      metadata: { revokedSessionId: parsed.data.sessionId },
    });

    revalidatePath("/admin/security");
    return { ok: true, data: { revokedSessionId: parsed.data.sessionId } };
  } catch (error) {
    console.error("[revokeAdminSessionAction] Error:", error);
    return {
      ok: false,
      error: "Gagal mencabut sesi. Silakan coba lagi.",
    };
  }
}

export async function revokeOtherAdminSessionsAction(): Promise<
  SecurityActionResult<{ revokedCount: number }>
> {
  const auth = await requireAdminAction();
  if (!auth.ok) {
    return { ok: false, error: auth.error };
  }

  const reqCtx = await extractRequestContext();
  const rl = await consumeAdminRateLimit({
    action: "security_session_revoke",
    userId: auth.admin.id,
    ipAddress: reqCtx.ipAddress,
  });

  if (!rl.allowed) {
    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_RATE_LIMIT_EXCEEDED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.BLOCKED,
      targetType: "session",
      metadata: {
        limitAction: "security_session_revoke",
        retryAfterSeconds: rl.retryAfterSeconds,
      },
    });
    return {
      ok: false,
      error: `Terlalu banyak permintaan. Silakan coba lagi dalam ${rl.retryAfterSeconds} detik.`,
    };
  }

  try {
    const deleted = await prisma.session.deleteMany({
      where: {
        userId: auth.admin.id,
        id: { not: auth.session.id },
      },
    });

    await writeAdminAuditLog({
      actorUserId: auth.admin.id,
      actorEmail: auth.admin.email,
      action: "SECURITY_OTHER_SESSIONS_REVOKED",
      category: AuditCategory.SECURITY,
      status: AuditStatus.SUCCESS,
      targetType: "session",
      targetId: auth.admin.id,
      metadata: { revokedCount: deleted.count },
    });

    revalidatePath("/admin/security");
    return { ok: true, data: { revokedCount: deleted.count } };
  } catch (error) {
    console.error("[revokeOtherAdminSessionsAction] Error:", error);
    return {
      ok: false,
      error: "Gagal mencabut sesi lainnya. Silakan coba lagi.",
    };
  }
}
