import "server-only";
import {
  AuditCategory,
  AuditStatus,
  OutboundClickTarget,
  ProductCategory,
} from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { COFFEE_CATEGORIES } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import {
  getWibDateKeysForRange,
  normalizeAnalyticsRange,
  type AnalyticsRangeDays,
} from "@/lib/validators/analytics";

export interface OutboundClickTotals {
  all: number;
  shopeePdp: number;
  tokopediaPdp: number;
  whatsappFooter: number;
  emailFooter: number;
}

export interface OutboundClickDailyPoint {
  dateKey: string;
  shopeePdp: number;
  tokopediaPdp: number;
  whatsappFooter: number;
  emailFooter: number;
  total: number;
}

export interface TopDemandedProductItem {
  productId: string;
  slug: string;
  name: string;
  category: ProductCategory;
  isActive: boolean;
  primaryImageUrl: string | null;
  shopeeClicks: number;
  tokopediaClicks: number;
  totalClicks: number;
}

export interface AdminOutboundClickAnalytics {
  rangeDays: AnalyticsRangeDays;
  startDateKey: string;
  endDateKey: string;
  totals: OutboundClickTotals;
  dailySeries: OutboundClickDailyPoint[];
  topProducts: TopDemandedProductItem[];
}

export interface AdminCatalogHealthSummary {
  totalProducts: number;
  activeProducts: number;
  inactiveCount: number;
  featuredCount: number;
  noImageCount: number;
  noTokopediaCount: number;
  incompleteSizesCount: number;
}

export interface AdminCategoryDistributionItem {
  category: ProductCategory;
  count: number;
  activeCount: number;
}

export interface AdminRatingDistributionItem {
  rating: 1 | 2 | 3 | 4 | 5;
  count: number;
}

export interface AdminRecentAuditItem {
  id: string;
  action: string;
  category: AuditCategory;
  status: AuditStatus;
  actorEmail: string | null;
  targetType: string | null;
  targetId: string | null;
  createdAt: Date;
}

export interface AdminCommandCenterData {
  twoFactorEnabled: boolean;
  analytics: AdminOutboundClickAnalytics;
  catalogHealth: AdminCatalogHealthSummary;
  categoryDistribution: AdminCategoryDistributionItem[];
  ratingDistribution: AdminRatingDistributionItem[];
  testimonialSummary: {
    total: number;
    published: number;
    hidden: number;
    averageRating: number;
  };
  recentAuditLogs: AdminRecentAuditItem[];
}

