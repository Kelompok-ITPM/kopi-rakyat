"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Globe,
  Loader2,
  LogOut,
  Monitor,
  Smartphone,
  Trash2,
} from "lucide-react";
import {
  revokeAdminSessionAction,
  revokeOtherAdminSessionsAction,
} from "@/app/actions/security";
import {
  formatDateTimeId,
  parseUserAgentSummary,
  type SerializedActiveSession,
} from "@/components/admin/security/security-types";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ActiveSessionsTabProps {
  sessions: SerializedActiveSession[];
}

interface BannerState {
  type: "success" | "error";
  message: string;
}

export function ActiveSessionsTab({ sessions }: ActiveSessionsTabProps) {
  const router = useRouter();
  const [isRefreshing, startRefresh] = useTransition();

  const [feedback, setFeedback] = useState<BannerState | null>(null);
  const [revokeTarget, setRevokeTarget] =
    useState<SerializedActiveSession | null>(null);
  const [isRevokingOne, setIsRevokingOne] = useState(false);

  const [revokeAllOpen, setRevokeAllOpen] = useState(false);
  const [isRevokingOthers, setIsRevokingOthers] = useState(false);

  const otherSessionsCount = sessions.filter((s) => !s.isCurrent).length;

  async function handleConfirmRevokeOne() {
    if (!revokeTarget || isRevokingOne) {
      return;
    }

    setIsRevokingOne(true);
    setFeedback(null);
    try {
      const result = await revokeAdminSessionAction({
        sessionId: revokeTarget.id,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        setRevokeTarget(null);
        return;
      }

      setRevokeTarget(null);
      setFeedback({
        type: "success",
        message:
          "Sesi perangkat terpilih berhasil dicabut dan langsung tidak berlaku.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal mencabut sesi. Silakan coba lagi.",
      });
      setRevokeTarget(null);
    } finally {
      setIsRevokingOne(false);
    }
  }

  async function handleConfirmRevokeOthers() {
    if (isRevokingOthers) {
      return;
    }

    setIsRevokingOthers(true);
    setFeedback(null);
    try {
      const result = await revokeOtherAdminSessionsAction();

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        setRevokeAllOpen(false);
        return;
      }

      setRevokeAllOpen(false);
      setFeedback({
        type: "success",
        message:
          result.data.revokedCount > 0
            ? `${result.data.revokedCount} sesi perangkat lain berhasil dicabut.`
            : "Tidak ada sesi perangkat lain yang aktif.",
      });
      startRefresh(() => {
        router.refresh();
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Gagal mencabut sesi perangkat lain. Silakan coba lagi.",
      });
      setRevokeAllOpen(false);
    } finally {
      setIsRevokingOthers(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col gap-3 rounded-2xl border border-admin-border bg-admin-surface p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[1rem] font-semibold text-admin-fg">
            Perangkat &amp; Sesi Aktif
          </h2>
          <p className="mt-0.5 text-sm text-admin-fg-muted">
            Daftar seluruh sesi login yang masih berlaku. Pencabutan sesi
            berlaku seketika tanpa jeda cache.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          disabled={otherSessionsCount === 0 || isRevokingOthers || isRefreshing}
          onClick={() => setRevokeAllOpen(true)}
          className="min-h-11 shrink-0 rounded-xl border-admin-danger/45 bg-admin-danger-tint px-4 text-sm font-semibold text-admin-danger hover:brightness-110 disabled:border-admin-border disabled:bg-admin-canvas disabled:text-admin-fg-muted"
        >
          <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>Keluar dari Semua Perangkat Lain</span>
        </Button>
      </div>

      {feedback ? (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          aria-live={feedback.type === "error" ? "assertive" : "polite"}
          className={cn(
            "flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm",
            feedback.type === "success"
              ? "border-admin-success-border bg-admin-success-tint text-admin-success"
              : "border-admin-danger/45 bg-admin-danger-tint text-admin-danger",
          )}
        >
          {feedback.type === "success" ? (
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
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {/* Responsive Sessions Card List */}
      <div className="space-y-3">
        {sessions.map((session) => {
          const parsedDevice = parseUserAgentSummary(session.userAgent);
          const DeviceIcon =
            parsedDevice.deviceType === "mobile"
              ? Smartphone
              : parsedDevice.deviceType === "desktop"
                ? Monitor
                : Globe;

          return (
            <article
              key={session.id}
              className={cn(
                "flex flex-col gap-4 rounded-2xl border bg-admin-surface p-5 sm:flex-row sm:items-center sm:justify-between",
                session.isCurrent
                  ? "border-admin-copper/60"
                  : "border-admin-border",
              )}
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <div
                  className={cn(
                    "flex size-10 shrink-0 items-center justify-center rounded-xl",
                    session.isCurrent
                      ? "bg-admin-copper text-admin-copper-fg"
                      : "bg-admin-subtle text-admin-fg-muted",
                  )}
                >
                  <DeviceIcon
                    className="size-5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </div>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-admin-fg">
                      {parsedDevice.label}
                    </h3>
                    {session.isCurrent ? (
                      <Badge
                        variant="secondary"
                        className="rounded-lg bg-admin-success-tint px-2.5 py-0.5 text-xs font-semibold text-admin-success"
                      >
                        Sesi saat ini
                      </Badge>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-admin-fg-muted tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Globe
                        className="size-3.5 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>
                        IP:{" "}
                        <strong className="font-mono font-semibold text-admin-cream">
                          {session.ipAddress?.trim() || "Akses Lokal"}
                        </strong>
                      </span>
                    </span>

                    <span className="inline-flex items-center gap-1.5">
                      <Clock
                        className="size-3.5 shrink-0"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span className="font-mono">
                        Masuk: {formatDateTimeId(session.createdAt)}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-admin-fg-muted tabular-nums">
                    <span>
                      Aktivitas terakhir: {formatDateTimeId(session.updatedAt)}
                    </span>
                    <span>
                      Berakhir: {formatDateTimeId(session.expiresAt)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-end">
                {session.isCurrent ? (
                  <span className="rounded-xl bg-admin-subtle px-3 py-2 text-xs font-medium text-admin-fg-muted">
                    Aktif di perangkat ini
                  </span>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isRevokingOne || isRevokingOthers || isRefreshing}
                    onClick={() => setRevokeTarget(session)}
                    className="min-h-11 w-full rounded-xl border-admin-danger/45 bg-admin-danger-tint px-4 text-xs font-semibold text-admin-danger hover:brightness-110 sm:w-auto"
                  >
                    <Trash2
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>Cabut Sesi</span>
                  </Button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Confirm Revoke Single Session */}
      <AlertDialog
        open={Boolean(revokeTarget)}
        onOpenChange={(open) => {
          if (!open && !isRevokingOne) {
            setRevokeTarget(null);
          }
        }}
      >
        <AlertDialogContent className="admin-console-dark rounded-2xl border border-admin-border-strong bg-admin-surface text-admin-fg sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-lg font-semibold text-admin-fg">
              Cabut Sesi Perangkat Ini?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-admin-fg-muted">
              Perangkat{" "}
              <span className="font-semibold text-admin-fg">
                {revokeTarget
                  ? parseUserAgentSummary(revokeTarget.userAgent).label
                  : ""}
              </span>{" "}
              ({revokeTarget?.ipAddress?.trim() || "Akses Lokal"}) akan langsung
              keluar dari panel admin.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={isRevokingOne}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle hover:text-admin-fg"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isRevokingOne}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmRevokeOne();
              }}
              className="min-h-11 rounded-xl bg-admin-danger-solid text-admin-fg hover:bg-admin-danger-solid-hover"
            >
              {isRevokingOne ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Mencabut...</span>
                </>
              ) : (
                "Ya, Cabut Sesi"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Revoke All Other Sessions */}
      <AlertDialog
        open={revokeAllOpen}
        onOpenChange={(open) => {
          if (!open && !isRevokingOthers) {
            setRevokeAllOpen(false);
          }
        }}
      >
        <AlertDialogContent className="admin-console-dark rounded-2xl border border-admin-border-strong bg-admin-surface text-admin-fg sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-lg font-semibold text-admin-fg">
              Keluar dari Semua Perangkat Lain?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-sm text-admin-fg-muted">
              Sebanyak{" "}
              <span className="font-semibold text-admin-fg tabular-nums">
                {otherSessionsCount} sesi lain
              </span>{" "}
              akan segera dicabut. Sesi Anda di perangkat ini tetap aktif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel
              disabled={isRevokingOthers}
              className="min-h-11 rounded-xl border-admin-border-strong bg-admin-canvas text-admin-fg hover:bg-admin-subtle hover:text-admin-fg"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={isRevokingOthers}
              onClick={(event) => {
                event.preventDefault();
                void handleConfirmRevokeOthers();
              }}
              className="min-h-11 rounded-xl bg-admin-danger-solid text-admin-fg hover:bg-admin-danger-solid-hover"
            >
              {isRevokingOthers ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Mencabut...</span>
                </>
              ) : (
                "Ya, Keluar Semua Perangkat Lain"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
