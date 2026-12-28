"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  X,
} from "lucide-react";
import { changeAdminPasswordAction } from "@/app/actions/security";
import {
  validateChangePasswordClientInput,
  validateTotpClientCode,
  validateTwoFactorPasswordClientInput,
} from "@/components/admin/security/client-auth-validation";
import {
  downloadBackupCodesTxt,
  extractTotpSecretFromUri,
} from "@/components/admin/security/security-types";
import { TotpQrCode } from "@/components/admin/security/totp-qr-code";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

interface AccountSecurityTabProps {
  adminName: string;
  adminEmail: string;
  twoFactorEnabled: boolean;
}

interface TwoFactorSetupPayload {
  totpURI: string;
  secret: string | null;
  backupCodes: string[];
}

interface BannerMessage {
  type: "success" | "error";
  message: string;
}

function PasswordToggleButton({
  visible,
  onToggle,
  disabled,
  labelPrefix,
}: {
  visible: boolean;
  onToggle: () => void;
  disabled?: boolean;
  labelPrefix: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={
        visible
          ? `Sembunyikan ${labelPrefix}`
          : `Tampilkan ${labelPrefix}`
      }
      aria-pressed={visible}
      className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper disabled:pointer-events-none disabled:opacity-50"
    >
      {visible ? (
        <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}

export function AccountSecurityTab({
  adminName,
  adminEmail,
  twoFactorEnabled,
}: AccountSecurityTabProps) {
  const router = useRouter();
  const [, startRefresh] = useTransition();
  const idPrefix = useId();

  // ---- 2FA Enable Flow State ----
  const [twoFactorBanner, setTwoFactorBanner] = useState<BannerMessage | null>(
    null,
  );
  const [enablePassword, setEnablePassword] = useState("");
  const [showEnablePassword, setShowEnablePassword] = useState(false);
  const [isStartingSetup, setIsStartingSetup] = useState(false);
  const [setupData, setSetupData] = useState<TwoFactorSetupPayload | null>(
    null,
  );
  const [backupCodesSaved, setBackupCodesSaved] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [isVerifyingSetup, setIsVerifyingSetup] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedBackupCodes, setCopiedBackupCodes] = useState(false);

  // ---- 2FA Regenerate Backup Codes Dialog State ----
  const [regenDialogOpen, setRegenDialogOpen] = useState(false);
  const [regenPassword, setRegenPassword] = useState("");
  const [showRegenPassword, setShowRegenPassword] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [regeneratedCodes, setRegeneratedCodes] = useState<string[] | null>(
    null,
  );
  const [copiedRegenCodes, setCopiedRegenCodes] = useState(false);

  // ---- 2FA Disable Dialog State ----
  const [disableDialogOpen, setDisableDialogOpen] = useState(false);
  const [disablePassword, setDisablePassword] = useState("");
  const [showDisablePassword, setShowDisablePassword] = useState(false);
  const [isDisabling, setIsDisabling] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);

  // ---- Change Password Form State ----
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordBanner, setPasswordBanner] = useState<BannerMessage | null>(
    null,
  );
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<
    Record<string, string[]>
  >({});

  async function copyTextToClipboard(
    text: string,
    onCopied: (flag: boolean) => void,
  ) {
    try {
      await navigator.clipboard.writeText(text);
      onCopied(true);
      window.setTimeout(() => onCopied(false), 2000);
    } catch {
      onCopied(false);
    }
  }

  async function handleStartTwoFactorSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isStartingSetup) {
      return;
    }

    setTwoFactorBanner(null);

    const parsed = validateTwoFactorPasswordClientInput(enablePassword);
    if (!parsed.ok) {
      setTwoFactorBanner({
        type: "error",
        message: parsed.error,
      });
      return;
    }

    setIsStartingSetup(true);
    try {
      const result = await authClient.twoFactor.enable({
        password: parsed.password,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setTwoFactorBanner({
            type: "error",
            message:
              "Terlalu banyak permintaan aktivasi 2FA. Silakan coba lagi beberapa menit lagi.",
          });
        } else {
          setTwoFactorBanner({
            type: "error",
            message:
              "Kata sandi saat ini tidak sesuai atau permintaan tidak dapat diproses.",
          });
        }
        return;
      }

      const payload = result.data as
        | { totpURI?: string; backupCodes?: string[] }
        | null
        | undefined;
      if (!payload?.totpURI) {
        setTwoFactorBanner({
          type: "error",
          message: "Gagal membuat konfigurasi QR 2FA. Silakan coba lagi.",
        });
        return;
      }

      setSetupData({
        totpURI: payload.totpURI,
        secret: extractTotpSecretFromUri(payload.totpURI),
        backupCodes: Array.isArray(payload.backupCodes)
          ? payload.backupCodes
          : [],
      });
      setEnablePassword("");
      setShowEnablePassword(false);
      setBackupCodesSaved(false);
      setVerifyCode("");
      setTwoFactorBanner(null);
    } catch {
      setTwoFactorBanner({
        type: "error",
        message: "Gagal menghubungi layanan 2FA. Silakan coba lagi.",
      });
    } finally {
      setIsStartingSetup(false);
    }
  }

  async function handleVerifyTwoFactorSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isVerifyingSetup || !setupData) {
      return;
    }

    setTwoFactorBanner(null);

    if (!backupCodesSaved) {
      setTwoFactorBanner({
        type: "error",
        message:
          "Konfirmasi terlebih dahulu bahwa Anda telah menyimpan 10 kode cadangan di tempat yang aman.",
      });
      return;
    }

    const parsed = validateTotpClientCode(verifyCode);
    if (!parsed.ok) {
      setTwoFactorBanner({
        type: "error",
        message: parsed.error,
      });
      return;
    }

    setIsVerifyingSetup(true);
    try {
      const result = await authClient.twoFactor.verifyTotp({
        code: parsed.code,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setTwoFactorBanner({
            type: "error",
            message:
              "Terlalu banyak percobaan verifikasi. Silakan coba lagi beberapa menit lagi.",
          });
        } else {
          setTwoFactorBanner({
            type: "error",
            message:
              "Kode 6 digit TOTP tidak cocok atau sudah kedaluwarsa. Coba masukkan kode terbaru dari aplikasi authenticator.",
          });
        }
        return;
      }

      // Bersihkan secret & backupCodes segera dari state memori setelah verifikasi berhasil
      setSetupData(null);
      setVerifyCode("");
      setBackupCodesSaved(false);
      setTwoFactorBanner({
        type: "success",
        message:
          "Autentikasi dua faktor (2FA TOTP) berhasil diaktifkan. Login berikutnya akan memerlukan kode verifikasi.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setTwoFactorBanner({
        type: "error",
        message: "Gagal memverifikasi kode 2FA. Silakan coba lagi.",
      });
    } finally {
      setIsVerifyingSetup(false);
    }
  }

  function handleCancelSetup() {
    setSetupData(null);
    setVerifyCode("");
    setBackupCodesSaved(false);
    setTwoFactorBanner(null);
  }

  async function handleRegenerateBackupCodes(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (isRegenerating) {
      return;
    }

    setRegenError(null);
    const parsed = validateTwoFactorPasswordClientInput(regenPassword);
    if (!parsed.ok) {
      setRegenError(parsed.error);
      return;
    }

    setIsRegenerating(true);
    try {
      const result = await authClient.twoFactor.generateBackupCodes({
        password: parsed.password,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setRegenError(
            "Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi.",
          );
        } else {
          setRegenError("Kata sandi saat ini tidak sesuai.");
        }
        return;
      }

      const payload = result.data as
        | { backupCodes?: string[] }
        | null
        | undefined;
      if (!Array.isArray(payload?.backupCodes) || payload.backupCodes.length === 0) {
        setRegenError("Gagal membuat kode cadangan baru. Silakan coba lagi.");
        return;
      }

      setRegenPassword("");
      setShowRegenPassword(false);
      setRegeneratedCodes(payload.backupCodes);
      setTwoFactorBanner({
        type: "success",
        message:
          "10 kode cadangan baru telah dibuat. Kode cadangan lama tidak lagi berlaku.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setRegenError("Gagal menghubungi layanan 2FA. Silakan coba lagi.");
    } finally {
      setIsRegenerating(false);
    }
  }

  function handleCloseRegenDialog(nextOpen: boolean) {
    if (!nextOpen && !isRegenerating) {
      setRegenDialogOpen(false);
      setRegenPassword("");
      setShowRegenPassword(false);
      setRegenError(null);
      setRegeneratedCodes(null);
      setCopiedRegenCodes(false);
    } else if (nextOpen) {
      setRegenDialogOpen(true);
    }
  }

  async function handleDisableTwoFactor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isDisabling) {
      return;
    }

    setDisableError(null);
    const parsed = validateTwoFactorPasswordClientInput(disablePassword);
    if (!parsed.ok) {
      setDisableError(parsed.error);
      return;
    }

    setIsDisabling(true);
    try {
      const result = await authClient.twoFactor.disable({
        password: parsed.password,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setDisableError(
            "Terlalu banyak permintaan. Silakan coba lagi beberapa menit lagi.",
          );
        } else {
          setDisableError("Kata sandi saat ini tidak sesuai.");
        }
        return;
      }

      setDisableDialogOpen(false);
      setDisablePassword("");
      setShowDisablePassword(false);
      setDisableError(null);
      setTwoFactorBanner({
        type: "success",
        message: "Autentikasi dua faktor (2FA TOTP) telah dinonaktifkan.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setDisableError("Gagal menghubungi layanan 2FA. Silakan coba lagi.");
    } finally {
      setIsDisabling(false);
    }
  }

  function handleCloseDisableDialog(nextOpen: boolean) {
    if (!nextOpen && !isDisabling) {
      setDisableDialogOpen(false);
      setDisablePassword("");
      setShowDisablePassword(false);
      setDisableError(null);
    } else if (nextOpen) {
      setDisableDialogOpen(true);
    }
  }

  async function handleChangePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isChangingPassword) {
      return;
    }

    setPasswordBanner(null);
    setPasswordFieldErrors({});

    const parsed = validateChangePasswordClientInput({
      currentPassword,
      newPassword,
      confirmPassword,
      revokeOtherSessions,
    });

    if (!parsed.ok) {
      setPasswordFieldErrors(parsed.fieldErrors);
      setPasswordBanner({
        type: "error",
        message: "Periksa kembali kata sandi yang dimasukkan.",
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      const result = await changeAdminPasswordAction(parsed.data);

      if (!result.ok) {
        setPasswordBanner({
          type: "error",
          message: result.error,
        });
        setPasswordFieldErrors(result.fieldErrors ?? {});
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowCurrentPassword(false);
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setPasswordFieldErrors({});
      setPasswordBanner({
        type: "success",
        message: result.data.revokedOtherSessions
          ? "Kata sandi berhasil diperbarui dan semua sesi di perangkat lain telah dicabut."
          : "Kata sandi berhasil diperbarui.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setPasswordBanner({
        type: "error",
        message: "Terjadi kesalahan saat mengubah kata sandi. Coba lagi.",
      });
    } finally {
      setIsChangingPassword(false);
    }
  }

  const firstPasswordError = (field: string): string | undefined =>
    passwordFieldErrors[field]?.[0];

  const hasMinLength = newPassword.length >= 12;
  const hasLetter = /[a-zA-Z]/.test(newPassword);
  const hasDigitOrSymbol = /[\d\W_]/.test(newPassword);
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Panel 1: 2FA TOTP */}
      <section className="flex flex-col rounded-2xl border border-admin-border bg-admin-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl",
                twoFactorEnabled
                  ? "bg-admin-success-tint text-admin-success"
                  : "bg-admin-warning-tint text-admin-warning",
              )}
            >
              {twoFactorEnabled ? (
                <ShieldCheck
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </div>
            <div>
              <h2 className="text-[1rem] font-bold text-admin-fg">
                Autentikasi Dua Faktor (2FA TOTP)
              </h2>
              <p className="mt-0.5 text-xs text-admin-fg-muted">
                Akun: <span className="font-medium">{adminName}</span> (
                {adminEmail})
              </p>
            </div>
          </div>

          <Badge
            variant="secondary"
            className={cn(
              "rounded-lg px-2.5 py-1 text-xs font-semibold",
              twoFactorEnabled
                ? "bg-admin-success-tint text-admin-success"
                : "bg-admin-warning-tint text-admin-cream",
            )}
          >
            {twoFactorEnabled ? "2FA TOTP Aktif" : "Belum Aktif"}
          </Badge>
        </div>

        <Separator className="my-4 bg-surface-border" />

        {twoFactorBanner ? (
          <div
            role={twoFactorBanner.type === "error" ? "alert" : "status"}
            className={cn(
              "mb-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
              twoFactorBanner.type === "success"
                ? "border-admin-success-border bg-admin-success-tint text-admin-success"
                : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
            )}
          >
            {twoFactorBanner.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
            <span>{twoFactorBanner.message}</span>
          </div>
        ) : null}

        {twoFactorEnabled ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-success/20 bg-success/10 p-4">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  className="mt-0.5 size-5 shrink-0 text-admin-success"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-admin-fg">
                    Proteksi 2FA TOTP sedang aktif
                  </p>
                  <p className="text-xs text-admin-fg-muted">
                    Issuer:{" "}
                    <span className="font-semibold text-admin-fg">
                      Kopi Rakyat
                    </span>{" "}
                    · TOTP 6 digit (30 detik) + 10 kode cadangan terenkripsi.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCloseRegenDialog(true)}
                className="min-h-11 rounded-xl border-admin-border bg-admin-surface px-4 text-sm font-semibold text-admin-fg hover:bg-admin-subtle"
              >
                <RefreshCw
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Buat Ulang Kode Cadangan</span>
              </Button>

              <Button
                type="button"
                variant="destructive"
                onClick={() => handleCloseDisableDialog(true)}
                className="min-h-11 rounded-xl px-4 text-sm font-semibold"
              >
                <ShieldOff
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Nonaktifkan 2FA</span>
              </Button>
            </div>
          </div>
        ) : !setupData ? (
          /* Step A: Start 2FA Setup with Current Password */
          <form
            onSubmit={handleStartTwoFactorSetup}
            className="space-y-4"
            noValidate
          >
            <p className="text-sm text-admin-fg-muted">
              Aktifkan 2FA menggunakan aplikasi authenticator (Google
              Authenticator, Authy, atau 1Password) untuk menambahkan lapisan
              verifikasi kedua setiap kali masuk ke panel admin.
            </p>

            <div className="space-y-2">
              <Label
                htmlFor={`${idPrefix}-enable-2fa-password`}
                className="text-sm font-medium text-admin-fg"
              >
                Konfirmasi Kata Sandi Saat Ini
              </Label>
              <div className="relative">
                <Input
                  id={`${idPrefix}-enable-2fa-password`}
                  type={showEnablePassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi saat ini"
                  disabled={isStartingSetup}
                  value={enablePassword}
                  onChange={(e) => setEnablePassword(e.target.value)}
                  className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
                />
                <PasswordToggleButton
                  visible={showEnablePassword}
                  onToggle={() => setShowEnablePassword((prev) => !prev)}
                  disabled={isStartingSetup}
                  labelPrefix="kata sandi konfirmasi 2FA"
                />
              </div>
              <p className="text-xs text-admin-fg-muted">
                Kata sandi diperlukan untuk menerbitkan kunci rahasia TOTP dan
                10 kode cadangan.
              </p>
            </div>

            <Button
              type="submit"
              disabled={isStartingSetup}
              aria-busy={isStartingSetup}
              className="min-h-11 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
            >
              {isStartingSetup ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Menyiapkan 2FA...</span>
                </>
              ) : (
                <>
                  <ShieldCheck
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Mulai Aktivasi 2FA</span>
                </>
              )}
            </Button>
          </form>
        ) : (
          /* Step B: Scan QR Code + Save Backup Codes + Verify 6-digit TOTP */
          <div className="space-y-5">
            <div className="space-y-3 rounded-2xl border border-admin-border bg-admin-canvas p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-admin-cream">
                Langkah 1 — Pindai Kode QR
              </p>
              <p className="text-xs text-admin-fg-muted">
                Pindai QR di bawah dengan aplikasi authenticator Anda (issuer:{" "}
                <span className="font-semibold text-admin-fg">
                  Kopi Rakyat
                </span>
                ).
              </p>

              <div className="flex flex-col items-center gap-4 pt-1 sm:flex-row sm:items-start">
                <TotpQrCode value={setupData.totpURI} sizePx={192} />

                <div className="w-full min-w-0 flex-1 space-y-2.5">
                  <p className="text-xs font-semibold text-admin-fg">
                    Atau masukkan kode rahasia manual:
                  </p>
                  <div className="rounded-xl border border-admin-border bg-admin-surface px-3 py-2 font-mono text-xs break-all text-admin-fg select-all">
                    {setupData.secret ?? "Tidak tersedia"}
                  </div>
                  {setupData.secret ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void copyTextToClipboard(
                          setupData.secret ?? "",
                          setCopiedSecret,
                        )
                      }
                      className="rounded-xl border-admin-border bg-admin-surface text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
                    >
                      {copiedSecret ? (
                        <>
                          <Check
                            className="size-3.5 text-admin-success"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Kode Rahasia Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy
                            className="size-3.5"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>Salin Kode Rahasia</span>
                        </>
                      )}
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>

            {/* One-Time 10 Backup Codes */}
            <div className="space-y-3 rounded-2xl border border-admin-warning-border bg-admin-warning-tint p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <KeyRound
                    className="size-4 text-admin-warning"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <p className="text-xs font-bold uppercase tracking-wider text-admin-cream">
                    Langkah 2 — Simpan 10 Kode Cadangan
                  </p>
                </div>
                <Badge
                  variant="secondary"
                  className="rounded-md bg-admin-surface px-2 py-0.5 text-[11px] font-semibold text-admin-warning"
                >
                  Ditampilkan satu kali saja
                </Badge>
              </div>

              <p className="text-xs text-admin-fg-muted">
                Simpan kode ini sekarang di tempat yang aman. Anda tidak dapat
                melihatnya kembali setelah langkah ini selesai.
              </p>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-admin-border bg-admin-surface p-3 font-mono text-xs text-admin-fg tabular-nums">
                {setupData.backupCodes.map((code, index) => (
                  <div
                    key={code}
                    className="flex items-center gap-2 rounded-lg bg-admin-canvas px-2.5 py-1.5"
                  >
                    <span className="text-[10px] text-admin-fg-muted">
                      {String(index + 1).padStart(2, "0")}.
                    </span>
                    <span className="font-semibold select-all">{code}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void copyTextToClipboard(
                      setupData.backupCodes.join("\n"),
                      setCopiedBackupCodes,
                    )
                  }
                  className="rounded-xl border-admin-border bg-admin-surface text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
                >
                  {copiedBackupCodes ? (
                    <>
                      <Check
                        className="size-3.5 text-admin-success"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Semua Kode Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy
                        className="size-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Salin Semua</span>
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadBackupCodesTxt(setupData.backupCodes, adminEmail)
                  }
                  className="rounded-xl border-admin-border bg-admin-surface text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
                >
                  <Download
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Unduh .txt</span>
                </Button>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-admin-border bg-admin-surface px-3 py-2.5 text-xs text-admin-fg">
                <input
                  type="checkbox"
                  checked={backupCodesSaved}
                  onChange={(e) => setBackupCodesSaved(e.target.checked)}
                  disabled={isVerifyingSetup}
                  className="mt-0.5 size-4 shrink-0 accent-brand"
                />
                <span className="font-medium">
                  Saya sudah menyimpan kode cadangan di tempat yang aman
                </span>
              </label>
            </div>

            {/* Step 3: Verify 6-digit TOTP */}
            <form
              onSubmit={handleVerifyTwoFactorSetup}
              className="space-y-3 rounded-2xl border border-admin-border bg-admin-canvas p-4"
              noValidate
            >
              <p className="text-xs font-bold uppercase tracking-wider text-admin-cream">
                Langkah 3 — Verifikasi Kode 6 Digit
              </p>
              <div className="space-y-1.5">
                <Label
                  htmlFor={`${idPrefix}-verify-totp`}
                  className="text-xs font-medium text-admin-fg"
                >
                  Kode Authenticator (6 digit)
                </Label>
                <Input
                  id={`${idPrefix}-verify-totp`}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="000000"
                  disabled={isVerifyingSetup}
                  value={verifyCode}
                  onChange={(e) =>
                    setVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="h-11 rounded-lg border-admin-border bg-admin-surface text-center font-mono text-lg font-bold tracking-[0.35em] tabular-nums"
                />
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <Button
                  type="submit"
                  disabled={isVerifyingSetup || !backupCodesSaved}
                  aria-busy={isVerifyingSetup}
                  className="min-h-11 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
                >
                  {isVerifyingSetup ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Memverifikasi...</span>
                    </>
                  ) : (
                    "Verifikasi & Aktifkan 2FA"
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isVerifyingSetup}
                  onClick={handleCancelSetup}
                  className="min-h-11 rounded-xl border-admin-border bg-admin-surface px-4 text-sm font-medium text-admin-fg hover:bg-admin-subtle"
                >
                  Batalkan
                </Button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* Panel 2: Ubah Kata Sandi */}
      <section className="flex flex-col rounded-2xl border border-admin-border bg-admin-surface p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-admin-subtle text-admin-cream">
            <Lock className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-[1rem] font-bold text-admin-fg">
              Ubah Kata Sandi
            </h2>
            <p className="mt-0.5 text-xs text-admin-fg-muted">
              Perbarui kata sandi akun admin secara berkala untuk menjaga
              keamanan akses.
            </p>
          </div>
        </div>

        <Separator className="my-4 bg-surface-border" />

        {passwordBanner ? (
          <div
            role={passwordBanner.type === "error" ? "alert" : "status"}
            className={cn(
              "mb-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
              passwordBanner.type === "success"
                ? "border-admin-success-border bg-admin-success-tint text-admin-success"
                : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
            )}
          >
            {passwordBanner.type === "success" ? (
              <CheckCircle2
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="mt-0.5 size-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            )}
            <span>{passwordBanner.message}</span>
          </div>
        ) : null}

        <form
          onSubmit={handleChangePasswordSubmit}
          className="space-y-4"
          noValidate
        >
          {/* Current Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-current-password`}
              className="text-sm font-medium text-admin-fg"
            >
              Kata Sandi Saat Ini
            </Label>
            <div className="relative">
              <Input
                id={`${idPrefix}-current-password`}
                type={showCurrentPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi saat ini"
                disabled={isChangingPassword}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                aria-invalid={Boolean(firstPasswordError("currentPassword"))}
                className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
              />
              <PasswordToggleButton
                visible={showCurrentPassword}
                onToggle={() => setShowCurrentPassword((prev) => !prev)}
                disabled={isChangingPassword}
                labelPrefix="kata sandi saat ini"
              />
            </div>
            {firstPasswordError("currentPassword") ? (
              <p role="alert" className="text-xs font-medium text-admin-danger">
                {firstPasswordError("currentPassword")}
              </p>
            ) : null}
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-new-password`}
              className="text-sm font-medium text-admin-fg"
            >
              Kata Sandi Baru
            </Label>
            <div className="relative">
              <Input
                id={`${idPrefix}-new-password`}
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Minimal 12 karakter"
                disabled={isChangingPassword}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                aria-invalid={Boolean(firstPasswordError("newPassword"))}
                className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
              />
              <PasswordToggleButton
                visible={showNewPassword}
                onToggle={() => setShowNewPassword((prev) => !prev)}
                disabled={isChangingPassword}
                labelPrefix="kata sandi baru"
              />
            </div>
            {firstPasswordError("newPassword") ? (
              <p role="alert" className="text-xs font-medium text-admin-danger">
                {firstPasswordError("newPassword")}
              </p>
            ) : null}
          </div>

          {/* Confirm New Password */}
          <div className="space-y-1.5">
            <Label
              htmlFor={`${idPrefix}-confirm-password`}
              className="text-sm font-medium text-admin-fg"
            >
              Konfirmasi Kata Sandi Baru
            </Label>
            <div className="relative">
              <Input
                id={`${idPrefix}-confirm-password`}
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                disabled={isChangingPassword}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                aria-invalid={Boolean(firstPasswordError("confirmPassword"))}
                className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
              />
              <PasswordToggleButton
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword((prev) => !prev)}
                disabled={isChangingPassword}
                labelPrefix="konfirmasi kata sandi baru"
              />
            </div>
            {firstPasswordError("confirmPassword") ? (
              <p role="alert" className="text-xs font-medium text-admin-danger">
                {firstPasswordError("confirmPassword")}
              </p>
            ) : null}
          </div>

          {/* Password Policy Guidance */}
          <div className="rounded-xl border border-admin-border bg-admin-canvas p-3.5 text-xs">
            <p className="font-semibold text-admin-fg">
              Ketentuan Kata Sandi Kuat
            </p>
            <ul className="mt-1.5 space-y-1 text-admin-fg-muted">
              <li
                className={cn(
                  "flex items-center gap-2",
                  hasMinLength ? "font-medium text-admin-success" : "",
                )}
              >
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Minimal 12 karakter (maksimal 128 karakter)</span>
              </li>
              <li
                className={cn(
                  "flex items-center gap-2",
                  hasLetter && hasDigitOrSymbol
                    ? "font-medium text-admin-success"
                    : "",
                )}
              >
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Kombinasi huruf dengan angka atau simbol</span>
              </li>
              <li
                className={cn(
                  "flex items-center gap-2",
                  passwordsMatch ? "font-medium text-admin-success" : "",
                )}
              >
                <Check className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Konfirmasi kata sandi baru cocok</span>
              </li>
            </ul>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-admin-border bg-admin-subtle/60 px-3.5 py-2.5 text-sm text-admin-fg">
            <input
              type="checkbox"
              checked={revokeOtherSessions}
              onChange={(e) => setRevokeOtherSessions(e.target.checked)}
              disabled={isChangingPassword}
              className="mt-0.5 size-4 shrink-0 accent-brand"
            />
            <span className="text-xs font-medium sm:text-sm">
              Keluar dari semua perangkat lain setelah ganti kata sandi
            </span>
          </label>

          <Button
            type="submit"
            disabled={isChangingPassword}
            aria-busy={isChangingPassword}
            className="min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
          >
            {isChangingPassword ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Menyimpan Kata Sandi...</span>
              </>
            ) : (
              "Simpan Kata Sandi Baru"
            )}
          </Button>
        </form>
      </section>

      {/* Dialog: Buat Ulang Kode Cadangan */}
      <Dialog open={regenDialogOpen} onOpenChange={handleCloseRegenDialog}>
        <DialogContent
          showCloseButton={false}
          className="admin-console-dark rounded-3xl border border-admin-border-strong bg-admin-surface text-admin-fg sm:max-w-lg"
        >
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Tutup panel"
              className="absolute right-3 top-3 inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </DialogClose>
          {regeneratedCodes ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-[1rem] font-bold text-admin-fg">
                  Kode Cadangan Baru (Simpan Sekarang)
                </DialogTitle>
                <DialogDescription className="text-sm text-admin-fg-muted">
                  10 kode cadangan baru ini hanya ditampilkan satu kali. Semua
                  kode cadangan sebelumnya sudah tidak berlaku.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-admin-border bg-admin-canvas p-3 font-mono text-xs text-admin-fg tabular-nums">
                  {regeneratedCodes.map((code, index) => (
                    <div
                      key={code}
                      className="flex items-center gap-2 rounded-lg bg-admin-surface px-2.5 py-1.5"
                    >
                      <span className="text-[10px] text-admin-fg-muted">
                        {String(index + 1).padStart(2, "0")}.
                      </span>
                      <span className="font-semibold select-all">{code}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void copyTextToClipboard(
                        regeneratedCodes.join("\n"),
                        setCopiedRegenCodes,
                      )
                    }
                    className="rounded-xl border-admin-border bg-admin-surface text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
                  >
                    {copiedRegenCodes ? (
                      <>
                        <Check
                          className="size-3.5 text-admin-success"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>Semua Kode Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy
                          className="size-3.5"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>Salin Semua</span>
                      </>
                    )}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      downloadBackupCodesTxt(regeneratedCodes, adminEmail)
                    }
                    className="rounded-xl border-admin-border bg-admin-surface text-xs font-semibold text-admin-fg hover:bg-admin-subtle"
                  >
                    <Download
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Unduh .txt</span>
                  </Button>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => handleCloseRegenDialog(false)}
                  className="min-h-11 rounded-xl bg-admin-copper px-5 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
                >
                  Selesai &amp; Tutup
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={handleRegenerateBackupCodes} noValidate>
              <DialogHeader>
                <DialogTitle className="text-[1rem] font-bold text-admin-fg">
                  Buat Ulang Kode Cadangan 2FA
                </DialogTitle>
                <DialogDescription className="text-sm text-admin-fg-muted">
                  Tindakan ini akan mengganti seluruh kode cadangan lama dengan
                  10 kode baru. Masukkan kata sandi saat ini untuk melanjutkan.
                </DialogDescription>
              </DialogHeader>

              <div className="my-4 space-y-3">
                {regenError ? (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-admin-danger/45 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-admin-danger"
                  >
                    <AlertCircle
                      className="mt-0.5 size-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{regenError}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label htmlFor={`${idPrefix}-regen-password`}>
                    Kata Sandi Saat Ini
                  </Label>
                  <div className="relative">
                    <Input
                      id={`${idPrefix}-regen-password`}
                      type={showRegenPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Masukkan kata sandi saat ini"
                      disabled={isRegenerating}
                      value={regenPassword}
                      onChange={(e) => setRegenPassword(e.target.value)}
                      className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
                    />
                    <PasswordToggleButton
                      visible={showRegenPassword}
                      onToggle={() => setShowRegenPassword((prev) => !prev)}
                      disabled={isRegenerating}
                      labelPrefix="kata sandi buat ulang kode cadangan"
                    />
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={isRegenerating}
                  onClick={() => handleCloseRegenDialog(false)}
                  className="min-h-11 rounded-xl border-admin-border bg-admin-surface text-admin-fg hover:bg-admin-subtle"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isRegenerating}
                  aria-busy={isRegenerating}
                  className="min-h-11 rounded-xl bg-admin-copper px-4 text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover"
                >
                  {isRegenerating ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>Membuat Kode...</span>
                    </>
                  ) : (
                    "Buat Kode Baru"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog: Nonaktifkan 2FA */}
      <Dialog open={disableDialogOpen} onOpenChange={handleCloseDisableDialog}>
        <DialogContent
          showCloseButton={false}
          className="admin-console-dark rounded-3xl border border-admin-border-strong bg-admin-surface text-admin-fg sm:max-w-md"
        >
          <DialogClose asChild>
            <button
              type="button"
              aria-label="Tutup panel"
              className="absolute right-3 top-3 inline-flex size-11 min-h-11 min-w-11 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:bg-admin-subtle hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper"
            >
              <X className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </DialogClose>
          <form onSubmit={handleDisableTwoFactor} noValidate>
            <DialogHeader>
              <DialogTitle className="text-[1rem] font-bold text-admin-fg">
                Nonaktifkan 2FA TOTP?
              </DialogTitle>
              <DialogDescription className="text-sm text-admin-fg-muted">
                Menonaktifkan 2FA akan menurunkan tingkat perlindungan akun
                admin. Masukkan kata sandi saat ini untuk mengonfirmasi.
              </DialogDescription>
            </DialogHeader>

            <div className="my-4 space-y-3">
              {disableError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-admin-danger/45 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-admin-danger"
                >
                  <AlertCircle
                    className="mt-0.5 size-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{disableError}</span>
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor={`${idPrefix}-disable-password`}>
                  Kata Sandi Saat Ini
                </Label>
                <div className="relative">
                  <Input
                    id={`${idPrefix}-disable-password`}
                    type={showDisablePassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi saat ini"
                    disabled={isDisabling}
                    value={disablePassword}
                    onChange={(e) => setDisablePassword(e.target.value)}
                    className="min-h-11 rounded-xl border-admin-border bg-admin-surface min-h-11 pl-3.5 pr-12 text-sm"
                  />
                  <PasswordToggleButton
                    visible={showDisablePassword}
                    onToggle={() => setShowDisablePassword((prev) => !prev)}
                    disabled={isDisabling}
                    labelPrefix="kata sandi nonaktifkan 2FA"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isDisabling}
                onClick={() => handleCloseDisableDialog(false)}
                className="min-h-11 rounded-xl border-admin-border bg-admin-surface text-admin-fg hover:bg-admin-subtle"
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isDisabling}
                aria-busy={isDisabling}
                className="min-h-11 rounded-xl px-4 text-sm font-semibold"
              >
                {isDisabling ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Menonaktifkan...</span>
                  </>
                ) : (
                  "Ya, Nonaktifkan 2FA"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
