import "server-only";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface AdminDashboardMetrics {
  activeProducts: number;
  inactiveProducts: number;
  publishedTestimonials: number;
  totalTestimonials: number;
}

export async function getAdminDashboardMetrics(): Promise<AdminDashboardMetrics> {
  await requireAdmin();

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
  };
}
