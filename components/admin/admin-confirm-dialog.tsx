"use client";

import { useState, type ReactNode } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const REQUIRED_DESTRUCTIVE_WORD = "HAPUS" as const;

interface Level1ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  isPending?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function AdminConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = "Batal",
  destructive = false,
  isPending = false,
  onConfirm,
}: Level1ConfirmDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next);
        }
      }}
    >
      <AlertDialogContent className="admin-console-dark rounded-2xl border border-admin-border-strong bg-admin-surface text-admin-fg shadow-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-lg font-semibold text-admin-fg">
            {title}
          </AlertDialogTitle>
          <AlertDialogDescription className="text-sm text-admin-fg-muted">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel
            disabled={isPending}
            className="min-h-11 rounded-xl border border-admin-border-strong bg-admin-canvas text-sm font-medium text-admin-fg hover:bg-admin-subtle hover:text-admin-fg focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            {cancelLabel}
          </AlertDialogCancel>
          <Button
            type="button"
            disabled={isPending}
            aria-busy={isPending}
            onClick={() => void onConfirm()}
            className={cn(
              "min-h-11 rounded-xl px-4 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-admin-copper",
              destructive
                ? "bg-admin-danger-solid text-admin-fg hover:bg-admin-danger-solid-hover"
                : "bg-admin-copper text-admin-copper-fg hover:bg-admin-copper-hover",
            )}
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
              confirmLabel
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

interface Level2DestructiveConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  warningText: string;
  itemLabels: string[];
  totalCount: number;
  confirmLabel: string;
  isPending?: boolean;
  onConfirm: (confirmationText: "HAPUS") => void | Promise<void>;
}

export function AdminDestructiveConfirmDialog({
  open,
  onOpenChange,
  title,
  warningText,
  itemLabels,
  totalCount,
  confirmLabel,
  isPending = false,
  onConfirm,
}: Level2DestructiveConfirmDialogProps) {
  const [typedWord, setTypedWord] = useState("");
  const normalized = typedWord.trim().toUpperCase();
  const isMatch = normalized === REQUIRED_DESTRUCTIVE_WORD;

  const visibleLabels = itemLabels.slice(0, 5);
  const remainingCount = Math.max(0, totalCount - visibleLabels.length);

  function handleOpenChange(next: boolean) {
    if (isPending) {
      return;
    }
    if (!next) {
      setTypedWord("");
    }
    onOpenChange(next);
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent className="admin-console-dark max-w-lg rounded-2xl border border-admin-border-strong bg-admin-surface text-admin-fg shadow-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-start gap-2.5 font-display text-lg font-semibold text-admin-fg">
            <AlertTriangle
              className="mt-0.5 size-5 shrink-0 text-admin-danger"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <span>{title}</span>
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-left text-sm text-admin-fg-muted">
              <div className="rounded-xl border border-admin-danger/45 bg-admin-danger-tint p-3.5 text-admin-danger">
                <p className="text-sm font-medium">{warningText}</p>
                {visibleLabels.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 font-mono text-xs text-admin-fg">
                    {visibleLabels.map((label, idx) => (
                      <li key={`${label}-${idx}`} className="truncate">
                        {label}
                      </li>
                    ))}
                    {remainingCount > 0 ? (
                      <li className="list-none -ml-4 text-admin-fg-muted">
                        ...dan {remainingCount} item lainnya
                      </li>
                    ) : null}
                  </ul>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="kr-destructive-confirm-input"
                  className="text-sm font-medium text-admin-fg"
                >
                  Ketik{" "}
                  <span className="rounded border border-admin-border-strong bg-admin-canvas px-1.5 py-0.5 font-mono text-xs font-bold text-admin-danger">
                    {REQUIRED_DESTRUCTIVE_WORD}
                  </span>{" "}
                  untuk mengonfirmasi:
                </Label>
                <Input
                  id="kr-destructive-confirm-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  disabled={isPending}
                  value={typedWord}
                  onChange={(event) => setTypedWord(event.target.value)}
                  placeholder="HAPUS"
                  className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas font-mono text-sm uppercase tracking-widest text-admin-fg placeholder:text-admin-placeholder focus-visible:border-admin-copper focus-visible:ring-2 focus-visible:ring-admin-copper/40"
                />
              </div>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter className="gap-2 sm:gap-2">
          <AlertDialogCancel
            disabled={isPending}
            className="min-h-11 rounded-xl border border-admin-border-strong bg-admin-canvas text-sm font-medium text-admin-fg hover:bg-admin-subtle hover:text-admin-fg focus-visible:ring-2 focus-visible:ring-admin-copper"
          >
            Batal
          </AlertDialogCancel>
          <Button
            type="button"
            disabled={!isMatch || isPending}
            aria-busy={isPending}
            onClick={async () => {
              if (!isMatch || isPending) {
                return;
              }
              await onConfirm(REQUIRED_DESTRUCTIVE_WORD);
              setTypedWord("");
            }}
            className="min-h-11 rounded-xl bg-admin-danger-solid px-4 text-sm font-semibold text-admin-fg hover:bg-admin-danger-solid-hover focus-visible:ring-2 focus-visible:ring-admin-copper disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isPending ? (
              <>
                <Loader2
                  className="size-4 animate-spin"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>Menghapus...</span>
              </>
            ) : (
              confirmLabel
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
