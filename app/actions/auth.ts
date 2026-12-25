"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuditCategory, AuditStatus } from "@/generated/prisma/client";
import { writeAdminAuditLog } from "@/lib/audit";
import { getAdminSession, getAuth, isAdminSurface } from "@/lib/auth";

export async function logoutAction(): Promise<never> {
  if (isAdminSurface()) {
    const incomingHeaders = await headers();
    const currentSession = await getAdminSession(incomingHeaders);

    try {
      await getAuth().api.signOut({
        headers: incomingHeaders,
      });
    } catch (error) {
      console.error("[logoutAction] Gagal memproses signOut Better Auth:", error);
    }

    if (currentSession) {
      await writeAdminAuditLog({
        actorUserId: currentSession.user.id,
        actorEmail: currentSession.user.email,
        action: "AUTH_LOGOUT",
        category: AuditCategory.AUTH,
        status: AuditStatus.SUCCESS,
        targetType: "session",
        targetId: currentSession.session.id,
        metadata: { sessionId: currentSession.session.id },
        requestHeaders: incomingHeaders,
      });
    }
  }

  redirect("/admin/login");
}