async function queryOutboundClickAnalyticsInternal(
  rangeDays: AnalyticsRangeDays,
): Promise<AdminOutboundClickAnalytics> {
  const dateKeys = getWibDateKeysForRange(rangeDays);
  const startDateKey = dateKeys[0];
  const endDateKey = dateKeys[dateKeys.length - 1];

  const rows = await prisma.outboundClickDaily.findMany({
    where: {
      dateKey: {
        gte: startDateKey,
        lte: endDateKey,
      },
    },
    select: {
      dateKey: true,
      target: true,
      productId: true,
      count: true,
    },
  });

  const totals: OutboundClickTotals = {
    all: 0,
    shopeePdp: 0,
    tokopediaPdp: 0,
    whatsappFooter: 0,
    emailFooter: 0,
  };

  const dailyMap = new Map<string, OutboundClickDailyPoint>(
    dateKeys.map((dateKey) => [
      dateKey,
      {
        dateKey,
        shopeePdp: 0,
        tokopediaPdp: 0,
        whatsappFooter: 0,
        emailFooter: 0,
        total: 0,
      },
    ]),
  );

  const productClickMap = new Map<
    string,
    { shopeeClicks: number; tokopediaClicks: number }
  >();

  for (const row of rows) {
    const count = Math.max(0, row.count);
    const point = dailyMap.get(row.dateKey);

    totals.all += count;

    switch (row.target) {
      case OutboundClickTarget.SHOPEE_PDP:
        totals.shopeePdp += count;
        if (point) {
          point.shopeePdp += count;
          point.total += count;
        }
        if (row.productId) {
          const entry = productClickMap.get(row.productId) ?? {
            shopeeClicks: 0,
            tokopediaClicks: 0,
          };
          entry.shopeeClicks += count;
          productClickMap.set(row.productId, entry);
        }
        break;
      case OutboundClickTarget.TOKOPEDIA_PDP:
        totals.tokopediaPdp += count;
        if (point) {
          point.tokopediaPdp += count;
          point.total += count;
        }
        if (row.productId) {
          const entry = productClickMap.get(row.productId) ?? {
            shopeeClicks: 0,
            tokopediaClicks: 0,
          };
          entry.tokopediaClicks += count;
          productClickMap.set(row.productId, entry);
        }
        break;
      case OutboundClickTarget.WHATSAPP_FOOTER:
        totals.whatsappFooter += count;
        if (point) {
          point.whatsappFooter += count;
          point.total += count;
        }
        break;
      case OutboundClickTarget.EMAIL_FOOTER:
        totals.emailFooter += count;
        if (point) {
          point.emailFooter += count;
          point.total += count;
        }
        break;
    }
  }

  const candidateProductIds = Array.from(productClickMap.entries())
    .filter(([, counts]) => counts.shopeeClicks + counts.tokopediaClicks > 0)
    .sort((a, b) => {
      const totalDiff =
        b[1].shopeeClicks +
        b[1].tokopediaClicks -
        (a[1].shopeeClicks + a[1].tokopediaClicks);
      if (totalDiff !== 0) return totalDiff;
      return b[1].shopeeClicks - a[1].shopeeClicks;
    })
    .slice(0, 10)
    .map(([id]) => id);

  let topProducts: TopDemandedProductItem[] = [];

  if (candidateProductIds.length > 0) {
    const productRows = await prisma.product.findMany({
      where: {
        id: { in: candidateProductIds },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        category: true,
        isActive: true,
        images: {
          orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
          take: 1,
          select: { url: true },
        },
      },
    });

    const productById = new Map(productRows.map((item) => [item.id, item]));

    topProducts = candidateProductIds
      .map((productId): TopDemandedProductItem | null => {
        const product = productById.get(productId);
        const clicks = productClickMap.get(productId);
        if (!product || !clicks) {
          return null;
        }
        return {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          category: product.category,
          isActive: product.isActive,
          primaryImageUrl: product.images[0]?.url ?? null,
          shopeeClicks: clicks.shopeeClicks,
          tokopediaClicks: clicks.tokopediaClicks,
          totalClicks: clicks.shopeeClicks + clicks.tokopediaClicks,
        };
      })
      .filter((item): item is TopDemandedProductItem => item !== null)
      .slice(0, 5);
  }

  return {
    rangeDays,
    startDateKey,
    endDateKey,
    totals,
    dailySeries: dateKeys.map((key) => dailyMap.get(key)!),
    topProducts,
  };
}

