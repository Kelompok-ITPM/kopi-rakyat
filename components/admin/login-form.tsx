"use client";

import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import {
  validateBackupClientCode,
  validateLoginClientInput,
  validateTotpClientCode,
} from "@/components/admin/security/client-auth-validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type LoginStep = "credentials" | "two-factor";
type TwoFactorMode = "totp" | "backup";

export function LoginForm() {
  const router = useRouter();

  const [step, setStep] = useState<LoginStep>("credentials");
  const [twoFactorMode, setTwoFactorMode] = useState<TwoFactorMode>("totp");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [totpCode, setTotpCode] = useState("");
  const [backupCode, setBackupCode] = useState("");

  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    code?: string;
  }>({});

  const totpTabRef = useRef<HTMLButtonElement | null>(null);
  const backupTabRef = useRef<HTMLButtonElement | null>(null);

  const emailId = useId();
  const passwordId = useId();
  const emailErrorId = useId();
  const passwordErrorId = useId();
  const codeId = useId();
  const codeErrorId = useId();

  async function handleCredentialsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) {
      return;
    }

    setError(null);
    setFieldErrors({});

    const parsed = validateLoginClientInput({ email, password });
    if (!parsed.ok) {
      setFieldErrors(parsed.fieldErrors);
      setError("Periksa kembali email dan kata sandi Anda.");
      return;
    }

    setIsPending(true);
    try {
      const result = await authClient.signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setError(
            "Terlalu banyak percobaan masuk. Silakan coba lagi beberapa menit lagi.",
          );
        } else {
          setError("Email atau kata sandi salah.");
        }
        return;
      }

      const data = result.data as { twoFactorRedirect?: boolean } | null;
      if (data?.twoFactorRedirect) {
        setEmail(parsed.data.email);
        setPassword("");
        setShowPassword(false);
        setTotpCode("");
        setBackupCode("");
        setTwoFactorMode("totp");
        setError(null);
        setFieldErrors({});
        setStep("two-factor");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke layanan autentikasi. Silakan coba lagi.");
    } finally {
      setIsPending(false);
    }
  }

  async function handleTwoFactorSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) {
      return;
    }

    setError(null);
    setFieldErrors({});

    if (twoFactorMode === "totp") {
      const parsed = validateTotpClientCode(totpCode);
      if (!parsed.ok) {
        setFieldErrors({ code: parsed.error });
        setError(parsed.error);
        return;
      }

      setIsPending(true);
      try {
        const result = await authClient.twoFactor.verifyTotp({
          code: parsed.code,
        });

        if (result.error) {
          if (result.error.status === 429) {
            setError(
              "Terlalu banyak percobaan masuk. Silakan coba lagi beberapa menit lagi.",
            );
          } else {
            setError(
              "Kode authenticator tidak valid atau sudah kedaluwarsa. Periksa kembali aplikasi authenticator Anda.",
            );
          }
          return;
        }

        router.replace("/admin");
        router.refresh();
      } catch {
        setError("Gagal memverifikasi kode authenticator. Silakan coba lagi.");
      } finally {
        setIsPending(false);
      }
      return;
    }

    const parsed = validateBackupClientCode(backupCode);
    if (!parsed.ok) {
      setFieldErrors({ code: parsed.error });
      setError(parsed.error);
      return;
    }

    setIsPending(true);
    try {
      const result = await authClient.twoFactor.verifyBackupCode({
        code: parsed.code,
      });

      if (result.error) {
        if (result.error.status === 429) {
          setError(
            "Terlalu banyak percobaan masuk. Silakan coba lagi beberapa menit lagi.",
          );
        } else {
          setError("Kode cadangan tidak valid atau sudah pernah digunakan.");
        }
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Gagal memverifikasi kode cadangan. Silakan coba lagi.");
    } finally {
      setIsPending(false);
    }
  }

  function handleSwitchTwoFactorMode(nextMode: TwoFactorMode) {
    if (isPending || nextMode === twoFactorMode) {
      return;
    }
    setTwoFactorMode(nextMode);
    setError(null);
    setFieldErrors({});
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentMode: TwoFactorMode,
  ) {
    let nextMode: TwoFactorMode | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      nextMode = currentMode === "totp" ? "backup" : "totp";
    } else if (event.key === "Home") {
      nextMode = "totp";
    } else if (event.key === "End") {
      nextMode = "backup";
    }

    if (!nextMode) {
      return;
    }

    event.preventDefault();
    handleSwitchTwoFactorMode(nextMode);
    if (nextMode === "totp") {
      totpTabRef.current?.focus();
    } else {
      backupTabRef.current?.focus();
    }
  }

  function handleBackToCredentials() {
    if (isPending) {
      return;
    }
    setStep("credentials");
    setPassword("");
    setTotpCode("");
    setBackupCode("");
    setError(null);
    setFieldErrors({});
  }

  if (step === "two-factor") {
    return (
      <form onSubmit={handleTwoFactorSubmit} className="space-y-5" noValidate>
        <div className="rounded-xl border border-admin-border bg-admin-canvas p-3.5">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-admin-subtle text-admin-copper">
              <ShieldCheck
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-admin-fg">
                Verifikasi Dua Faktor (2FA)
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-admin-fg-muted">
                Masuk sebagai{" "}
                <span className="font-mono font-semibold text-admin-cream">
                  {email}
                </span>
                . Konfirmasi identitas Anda untuk melanjutkan.
              </p>
            </div>
          </div>
        </div>

        {/* Accessible 2FA Mode Switcher (WCAG 2.2 roving tabindex) */}
        <div
          role="tablist"
          aria-label="Metode verifikasi dua faktor"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-admin-border bg-admin-subtle p-1"
        >
          <button
            ref={totpTabRef}
            id="tab-2fa-totp"
            type="button"
            role="tab"
            aria-selected={twoFactorMode === "totp"}
            aria-controls="panel-2fa-totp"
            tabIndex={twoFactorMode === "totp" ? 0 : -1}
            disabled={isPending}
            onClick={() => handleSwitchTwoFactorMode("totp")}
            onKeyDown={(e) => handleTabKeyDown(e, "totp")}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
              twoFactorMode === "totp"
                ? "border border-admin-border-subtle bg-admin-canvas text-admin-fg"
                : "text-admin-fg-muted hover:text-admin-fg",
            )}
          >
            <Smartphone
              className="size-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Kode Authenticator</span>
          </button>
          <button
            ref={backupTabRef}
            id="tab-2fa-backup"
            type="button"
            role="tab"
            aria-selected={twoFactorMode === "backup"}
            aria-controls="panel-2fa-backup"
            tabIndex={twoFactorMode === "backup" ? 0 : -1}
            disabled={isPending}
            onClick={() => handleSwitchTwoFactorMode("backup")}
            onKeyDown={(e) => handleTabKeyDown(e, "backup")}
            className={cn(
              "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper",
              twoFactorMode === "backup"
                ? "border border-admin-border-subtle bg-admin-canvas text-admin-fg"
                : "text-admin-fg-muted hover:text-admin-fg",
            )}
          >
            <KeyRound
              className="size-3.5 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Kode Cadangan</span>
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-4 py-3 text-sm text-admin-danger"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        ) : null}

        {twoFactorMode === "totp" ? (
          <div
            id="panel-2fa-totp"
            role="tabpanel"
            aria-labelledby="tab-2fa-totp"
            className="space-y-2"
          >
            <Label
              htmlFor={codeId}
              className="text-sm font-medium text-admin-fg"
            >
              Kode Authenticator (6 digit)
            </Label>
            <Input
              id={codeId}
              name="totpCode"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              required
              autoFocus
              disabled={isPending}
              value={totpCode}
              onChange={(event) => {
                const digitsOnly = event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 6);
                setTotpCode(digitsOnly);
              }}
              aria-invalid={Boolean(fieldErrors.code)}
              aria-describedby={fieldErrors.code ? codeErrorId : undefined}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-center font-mono text-lg font-bold tracking-[0.35em] text-admin-fg tabular-nums placeholder:tracking-[0.25em] placeholder:text-admin-placeholder focus-visible:border-admin-copper focus-visible:ring-2 focus-visible:ring-admin-copper/40"
            />
            <p className="text-xs text-admin-fg-muted">
              Buka Google Authenticator, Authy, atau 1Password lalu masukkan 6
              digit kode untuk <span className="font-medium text-admin-cream">Kopi Rakyat</span>.
            </p>
            {fieldErrors.code ? (
              <p
                id={codeErrorId}
                role="alert"
                className="text-xs font-medium text-admin-danger"
              >
                {fieldErrors.code}
              </p>
            ) : null}
          </div>
        ) : (
          <div
            id="panel-2fa-backup"
            role="tabpanel"
            aria-labelledby="tab-2fa-backup"
            className="space-y-2"
          >
            <Label
              htmlFor={codeId}
              className="text-sm font-medium text-admin-fg"
            >
              Kode Cadangan (Backup Code)
            </Label>
            <Input
              id={codeId}
              name="backupCode"
              type="text"
              autoComplete="off"
              spellCheck={false}
              maxLength={32}
              placeholder="Masukkan kode cadangan sekali pakai"
              required
              autoFocus
              disabled={isPending}
              value={backupCode}
              onChange={(event) => setBackupCode(event.target.value)}
              aria-invalid={Boolean(fieldErrors.code)}
              aria-describedby={fieldErrors.code ? codeErrorId : undefined}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-3 font-mono text-sm tracking-wider text-admin-fg placeholder:font-sans placeholder:tracking-normal placeholder:text-admin-placeholder focus-visible:border-admin-copper focus-visible:ring-2 focus-visible:ring-admin-copper/40"
            />
            <p className="text-xs text-admin-fg-muted">
              Setiap kode cadangan hanya dapat digunakan satu kali.
            </p>
            {fieldErrors.code ? (
              <p
                id={codeErrorId}
                role="alert"
                className="text-xs font-medium text-admin-danger"
              >
                {fieldErrors.code}
              </p>
            ) : null}
          </div>
        )}

        <div className="space-y-2.5">
          <Button
            type="submit"
            disabled={isPending}
            aria-busy={isPending}
            className="min-h-11 w-full rounded-xl bg-admin-copper text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover focus-visible:ring-2 focus-visible:ring-admin-copper focus-visible:ring-offset-2 focus-visible:ring-offset-admin-surface"
          >
            {isPending ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Memverifikasi...</span>
              </>
            ) : (
              "Verifikasi & Masuk"
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            disabled={isPending}
            onClick={handleBackToCredentials}
            className="min-h-11 w-full rounded-xl text-sm font-medium text-admin-fg-muted hover:bg-admin-subtle hover:text-admin-fg"
          >
            <ArrowLeft
              className="size-4"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Kembali ke halaman masuk</span>
          </Button>
        </div>
      </form>
    );
  }

  return (
    <form onSubmit={handleCredentialsSubmit} className="space-y-5" noValidate>
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-admin-danger/45 bg-admin-danger-tint px-4 py-3 text-sm text-admin-danger"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label
          htmlFor={emailId}
          className="text-sm font-medium text-admin-fg"
        >
          Email Admin
        </Label>
        <Input
          id={emailId}
          name="email"
          type="email"
          autoComplete="email"
          placeholder="admin@kopirakyat.id"
          required
          disabled={isPending}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={Boolean(fieldErrors.email)}
          aria-describedby={fieldErrors.email ? emailErrorId : undefined}
          className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas px-3.5 text-sm text-admin-fg placeholder:text-admin-placeholder focus-visible:border-admin-copper focus-visible:ring-2 focus-visible:ring-admin-copper/40"
        />
        {fieldErrors.email ? (
          <p
            id={emailErrorId}
            role="alert"
            className="text-xs font-medium text-admin-danger"
          >
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label
          htmlFor={passwordId}
          className="text-sm font-medium text-admin-fg"
        >
          Kata Sandi
        </Label>
        <div className="relative">
          <Input
            id={passwordId}
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Masukkan kata sandi"
            required
            disabled={isPending}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? passwordErrorId : undefined}
            className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas pl-3.5 pr-12 text-sm text-admin-fg placeholder:text-admin-placeholder focus-visible:border-admin-copper focus-visible:ring-2 focus-visible:ring-admin-copper/40"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            aria-pressed={showPassword}
            className="absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-xl text-admin-fg-muted transition-colors hover:text-admin-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-admin-copper disabled:pointer-events-none disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff className="size-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Eye className="size-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
        {fieldErrors.password ? (
          <p
            id={passwordErrorId}
            role="alert"
            className="text-xs font-medium text-admin-danger"
          >
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="min-h-11 w-full rounded-xl bg-admin-copper text-sm font-semibold text-admin-copper-fg hover:bg-admin-copper-hover focus-visible:ring-2 focus-visible:ring-admin-copper focus-visible:ring-offset-2 focus-visible:ring-offset-admin-surface"
      >
        {isPending ? (
          <>
            <Loader2
              className="size-4 animate-spin"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>Memproses...</span>
          </>
        ) : (
          "Masuk"
        )}
      </Button>
    </form>
  );
}
