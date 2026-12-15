import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import {
  ADMIN_SESSION_COOKIE_NAME,
  ADMIN_SESSION_TTL_MS,
} from "@/lib/constants";
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "@/lib/password";
import { prisma } from "@/lib/prisma";

export { hashPassword, verifyPassword };

export interface AdminSessionUser {
  id: string;
  username: string;
}

export function isAdminSurface(): boolean {
  return process.env.APP_SURFACE === "admin";
}

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  if (!isAdminSurface()) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  const tokenHash = hashSessionToken(token);
  const session = await prisma.adminSession.findUnique({
    where: { tokenHash },
    select: {
      id: true,
      expiresAt: true,
      admin: {
        select: {
          id: true,
          username: true,
        },
      },
    },
  });

  if (!session) {
    return null;
  }

  if (session.expiresAt <= new Date()) {
    await prisma.adminSession
      .delete({ where: { id: session.id } })
      .catch(() => undefined);
    return null;
  }

  return session.admin;
}

export async function requireAdmin(): Promise<AdminSessionUser> {
  if (!isAdminSurface()) {
    notFound();
  }

  const admin = await getAdminSession();
  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

export async function requireAdminAction(): Promise<
  { ok: true; admin: AdminSessionUser } | { ok: false; error: string }
> {
  if (!isAdminSurface()) {
    return {
      ok: false,
      error: "Akses admin tidak tersedia pada permukaan aplikasi ini.",
    };
  }

  const admin = await getAdminSession();
  if (!admin) {
    return {
      ok: false,
      error: "Sesi tidak valid. Silakan masuk kembali.",
    };
  }

  return { ok: true, admin };
}

export async function createAdminSession(adminId: string): Promise<void> {
  const now = new Date();
  await prisma.adminSession.deleteMany({
    where: {
      adminId,
      expiresAt: { lte: now },
    },
  });

  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(now.getTime() + ADMIN_SESSION_TTL_MS);

  await prisma.adminSession.create({
    data: {
      tokenHash,
      adminId,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    expires: expiresAt,
  });
}

export async function revokeCurrentAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE_NAME)?.value;

  if (token) {
    const tokenHash = hashSessionToken(token);
    await prisma.adminSession
      .deleteMany({ where: { tokenHash } })
      .catch(() => undefined);
  }

  cookieStore.delete(ADMIN_SESSION_COOKIE_NAME);
}
