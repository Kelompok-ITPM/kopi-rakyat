import "server-only";
import {
  CoffeeSize,
  ProductCategory,
  TestimonialSource,
} from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth";
import { type GrindOption } from "@/lib/constants";
import {
  type CoffeeSizeLabel,
  parseGrindOptions,
  sortSizesByOrder,
} from "@/lib/format";
import { prisma } from "@/lib/prisma";

export interface AdminDashboardMetrics {
  activeProducts: number;
  inactiveProducts: number;
  publishedTestimonials: number;
  totalTestimonials: number;
  twoFactorEnabled: boolean;
}

export interface AdminProductSizeItem {
  id: string;
  size: CoffeeSize;
  label: CoffeeSizeLabel;
  price: number;
  isAvailable: boolean;
}

export interface AdminProductImageItem {
  id: string;
  url: string;
  publicId: string | null;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface AdminProductItem {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  description: string;
  grindOptions: GrindOption[];
  shopeeUrl: string;
  tokopediaUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  sizes: AdminProductSizeItem[];
  images: AdminProductImageItem[];
}

export interface AdminTestimonialItem {
  id: string;
  authorName: string;
  source: TestimonialSource;
  rating: number;
  content: string;
  productId: string | null;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  product: {
    id: string;
    name: string;
  } | null;
}

export interface AdminProductSelectOption {
  id: string;
  name: string;
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const { user } = await requireAdmin();

  const [
    activeProducts,
    inactiveProducts,
    publishedTestimonials,
    totalTestimonials,
  ] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: false } }),
    prisma.testimonial.count({ where: { isPublished: true } }),
    prisma.testimonial.count(),
  ]);

  return {
    activeProducts,
    inactiveProducts,
    publishedTestimonials,
    totalTestimonials,
    twoFactorEnabled: user.twoFactorEnabled,
  };
}

export async function getAdminProducts(): Promise<AdminProductItem[]> {
  await requireAdmin();

  const rows = await prisma.product.findMany({
    orderBy: [{ createdAt: "desc" }],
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
      isActive: true,
      createdAt: true,
      updatedAt: true,
      sizes: {
        select: {
          id: true,
          size: true,
          price: true,
          isAvailable: true,
        },
      },
      images: {
        orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          url: true,
          publicId: true,
          altText: true,
          sortOrder: true,
          isPrimary: true,
        },
      },
    },
  });

  return rows.map((row) => ({
    ...row,
    grindOptions: parseGrindOptions(row.grindOptions),
    sizes: sortSizesByOrder(row.sizes),
  }));
}

export async function getAdminTestimonials(): Promise<AdminTestimonialItem[]> {
  await requireAdmin();

  return prisma.testimonial.findMany({
    orderBy: [{ createdAt: "desc" }],
    select: {
      id: true,
      authorName: true,
      source: true,
      rating: true,
      content: true,
      productId: true,
      isPublished: true,
      createdAt: true,
      updatedAt: true,
      product: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });
}

export async function getAdminProductSelectOptions(): Promise<
  AdminProductSelectOption[]
> {
  await requireAdmin();

  return prisma.product.findMany({
    orderBy: [{ name: "asc" }],
    select: {
      id: true,
      name: true,
    },
  });
}
