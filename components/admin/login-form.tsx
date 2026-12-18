"use client";

import { useActionState, useId, useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { loginAction, type LoginActionState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [state, formAction, isPending] = useActionState<
    LoginActionState,
    FormData
  >(loginAction, null);
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const usernameId = useId();
  const passwordId = useId();
  const usernameErrorId = useId();
  const passwordErrorId = useId();

  const usernameError = state?.fieldErrors?.username?.[0];
  const passwordError = state?.fieldErrors?.password?.[0];

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state?.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <span>{state.error}</span>
        </div>
      ) : null}

      <div className="space-y-2">
        <Label
          htmlFor={usernameId}
          className="text-sm font-medium text-copy-primary"
        >
          Username
        </Label>
        <Input
          id={usernameId}
          name="username"
          type="text"
          autoComplete="username"
          placeholder="Masukkan username admin"
          required
          disabled={isPending}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          aria-invalid={Boolean(usernameError)}
          aria-describedby={usernameError ? usernameErrorId : undefined}
          className="h-10 rounded-lg border-surface-border bg-surface px-3 text-sm text-copy-primary placeholder:text-copy-muted/70 focus-visible:border-brand focus-visible:ring-brand/25"
        />
        {usernameError ? (
          <p
            id={usernameErrorId}
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {usernameError}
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
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? passwordErrorId : undefined}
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
        {passwordError ? (
          <p
            id={passwordErrorId}
            role="alert"
            className="text-xs font-medium text-danger"
          >
            {passwordError}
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
