"use client";

import { useId, useState, type FormEvent } from "react";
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
        <div className="rounded-xl border border-surface-border bg-base/80 p-3.5">
          <div className="flex items-start gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent-dim text-brand">
              <ShieldCheck
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-copy-primary">
                Verifikasi Dua Faktor (2FA)
              </h2>
              <p className="mt-0.5 text-xs text-copy-muted">
                Masuk sebagai{" "}
                <span className="font-semibold text-copy-primary">{email}</span>
                . Konfirmasi identitas Anda untuk melanjutkan.
              </p>
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Metode verifikasi dua faktor"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-surface-border bg-surface-muted/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={twoFactorMode === "totp"}
            disabled={isPending}
            onClick={() => handleSwitchTwoFactorMode("totp")}
            className={cn(
              "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
              twoFactorMode === "totp"
                ? "bg-surface text-brand shadow-xs"
                : "text-copy-muted hover:text-copy-primary",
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
            type="button"
            role="tab"
            aria-selected={twoFactorMode === "backup"}
            disabled={isPending}
            onClick={() => handleSwitchTwoFactorMode("backup")}
            className={cn(
              "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
              twoFactorMode === "backup"
                ? "bg-surface text-brand shadow-xs"
                : "text-copy-muted hover:text-copy-primary",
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
            className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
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
          <div className="space-y-2">
            <Label
              htmlFor={codeId}
              className="text-sm font-medium text-copy-primary"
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
              className="h-11 rounded-lg border-surface-border bg-surface text-center font-mono text-lg font-bold tracking-[0.35em] text-copy-primary tabular-nums placeholder:tracking-[0.25em] placeholder:text-copy-muted/50 focus-visible:border-brand focus-visible:ring-brand/25"
            />
            <p className="text-xs text-copy-muted">
              Buka Google Authenticator, Authy, atau 1Password lalu masukkan 6
              digit kode untuk <span className="font-medium">Kopi Rakyat</span>.
            </p>
            {fieldErrors.code ? (
              <p
                id={codeErrorId}
                role="alert"
                className="text-xs font-medium text-danger"
              >
                {fieldErrors.code}
              </p>
            ) : null}
          </div>
        ) : (
          <div className="space-y-2">
            <Label
              htmlFor={codeId}
              className="text-sm font-medium text-copy-primary"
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
              className="h-11 rounded-lg border-surface-border bg-surface px-3 font-mono text-sm tracking-wider text-copy-primary placeholder:font-sans placeholder:tracking-normal placeholder:text-copy-muted/70 focus-visible:border-brand focus-visible:ring-brand/25"
            />
            <p className="text-xs text-copy-muted">
              Setiap kode cadangan hanya dapat digunakan satu kali.
            </p>
            {fieldErrors.code ? (
              <p
                id={codeErrorId}
                role="alert"
                className="text-xs font-medium text-danger"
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
            className="h-11 w-full rounded-xl bg-brand text-sm font-semibold text-brand-foreground hover:bg-brand-hover focus-visible:ring-brand/40"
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
            className="h-10 w-full rounded-xl text-sm font-medium text-copy-muted hover:bg-surface-muted hover:text-copy-primary"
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
          className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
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
          className="text-sm font-medium text-copy-primary"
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
          className="h-10 rounded-lg border-surface-border bg-surface px-3 text-sm text-copy-primary placeholder:text-copy-muted/70 focus-visible:border-brand focus-visible:ring-brand/25"
        />
        {fieldErrors.email ? (
          <p
            id={emailErrorId}
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {fieldErrors.email}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label
          htmlFor={passwordId}
          className="text-sm font-medium text-copy-primary"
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
            className="h-10 rounded-lg border-surface-border bg-surface pl-3 pr-10 text-sm text-copy-primary placeholder:text-copy-muted/70 focus-visible:border-brand focus-visible:ring-brand/25"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={
              showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
            }
            aria-pressed={showPassword}
            className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-copy-muted transition-colors hover:bg-surface-muted hover:text-copy-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-50"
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
            className="text-xs font-medium text-danger"
          >
            {fieldErrors.password}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        disabled={isPending}
        aria-busy={isPending}
        className="h-11 w-full rounded-xl bg-brand text-sm font-semibold text-brand-foreground hover:bg-brand-hover focus-visible:ring-brand/40"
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
