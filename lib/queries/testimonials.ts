import "server-only";
import { cacheTag } from "next/cache";
import { TestimonialSource } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export interface PublicTestimonialItem {
  id: string;
  authorName: string;
  source: TestimonialSource;
  rating: number;
  content: string;
  createdAt: Date;
  product: {
    name: string;
    slug: string;
  } | null;
}

export interface PublishedTestimonialsResult {
  items: PublicTestimonialItem[];
  count: number;
  averageRating: number;
}

export async function getPublishedTestimonials(
  limit?: number,
): Promise<PublishedTestimonialsResult> {
  "use cache";
  cacheTag("testimonials");

  const safeLimit =
    typeof limit === "number" && Number.isFinite(limit) && limit > 0
      ? Math.floor(limit)
      : undefined;

  const [rows, aggregate] = await Promise.all([
    prisma.testimonial.findMany({
      where: { isPublished: true },
      orderBy: [{ createdAt: "desc" }],
      ...(safeLimit ? { take: safeLimit } : {}),
      select: {
        id: true,
        authorName: true,
        source: true,
        rating: true,
        content: true,
        createdAt: true,
        product: {
          select: {
            name: true,
            slug: true,
            isActive: true,
          },
        },
      },
    }),
    prisma.testimonial.aggregate({
      where: { isPublished: true },
      _count: { _all: true },
      _avg: { rating: true },
    }),
  ]);

  const items: PublicTestimonialItem[] = rows.map((row) => ({
    id: row.id,
    authorName: row.authorName,
    source: row.source,
    rating: row.rating,
    content: row.content,
    createdAt: row.createdAt,
    product:
      row.product && row.product.isActive
        ? { name: row.product.name, slug: row.product.slug }
        : null,
  }));

  const rawAverage = aggregate._avg.rating ?? 0;

  return {
    items,
    count: aggregate._count._all,
    averageRating: Math.round(rawAverage * 10) / 10,
  };
}
