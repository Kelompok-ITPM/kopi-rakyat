"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  MonitorSmartphone,
  ShieldAlert,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { AccountSecurityTab } from "@/components/admin/security/account-security-tab";
import { ActiveSessionsTab } from "@/components/admin/security/active-sessions-tab";
import { AuditLogTab } from "@/components/admin/security/audit-log-tab";
import type {
  AuditLogFilterState,
  SecurityTabKey,
  SerializedActiveSession,
  SerializedAuditLogPage,
  SerializedSecurityOverview,
} from "@/components/admin/security/security-types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface SecurityHubProps {
  activeTab: SecurityTabKey;
  overview: SerializedSecurityOverview;
  sessions: SerializedActiveSession[];
  auditLogs: SerializedAuditLogPage;
  auditFilters: AuditLogFilterState;
}

export function SecurityHub({
  activeTab,
  overview,
  sessions,
  auditLogs,
  auditFilters,
}: SecurityHubProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [optimisticTab, setOptimisticTab] =
    useOptimistic<SecurityTabKey>(activeTab);

  function handleTabChange(nextValue: string) {
    const nextTab: SecurityTabKey =
      nextValue === "sessions" || nextValue === "audit" ? nextValue : "account";

    const qs = new URLSearchParams();
    qs.set("tab", nextTab);

    if (nextTab === "audit") {
      if (auditFilters.category !== "ALL") {
        qs.set("category", auditFilters.category);
      }
      if (auditFilters.status !== "ALL") {
        qs.set("status", auditFilters.status);
      }
      if (auditFilters.search.trim()) {
        qs.set("q", auditFilters.search.trim());
      }
      if (auditLogs.page > 1) {
        qs.set("page", String(auditLogs.page));
      }
    }

    startTransition(() => {
      setOptimisticTab(nextTab);
      router.replace(`/admin/security?${qs.toString()}`, { scroll: false });
    });
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-copy-primary">
          Keamanan &amp; Audit
        </h1>
        <p className="text-sm text-copy-muted">
          Kelola autentikasi dua faktor (2FA), kata sandi admin, sesi perangkat
          aktif, dan pantau log aktivitas sistem.
        </p>
      </section>

      {/* 3 Security Summary Cards */}
      <section
        aria-label="Ringkasan Status Keamanan"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <article className="rounded-2xl border border-surface-border bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-copy-muted">Status 2FA</p>
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                overview.user.twoFactorEnabled
                  ? "bg-success/15 text-success"
                  : "bg-accent-dim text-accent",
              )}
            >
              {overview.user.twoFactorEnabled ? (
                <ShieldCheck
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              ) : (
                <ShieldAlert
                  className="size-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
            </div>
          </div>
          <p
            className={cn(
              "mt-3 text-2xl font-bold tracking-tight",
              overview.user.twoFactorEnabled
                ? "text-success"
                : "text-accent",
            )}
          >
            {overview.user.twoFactorEnabled ? "Aktif" : "Belum Aktif"}
          </p>
          <p className="mt-1.5 text-xs text-copy-muted">
            {overview.user.twoFactorEnabled
              ? "TOTP Authenticator (Kopi Rakyat) aktif"
              : "Sangat disarankan untuk segera diaktifkan"}
          </p>
        </article>

        <article className="rounded-2xl border border-surface-border bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-copy-muted">Sesi Aktif</p>
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-brand">
              <MonitorSmartphone
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-copy-primary tabular-nums">
            {overview.activeSessionCount}
          </p>
          <p className="mt-1.5 text-xs text-copy-muted">
            Perangkat yang sedang masuk ke panel admin
          </p>
        </article>

        <article className="rounded-2xl border border-surface-border bg-surface p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-medium text-copy-muted">
              Login Gagal (24 Jam)
            </p>
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                overview.recentFailedLoginsCount > 0
                  ? "bg-danger/10 text-danger"
                  : "bg-success/10 text-success",
              )}
            >
              <Activity
                className="size-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
          </div>
          <p
            className={cn(
              "mt-3 text-3xl font-bold tracking-tight tabular-nums",
              overview.recentFailedLoginsCount > 0
                ? "text-danger"
                : "text-copy-primary",
            )}
          >
            {overview.recentFailedLoginsCount}
          </p>
          <p className="mt-1.5 text-xs text-copy-muted">
            Percobaan login atau verifikasi 2FA gagal dalam 24 jam terakhir
          </p>
        </article>
      </section>

      {/* 3 URL-Synced Tabs */}
      <Tabs
        value={optimisticTab}
        onValueChange={handleTabChange}
        className="space-y-5"
      >
        <div className="overflow-x-auto overflow-y-hidden">
          <TabsList className="grid h-auto min-h-11 w-full grid-cols-3 items-center gap-1 rounded-xl border border-surface-border bg-surface-muted/70 p-1 group-data-horizontal/tabs:h-auto sm:inline-flex sm:w-auto">
            <TabsTrigger
              value="account"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-copy-muted transition-colors data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-brand data-[state=active]:shadow-xs sm:gap-2 sm:px-4 sm:text-sm"
            >
              <UserCog
                className="hidden size-4 shrink-0 sm:block"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Akun &amp; 2FA</span>
            </TabsTrigger>

            <TabsTrigger
              value="sessions"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-copy-muted transition-colors data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-brand data-[state=active]:shadow-xs sm:gap-2 sm:px-4 sm:text-sm"
            >
              <MonitorSmartphone
                className="hidden size-4 shrink-0 sm:block"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Sesi Aktif</span>
              <span className="rounded-md bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-copy-primary tabular-nums">
                {sessions.length}
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="audit"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-copy-muted transition-colors data-[state=active]:bg-surface data-[state=active]:font-semibold data-[state=active]:text-brand data-[state=active]:shadow-xs sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Activity
                className="hidden size-4 shrink-0 sm:block"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Log Aktivitas</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="account" className="mt-0">
          <AccountSecurityTab
            adminName={overview.user.name}
            adminEmail={overview.user.email}
            twoFactorEnabled={overview.user.twoFactorEnabled}
          />
        </TabsContent>

        <TabsContent value="sessions" className="mt-0">
          <ActiveSessionsTab sessions={sessions} />
        </TabsContent>

        <TabsContent value="audit" className="mt-0">
          <AuditLogTab
            key={`${auditFilters.category}|${auditFilters.status}|${auditFilters.search}|${auditLogs.page}`}
            auditLogs={auditLogs}
            filters={auditFilters}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
