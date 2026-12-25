import "server-only";
import { cacheTag } from "next/cache";
import {
  CoffeeSize,
  ProductCategory,
} from "@/generated/prisma/client";
import {
  COFFEE_CATEGORIES,
  type GrindOption,
} from "@/lib/constants";
import {
  type CoffeeSizeLabel,
  parseGrindOptions,
  sortSizesByOrder,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

export interface PublicProductImage {
  id: string;
  url: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface PublicProductSize {
  id: string;
  size: CoffeeSize;
  label: CoffeeSizeLabel;
  price: number;
}

export interface PublicProductCard {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  grindOptions: GrindOption[];
  isFeatured: boolean;
  startingPrice: number | null;
  availableSizes: CoffeeSizeLabel[];
  primaryImage: PublicProductImage | null;
}

export interface PublicProductDetail extends PublicProductCard {
  description: string;
  shopeeUrl: string;
  tokopediaUrl: string | null;
  images: PublicProductImage[];
  sizes: PublicProductSize[];
}

function computeStartingPrice(sizes: Array<{ price: number }>): number | null {
  if (sizes.length === 0) {
    return null;
  }
  return Math.min(...sizes.map((s) => s.price));
}

const publicCardSelect = {
  id: true,
  slug: true,
  name: true,
  category: true,
  origin: true,
  roastLevel: true,
  notes: true,
  grindOptions: true,
  isFeatured: true,
  sizes: {
    where: { isAvailable: true },
    select: { size: true, price: true },
  },
  images: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
    take: 1,
    select: {
      id: true,
      url: true,
      altText: true,
      sortOrder: true,
      isPrimary: true,
    },
  },
};

function mapProductCard(row: {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  grindOptions: unknown;
  isFeatured: boolean;
  sizes: Array<{ size: CoffeeSize; price: number }>;
  images: PublicProductImage[];
}): PublicProductCard {
  const sortedSizes = sortSizesByOrder(row.sizes);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    origin: row.origin,
    roastLevel: row.roastLevel,
    notes: row.notes,
    grindOptions: parseGrindOptions(row.grindOptions),
    isFeatured: row.isFeatured,
    startingPrice: computeStartingPrice(sortedSizes),
    availableSizes: sortedSizes.map((item) => item.label),
    primaryImage: row.images[0] ?? null,
  };
}

export async function getFeaturedProducts(
  limit = 4,
): Promise<PublicProductCard[]> {
  "use cache";
  cacheTag("products");

  const safeLimit = Math.max(1, Math.min(limit, 12));

  const featured = await prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    orderBy: [{ createdAt: "desc" }],
    take: safeLimit,
    select: publicCardSelect,
  });

  if (featured.length >= 3 || featured.length >= safeLimit) {
    return featured.map(mapProductCard);
  }

  const fallback = await prisma.product.findMany({
    where: {
      isActive: true,
      id: { notIn: featured.map((item) => item.id) },
    },
    orderBy: [{ createdAt: "desc" }],
    take: safeLimit - featured.length,
    select: publicCardSelect,
  });

  return [...featured, ...fallback].map(mapProductCard);
}

export interface CatalogFilters {
  category?: string;
  roastLevel?: string;
}

export async function getActiveCatalogProducts(
  filters?: CatalogFilters,
): Promise<PublicProductCard[]> {
  "use cache";
  cacheTag("products");

  const categoryCandidate = filters?.category?.trim();
  const validCategory = (COFFEE_CATEGORIES as readonly string[]).includes(
    categoryCandidate ?? "",
  )
    ? (categoryCandidate as ProductCategory)
    : undefined;

  const roastFilter = filters?.roastLevel?.trim();

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(validCategory ? { category: validCategory } : {}),
      ...(roastFilter ? { roastLevel: { contains: roastFilter } } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    select: publicCardSelect,
  });

  return rows.map(mapProductCard);
}

export async function getPublicProductBySlug(
  slug: string,
): Promise<PublicProductDetail | null> {
  "use cache";
  const normalizedSlug = slug.trim();
  if (!normalizedSlug) {
    return null;
  }

  cacheTag("products", `product:${normalizedSlug}`);

  const row = await prisma.product.findFirst({
    where: {
      slug: normalizedSlug,
      isActive: true,
    },
    select: {
      id: true,
      slug: true,
      name: true,
      category: true,
      origin: true,
      roastLevel: true,
      notes: true,
      description: true,
      grindOptions: true,
      shopeeUrl: true,
      tokopediaUrl: true,
      isFeatured: true,
      sizes: {
        where: { isAvailable: true },
        select: {
          id: true,
          size: true,
          price: true,
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          url: true,
          altText: true,
          sortOrder: true,
          isPrimary: true,
        },
      },
    },
  });

  if (!row) {
    return null;
  }

  const sortedSizes = sortSizesByOrder(row.sizes);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    category: row.category,
    origin: row.origin,
    roastLevel: row.roastLevel,
    notes: row.notes,
    description: row.description,
    grindOptions: parseGrindOptions(row.grindOptions),
    shopeeUrl: row.shopeeUrl,
    tokopediaUrl: row.tokopediaUrl,
    isFeatured: row.isFeatured,
    startingPrice: computeStartingPrice(sortedSizes),
    availableSizes: sortedSizes.map((item) => item.label),
    primaryImage: row.images[0] ?? null,
    images: row.images,
    sizes: sortedSizes,
  };
}

export async function getRelatedPublicProducts(
  excludeSlug: string,
  preferredCategory?: ProductCategory,
  limit = 3,
): Promise<PublicProductCard[]> {
  "use cache";
  cacheTag("products");

  const normalizedExcludeSlug = excludeSlug.trim();
  const safeLimit =
    typeof limit === "number" && Number.isFinite(limit)
      ? Math.max(1, Math.min(Math.floor(limit), 8))
      : 3;

  const validPreferredCategory =
    preferredCategory &&
    (COFFEE_CATEGORIES as readonly string[]).includes(preferredCategory)
      ? preferredCategory
      : undefined;

  const baseWhere = {
    isActive: true,
    ...(normalizedExcludeSlug ? { slug: { not: normalizedExcludeSlug } } : {}),
  };

  if (!validPreferredCategory) {
    const rows = await prisma.product.findMany({
      where: baseWhere,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: safeLimit,
      select: publicCardSelect,
    });

    return rows.map(mapProductCard);
  }

  const sameCategory = await prisma.product.findMany({
    where: {
      ...baseWhere,
      category: validPreferredCategory,
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: safeLimit,
    select: publicCardSelect,
  });

  if (sameCategory.length >= safeLimit) {
    return sameCategory.map(mapProductCard);
  }

  const excludedIds = sameCategory.map((item) => item.id);
  const fallback = await prisma.product.findMany({
    where: {
      ...baseWhere,
      ...(excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {}),
    },
    orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
    take: safeLimit - sameCategory.length,
    select: publicCardSelect,
  });

  const seen = new Set<string>();
  const combined = [...sameCategory, ...fallback].filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });

  return combined.slice(0, safeLimit).map(mapProductCard);
}
