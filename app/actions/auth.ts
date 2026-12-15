"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createAdminSession,
  isAdminSurface,
  revokeCurrentAdminSession,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators/auth";

export type LoginActionState = {
  ok: false;
  error: string;
  fieldErrors?: {
    username?: string[];
    password?: string[];
  };
  username?: string;
} | null;

// Dummy scrypt hash (16-byte salt : 64-byte key) to equalize timing when username does not exist
const DUMMY_PASSWORD_HASH =
  "00000000000000000000000000000000:" + "00".repeat(64);

export async function loginAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const rawUsername = String(formData.get("username") ?? "");
  const rawPassword = String(formData.get("password") ?? "");
  const preservedUsername = rawUsername.trim();

  if (!isAdminSurface()) {
    return {
      ok: false,
      error: "Akses login admin tidak tersedia pada port ini.",
      username: preservedUsername,
    };
  }

  const parsed = loginSchema.safeParse({
    username: rawUsername,
    password: rawPassword,
  });

  if (!parsed.success) {
    const flattened = z.flattenError(parsed.error);
    return {
      ok: false,
      error: "Periksa kembali username dan kata sandi Anda.",
      fieldErrors: {
        username: flattened.fieldErrors.username,
        password: flattened.fieldErrors.password,
      },
      username: preservedUsername,
    };
  }

  const admin = await prisma.adminUser.findUnique({
    where: { username: parsed.data.username },
    select: {
      id: true,
      username: true,
      passwordHash: true,
    },
  });

  const isPasswordValid = await verifyPassword(
    parsed.data.password,
    admin?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!admin || !isPasswordValid) {
    return {
      ok: false,
      error: "Username atau kata sandi salah.",
      username: parsed.data.username,
    };
  }

  await createAdminSession(admin.id);
  redirect("/admin");
}

export async function logoutAction(): Promise<never> {
  await revokeCurrentAdminSession();
  redirect("/admin/login");
}
