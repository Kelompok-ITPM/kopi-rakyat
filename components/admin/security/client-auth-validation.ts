/**
 * Pure TypeScript client-side auth/security form validators mirroring
 * `lib/validators/auth.ts` without bundling Zod v4's `Function("")` JIT probe
 * into admin client chunks (preserving 0 CSP `eval` issues under strict CSP).
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOTP_CODE_REGEX = /^\d{6}$/;
const BACKUP_CODE_REGEX = /^[a-zA-Z0-9-]+$/;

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

export function meetsClientPasswordStrengthPolicy(password: string): boolean {
  const lower = password.toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lower)) {
    return false;
  }

  const hasLetter = /[a-zA-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^a-zA-Z0-9]/.test(password);

  if (password.length >= 16) {
    const classes = Number(hasLetter) + Number(hasDigit) + Number(hasSymbol);
    return classes >= 2;
  }

  return hasLetter && (hasDigit || hasSymbol);
}

export function validateLoginClientInput(input: {
  email: string;
  password: string;
}):
  | { ok: true; data: { email: string; password: string } }
  | { ok: false; fieldErrors: { email?: string; password?: string } } {
  const fieldErrors: { email?: string; password?: string } = {};
  const trimmedEmail = input.email.trim().toLowerCase();

  if (!trimmedEmail) {
    fieldErrors.email = "Email wajib diisi.";
  } else if (trimmedEmail.length > 255) {
    fieldErrors.email = "Email maksimal 255 karakter.";
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    fieldErrors.email = "Format email tidak valid.";
  }

  if (!input.password) {
    fieldErrors.password = "Kata sandi wajib diisi.";
  } else if (input.password.length > 128) {
    fieldErrors.password = "Kata sandi maksimal 128 karakter.";
  }

  if (fieldErrors.email || fieldErrors.password) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    data: { email: trimmedEmail, password: input.password },
  };
}

export function validateTotpClientCode(
  rawCode: string,
): { ok: true; code: string } | { ok: false; error: string } {
  const code = rawCode.trim();
  if (!TOTP_CODE_REGEX.test(code)) {
    return { ok: false, error: "Kode TOTP harus berupa 6 digit angka." };
  }
  return { ok: true, code };
}

export function validateBackupClientCode(
  rawCode: string,
): { ok: true; code: string } | { ok: false; error: string } {
  const code = rawCode.trim();
  if (code.length < 6) {
    return { ok: false, error: "Kode cadangan wajib diisi." };
  }
  if (code.length > 32 || !BACKUP_CODE_REGEX.test(code)) {
    return { ok: false, error: "Format kode cadangan tidak valid." };
  }
  return { ok: true, code };
}

export function validateTwoFactorPasswordClientInput(
  password: string,
): { ok: true; password: string } | { ok: false; error: string } {
  if (!password) {
    return { ok: false, error: "Kata sandi saat ini wajib diisi." };
  }
  if (password.length > 128) {
    return { ok: false, error: "Kata sandi maksimal 128 karakter." };
  }
  return { ok: true, password };
}

export function validateChangePasswordClientInput(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  revokeOtherSessions: boolean;
}):
  | {
      ok: true;
      data: {
        currentPassword: string;
        newPassword: string;
        confirmPassword: string;
        revokeOtherSessions: boolean;
      };
    }
  | { ok: false; fieldErrors: Record<string, string[]> } {
  const fieldErrors: Record<string, string[]> = {};
  const addError = (field: string, message: string) => {
    if (!fieldErrors[field]) {
      fieldErrors[field] = [];
    }
    fieldErrors[field].push(message);
  };

  if (!input.currentPassword) {
    addError("currentPassword", "Kata sandi saat ini wajib diisi.");
  } else if (input.currentPassword.length > 128) {
    addError("currentPassword", "Kata sandi maksimal 128 karakter.");
  }

  if (input.newPassword.length < 12) {
    addError("newPassword", "Kata sandi minimal 12 karakter.");
  } else if (input.newPassword.length > 128) {
    addError("newPassword", "Kata sandi maksimal 128 karakter.");
  } else if (!meetsClientPasswordStrengthPolicy(input.newPassword)) {
    addError(
      "newPassword",
      "Kata sandi terlalu lemah. Gunakan kombinasi huruf dengan angka atau simbol (minimal 12 karakter).",
    );
  }

  if (!input.confirmPassword) {
    addError("confirmPassword", "Konfirmasi kata sandi baru wajib diisi.");
  } else if (input.confirmPassword.length > 128) {
    addError("confirmPassword", "Kata sandi maksimal 128 karakter.");
  }

  if (input.newPassword && input.confirmPassword && input.newPassword !== input.confirmPassword) {
    addError("confirmPassword", "Konfirmasi kata sandi baru tidak cocok.");
  }

  if (input.newPassword && input.currentPassword && input.newPassword === input.currentPassword) {
    addError(
      "newPassword",
      "Kata sandi baru harus berbeda dari kata sandi saat ini.",
    );
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return { ok: true, data: input };
}