async function queryCatalogAndReviewInsightsInternal(): Promise<{
  catalogHealth: AdminCatalogHealthSummary;
  categoryDistribution: AdminCategoryDistributionItem[];
  ratingDistribution: AdminRatingDistributionItem[];
  testimonialSummary: {
    total: number;
    published: number;
    hidden: number;
    averageRating: number;
  };
  recentAuditLogs: AdminRecentAuditItem[];
}> {
  const [products, testimonials, recentAuditLogs] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        category: true,
        isActive: true,
        isFeatured: true,
        tokopediaUrl: true,
        _count: {
          select: {
            images: true,
          },
        },
        sizes: {
          select: {
            isAvailable: true,
          },
        },
      },
    }),
    prisma.testimonial.findMany({
      select: {
        rating: true,
        isPublished: true,
      },
    }),
    prisma.adminAuditLog.findMany({
      orderBy: [{ createdAt: "desc" }],
      take: 5,
      select: {
        id: true,
        action: true,
        category: true,
        status: true,
        actorEmail: true,
        targetType: true,
        targetId: true,
        createdAt: true,
      },
    }),
  ]);

  let activeProducts = 0;
  let inactiveCount = 0;
  let featuredCount = 0;
  let noImageCount = 0;
  let noTokopediaCount = 0;
  let incompleteSizesCount = 0;

  const categoryCounts = new Map<
    ProductCategory,
    { count: number; activeCount: number }
  >(
    COFFEE_CATEGORIES.map((category) => [
      category as ProductCategory,
      { count: 0, activeCount: 0 },
    ]),
  );

  for (const product of products) {
    if (product.isActive) {
      activeProducts += 1;
    } else {
      inactiveCount += 1;
    }
    if (product.isFeatured) {
      featuredCount += 1;
    }
    if (product._count.images === 0) {
      noImageCount += 1;
    }
    if (!product.tokopediaUrl) {
      noTokopediaCount += 1;
    }
    const availableSizesCount = product.sizes.filter((s) => s.isAvailable).length;
    if (product.sizes.length < 3 || availableSizesCount < 3) {
      incompleteSizesCount += 1;
    }

    const catEntry = categoryCounts.get(product.category);
    if (catEntry) {
      catEntry.count += 1;
      if (product.isActive) {
        catEntry.activeCount += 1;
      }
    }
  }

  const ratingCounts = new Map<number, number>([
    [5, 0],
    [4, 0],
    [3, 0],
    [2, 0],
    [1, 0],
  ]);

  let published = 0;
  let ratingSum = 0;
  for (const item of testimonials) {
    if (item.isPublished) {
      published += 1;
    }
    const clampedRating = Math.min(5, Math.max(1, Math.round(item.rating)));
    ratingCounts.set(clampedRating, (ratingCounts.get(clampedRating) ?? 0) + 1);
    ratingSum += clampedRating;
  }

  const totalTestimonials = testimonials.length;
  const averageRating =
    totalTestimonials > 0
      ? Math.round((ratingSum / totalTestimonials) * 10) / 10
      : 0;

  const categoryDistribution: AdminCategoryDistributionItem[] =
    COFFEE_CATEGORIES.map((category) => {
      const stats = categoryCounts.get(category as ProductCategory) ?? {
        count: 0,
        activeCount: 0,
      };
      return {
        category: category as ProductCategory,
        count: stats.count,
        activeCount: stats.activeCount,
      };
    });

  const ratingDistribution: AdminRatingDistributionItem[] = (
    [5, 4, 3, 2, 1] as const
  ).map((rating) => ({
    rating,
    count: ratingCounts.get(rating) ?? 0,
  }));

  return {
    catalogHealth: {
      totalProducts: products.length,
      activeProducts,
      inactiveCount,
      featuredCount,
      noImageCount,
      noTokopediaCount,
      incompleteSizesCount,
    },
    categoryDistribution,
    ratingDistribution,
    testimonialSummary: {
      total: totalTestimonials,
      published,
      hidden: totalTestimonials - published,
      averageRating,
    },
    recentAuditLogs,
  };
}

export async function getAdminOutboundClickAnalytics(
  rawRange?: number | string,
): Promise<AdminOutboundClickAnalytics> {
  await requireAdmin();
  const rangeDays = normalizeAnalyticsRange(rawRange);
  return queryOutboundClickAnalyticsInternal(rangeDays);
}

export async function getAdminCatalogHealthSummary(): Promise<AdminCatalogHealthSummary> {
  await requireAdmin();
  const { catalogHealth } = await queryCatalogAndReviewInsightsInternal();
  return catalogHealth;
}

export async function getAdminCommandCenterData(
  rawRange?: number | string,
): Promise<AdminCommandCenterData> {
  const { user } = await requireAdmin();
  const rangeDays = normalizeAnalyticsRange(rawRange);

  const [analytics, insights] = await Promise.all([
    queryOutboundClickAnalyticsInternal(rangeDays),
    queryCatalogAndReviewInsightsInternal(),
  ]);

  return {
    twoFactorEnabled: user.twoFactorEnabled,
    analytics,
    catalogHealth: insights.catalogHealth,
    categoryDistribution: insights.categoryDistribution,
    ratingDistribution: insights.ratingDistribution,
    testimonialSummary: insights.testimonialSummary,
    recentAuditLogs: insights.recentAuditLogs,
  };
}
