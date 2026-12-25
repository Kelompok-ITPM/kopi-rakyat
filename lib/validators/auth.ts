import { z } from "zod";

const COMMON_WEAK_PASSWORDS = new Set([
  "password1234",
  "password12345",
  "123456789012",
  "1234567890123",
  "qwertyuiopas",
  "admin1234567",
  "kopirakyat123",
  "changeme1234",
  "letmein12345",
]);

function meetsPasswordStrengthPolicy(password: string): boolean {
  const lower = password.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return false;
  }

  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  // Passphrase >= 16 karakter tetap wajib memiliki variasi huruf + (angka/simbol/spasi)
  if (password.length >= 16) {
    const classes = Number(hasLetter) + Number(hasDigit) + Number(hasSymbol);
    return classes >= 2;
  }

  // Kata sandi 12–15 karakter wajib kombinasi huruf dan (angka atau simbol)
  return hasLetter && (hasDigit || hasSymbol);
}

export const strongPasswordSchema = z
  .string()
  .min(12, "Kata sandi minimal 12 karakter.")
  .max(128, "Kata sandi maksimal 128 karakter.")
  .refine(
    meetsPasswordStrengthPolicy,
    "Kata sandi terlalu lemah. Gunakan kombinasi huruf dengan angka atau simbol (minimal 12 karakter).",
  );

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .max(255, "Email maksimal 255 karakter.")
    .pipe(z.email("Format email tidak valid."))
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(1, "Kata sandi wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Kata sandi saat ini wajib diisi.")
      .max(128, "Kata sandi maksimal 128 karakter."),
    newPassword: strongPasswordSchema,
    confirmPassword: z
      .string()
      .min(1, "Konfirmasi kata sandi baru wajib diisi.")
      .max(128, "Kata sandi maksimal 128 karakter."),
    revokeOtherSessions: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.newPassword !== data.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Konfirmasi kata sandi baru tidak cocok.",
      });
    }
    if (data.newPassword === data.currentPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
      });
    }
  });

export const verifyTotpSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Kode TOTP harus berupa 6 digit angka."),
  trustDevice: z.boolean().optional().default(false),
});

export const verifyBackupCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .min(6, "Kode cadangan wajib diisi.")
    .max(32, "Format kode cadangan tidak valid.")
    .regex(/^[a-zA-Z0-9-]+$/, "Format kode cadangan tidak valid."),
  trustDevice: z.boolean().optional().default(false),
});

export const twoFactorPasswordSchema = z.object({
  password: z
    .string()
    .min(1, "Kata sandi saat ini wajib diisi.")
    .max(128, "Kata sandi maksimal 128 karakter."),
});

export const revokeSessionSchema = z.object({
  sessionId: z
    .string()
    .trim()
    .min(1, "ID sesi wajib diisi.")
    .max(191, "ID sesi tidak valid."),
});

export type LoginInput = z.input<typeof loginSchema>;
export type ParsedLoginInput = z.output<typeof loginSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type ParsedChangePasswordInput = z.output<typeof changePasswordSchema>;
export type VerifyTotpInput = z.input<typeof verifyTotpSchema>;
export type VerifyBackupCodeInput = z.input<typeof verifyBackupCodeSchema>;
export type TwoFactorPasswordInput = z.input<typeof twoFactorPasswordSchema>;
export type RevokeSessionInput = z.infer<typeof revokeSessionSchema>;
