import "server-only";
import {
  AuditCategory,
  AuditStatus,
  Prisma,
} from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface AdminSecurityOverview {
  user: {
    id: string;
    name: string;
    email: string;
    twoFactorEnabled: boolean;
  };
  activeSessionCount: number;
  recentFailedLoginsCount: number;
  lastAuditAt: Date | null;
}

export interface AdminActiveSessionItem {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  expiresAt: Date;
  ipAddress: string | null;
  userAgent: string | null;
  isCurrent: boolean;
}

export interface AdminAuditLogItem {
  id: string;
  actorUserId: string | null;
  actorEmail: string | null;
  action: string;
  category: AuditCategory;
  status: AuditStatus;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Prisma.JsonValue | null;
  createdAt: Date;
}

export interface AdminAuditLogQueryParams {
  page?: number;
  pageSize?: number;
  category?: AuditCategory | "ALL";
  status?: AuditStatus | "ALL";
  search?: string;
}

export interface PaginatedAdminAuditLogs {
  items: AdminAuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const FAILED_LOGIN_ACTIONS = [
  "AUTH_LOGIN_FAILED",
  "AUTH_LOGIN_BLOCKED_EMAIL",
  "AUTH_2FA_VERIFY_FAILED",
  "AUTH_BACKUP_CODE_FAILED",
];

export async function getAdminSecurityOverview(): Promise<AdminSecurityOverview> {
  const { user } = await requireAdmin();
  const now = new Date();
  const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [activeSessionCount, recentFailedLoginsCount, latestAudit] =
    await Promise.all([
      prisma.session.count({
        where: {
          userId: user.id,
          expiresAt: { gt: now },
        },
      }),
      prisma.adminAuditLog.count({
        where: {
          action: { in: FAILED_LOGIN_ACTIONS },
          createdAt: { gte: since24h },
        },
      }),
      prisma.adminAuditLog.findFirst({
        orderBy: { createdAt: "desc" },
        select: { createdAt: true },
      }),
    ]);

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    activeSessionCount,
    recentFailedLoginsCount,
    lastAuditAt: latestAudit?.createdAt ?? null,
  };
}

export async function getAdminActiveSessions(): Promise<
  AdminActiveSessionItem[]
> {
  const { user, session: currentSession } = await requireAdmin();
  const now = new Date();

  const rows = await prisma.session.findMany({
    where: {
      userId: user.id,
      expiresAt: { gt: now },
    },
    orderBy: [{ updatedAt: "desc" }],
    select: {
      id: true,
      createdAt: true,
      updatedAt: true,
      expiresAt: true,
      ipAddress: true,
      userAgent: true,
    },
  });

  return rows.map((row) => ({
    ...row,
    isCurrent: row.id === currentSession.id,
  }));
}

export async function getAdminAuditLogs(
  params: AdminAuditLogQueryParams = {},
): Promise<PaginatedAdminAuditLogs> {
  await requireAdmin();

  const page = Math.max(1, Math.floor(params.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.floor(params.pageSize ?? 20)));
  const search = params.search?.trim().slice(0, 120) ?? "";

  const where: Prisma.AdminAuditLogWhereInput = {};

  if (params.category && params.category !== "ALL") {
    where.category = params.category;
  }

  if (params.status && params.status !== "ALL") {
    where.status = params.status;
  }

  if (search) {
    where.OR = [
      { action: { contains: search } },
      { actorEmail: { contains: search } },
      { targetType: { contains: search } },
      { targetId: { contains: search } },
    ];
  }

  const [total, items] = await Promise.all([
    prisma.adminAuditLog.count({ where }),
    prisma.adminAuditLog.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        actorUserId: true,
        actorEmail: true,
        action: true,
        category: true,
        status: true,
        targetType: true,
        targetId: true,
        ipAddress: true,
        userAgent: true,
        metadata: true,
        createdAt: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
  };
}
