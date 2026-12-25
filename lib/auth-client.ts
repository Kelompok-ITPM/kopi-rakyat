"use client";

import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

function resolveClientBaseUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_ADMIN_AUTH_URL ?? "http://localhost:3001";
}

export const authClient = createAuthClient({
  baseURL: resolveClientBaseUrl(),
  plugins: [twoFactorClient()],
});

export const {
  signIn,
  signOut,
  useSession,
  changePassword,
  twoFactor,
} = authClient;
