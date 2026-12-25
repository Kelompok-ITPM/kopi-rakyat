import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import AdminSecurityLoading from "@/app/(admin)/admin/(protected)/security/loading";
import { SecurityHub } from "@/components/admin/security/security-hub";
import type {
  AuditCategoryFilter,
  AuditStatusFilter,
  SecurityTabKey,
  SerializedActiveSession,
  SerializedAuditLogPage,
  SerializedSecurityOverview,
} from "@/components/admin/security/security-types";
import { AuditCategory, AuditStatus } from "@/generated/prisma/enums";
import { requireAdmin } from "@/lib/auth";
import {
  getAdminActiveSessions,
  getAdminAuditLogs,
  getAdminSecurityOverview,
} from "@/lib/queries/security";

export const metadata: Metadata = {
  title: "Keamanan & Audit",
};

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function readSingleParam(
  params: SearchParamsRecord,
  key: string,
): string | undefined {
  const value = params[key];
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }
  return undefined;
}

function parseTabParam(raw: string | undefined): SecurityTabKey {
  if (raw === "sessions" || raw === "audit" || raw === "account") {
    return raw;
  }
  return "account";
}

function parseCategoryParam(raw: string | undefined): AuditCategoryFilter {
  if (!raw || raw === "ALL") {
    return "ALL";
  }
  const upper = raw.toUpperCase();
  if (Object.values(AuditCategory).includes(upper as AuditCategory)) {
    return upper as AuditCategory;
  }
  return "ALL";
}

function parseStatusParam(raw: string | undefined): AuditStatusFilter {
  if (!raw || raw === "ALL") {
    return "ALL";
  }
  const upper = raw.toUpperCase();
  if (Object.values(AuditStatus).includes(upper as AuditStatus)) {
    return upper as AuditStatus;
  }
  return "ALL";
}

function parsePageParam(raw: string | undefined): number {
  if (!raw) {
    return 1;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
}

function toRecordOrNull(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

async function SecurityPageLoader({
  searchParamsPromise,
}: {
  searchParamsPromise: Promise<SearchParamsRecord>;
}) {
  await connection();
  await requireAdmin();

  const rawParams = await searchParamsPromise;
  const activeTab = parseTabParam(readSingleParam(rawParams, "tab"));
  const page = parsePageParam(readSingleParam(rawParams, "page"));
  const category = parseCategoryParam(readSingleParam(rawParams, "category"));
  const status = parseStatusParam(readSingleParam(rawParams, "status"));
  const search = (readSingleParam(rawParams, "q") ?? "").trim().slice(0, 120);

  const [overviewRaw, sessionsRaw, auditLogsRaw] = await Promise.all([
    getAdminSecurityOverview(),
    getAdminActiveSessions(),
    getAdminAuditLogs({
      page,
      pageSize: 20,
      category,
      status,
      search,
    }),
  ]);

  const overview: SerializedSecurityOverview = {
    user: overviewRaw.user,
    activeSessionCount: overviewRaw.activeSessionCount,
    recentFailedLoginsCount: overviewRaw.recentFailedLoginsCount,
    lastAuditAt: overviewRaw.lastAuditAt
      ? overviewRaw.lastAuditAt.toISOString()
      : null,
  };

  const sessions: SerializedActiveSession[] = sessionsRaw.map((item) => ({
    id: item.id,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    expiresAt: item.expiresAt.toISOString(),
    ipAddress: item.ipAddress,
    userAgent: item.userAgent,
    isCurrent: item.isCurrent,
  }));

  const auditLogs: SerializedAuditLogPage = {
    items: auditLogsRaw.items.map((item) => ({
      id: item.id,
      actorUserId: item.actorUserId,
      actorEmail: item.actorEmail,
      action: item.action,
      category: item.category,
      status: item.status,
      targetType: item.targetType,
      targetId: item.targetId,
      ipAddress: item.ipAddress,
      userAgent: item.userAgent,
      metadata: toRecordOrNull(item.metadata),
      createdAt: item.createdAt.toISOString(),
    })),
    total: auditLogsRaw.total,
    page: auditLogsRaw.page,
    pageSize: auditLogsRaw.pageSize,
    totalPages: auditLogsRaw.totalPages,
  };

  return (
    <SecurityHub
      activeTab={activeTab}
      overview={overview}
      sessions={sessions}
      auditLogs={auditLogs}
      auditFilters={{ category, status, search }}
    />
  );
}

export default function AdminSecurityPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  return (
    <Suspense fallback={<AdminSecurityLoading />}>
      <SecurityPageLoader searchParamsPromise={searchParams} />
    </Suspense>
  );
}
