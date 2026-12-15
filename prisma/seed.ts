import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { z } from "zod";
import {
  CoffeeSize,
  PrismaClient,
  ProductCategory,
  TestimonialSource,
} from "../generated/prisma/client";
import { hashPassword } from "../lib/password";

const seedEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL wajib diisi di .env sebelum menjalankan seed.")
    .refine(
      (value) => value.startsWith("mysql://") || value.startsWith("mariadb://"),
      "DATABASE_URL harus menggunakan skema mysql:// atau mariadb://.",
    ),
  SEED_ADMIN_USERNAME: z
    .string()
    .trim()
    .min(3, "SEED_ADMIN_USERNAME wajib diisi (minimal 3 karakter)."),
  SEED_ADMIN_PASSWORD: z
    .string()
    .min(8, "SEED_ADMIN_PASSWORD wajib diisi (minimal 8 karakter)."),
});

interface SeedProductInput {
  slug: string;
  name: string;
  category: ProductCategory;
  origin: string;
  roastLevel: string;
  notes: string;
  description: string;
  grindOptions: string[];
  shopeeUrl: string;
  tokopediaUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  prices: Record<CoffeeSize, number>;
  imageAlt: string;
}

const SEED_PRODUCTS: SeedProductInput[] = [
  {
    slug: "robusta-premium-dampit",
    name: "Robusta Premium Dampit",
    category: ProductCategory.Robusta,
    origin: "Dampit, Kabupaten Malang",
    roastLevel: "Medium Dark Roast",
    notes: "Dark Chocolate, Roasted Nut, Caramel",
    description:
      "Biji robusta pilihan dari kebun lereng Gunung Semeru di Dampit, Malang. Disangrai dengan profil medium-dark untuk menghasilkan body tebal, crema kaya, dan sentuhan cokelat hitam yang seimbang.",
    grindOptions: ["Biji Utuh", "Kasar", "Sedang", "Halus"],
    shopeeUrl: "https://shopee.co.id/kopirakyat-robusta-premium-dampit",
    tokopediaUrl: "https://www.tokopedia.com/kopirakyat/robusta-premium-dampit",
    isFeatured: true,
    isActive: true,
    prices: {
      [CoffeeSize.G100]: 25000,
      [CoffeeSize.G500]: 95000,
      [CoffeeSize.G1000]: 175000,
    },
    imageAlt: "Kemasan kopi sangrai Robusta Premium Dampit Kopi Rakyat",
  },
  {
    slug: "robusta-dampit-fine",
    name: "Robusta Dampit Fine",
    category: ProductCategory.Robusta,
    origin: "Dampit, Kabupaten Malang",
    roastLevel: "Dark Roast",
    notes: "Cocoa, Bold Spice, Brown Sugar",
    description:
      "Varian klasik Robusta Dampit dengan karakter rasa tegas dan aroma klasik kopi tubruk Nusantara. Cocok untuk seduhan kopi susu kekinian, moka pot, maupun tubruk harian.",
    grindOptions: ["Halus", "Sedang", "Kasar", "Biji Utuh"],
    shopeeUrl: "https://shopee.co.id/kopirakyat-robusta-dampit-fine",
    tokopediaUrl: null,
    isFeatured: true,
    isActive: true,
    prices: {
      [CoffeeSize.G100]: 22000,
      [CoffeeSize.G500]: 85000,
      [CoffeeSize.G1000]: 155000,
    },
    imageAlt: "Kemasan kopi sangrai Robusta Dampit Fine Kopi Rakyat",
  },
  {
    slug: "arabica-dampit",
    name: "Arabica Dampit",
    category: ProductCategory.Arabica,
    origin: "Dampit Dataran Tinggi, Malang",
    roastLevel: "Medium Roast",
    notes: "Citrus, Palm Sugar, Floral",
    description:
      "Single-origin Arabica dari dataran tinggi Dampit dengan keasaman cerah yang lembut, rasa manis gula aren, dan aftertaste bersih untuk seduhan V60, Kalita, maupun espresso modern.",
    grindOptions: ["Biji Utuh", "Kasar", "Sedang", "Halus"],
    shopeeUrl: "https://shopee.co.id/kopirakyat-arabica-dampit",
    tokopediaUrl: "https://www.tokopedia.com/kopirakyat/arabica-dampit",
    isFeatured: true,
    isActive: true,
    prices: {
      [CoffeeSize.G100]: 35000,
      [CoffeeSize.G500]: 135000,
      [CoffeeSize.G1000]: 250000,
    },
    imageAlt: "Kemasan kopi sangrai Arabica Dampit Kopi Rakyat",
  },
  {
    slug: "robusta-lanang",
    name: "Robusta Lanang",
    category: ProductCategory.Robusta,
    origin: "Dampit, Kabupaten Malang",
    roastLevel: "Medium Dark Roast",
    notes: "Toasted Almond, Molasses, Earthy",
    description:
      "Seleksi biji tunggal (peaberry) Robusta Lanang yang memiliki kepadatan rasa lebih pekat dan aroma khas. Favorit penikmat kopi hitam tanpa gula maupun espresso bertubuh penuh.",
    grindOptions: ["Biji Utuh", "Kasar", "Sedang", "Halus"],
    shopeeUrl: "https://shopee.co.id/kopirakyat-robusta-lanang",
    tokopediaUrl: null,
    isFeatured: true,
    isActive: true,
    prices: {
      [CoffeeSize.G100]: 32000,
      [CoffeeSize.G500]: 120000,
      [CoffeeSize.G1000]: 225000,
    },
    imageAlt: "Kemasan kopi sangrai Robusta Lanang Kopi Rakyat",
  },
  {
    slug: "robusta-exselsa",
    name: "Robusta Exselsa",
    category: ProductCategory.Excelsa,
    origin: "Wonosalam & Dampit, Jawa Timur",
    roastLevel: "Medium Roast",
    notes: "Jackfruit, Roasted Cocoa, Sweet Spice",
    description:
      "Perpaduan unik karakter Excelsa dengan aroma nangka matang yang eksotis serta sentuhan kakao panggang. Memberikan pengalaman seduh berbeda bagi pencinta kopi Nusantara.",
    grindOptions: ["Biji Utuh", "Kasar", "Sedang", "Halus"],
    shopeeUrl: "https://shopee.co.id/kopirakyat-robusta-exselsa",
    tokopediaUrl: null,
    isFeatured: false,
    isActive: true,
    prices: {
      [CoffeeSize.G100]: 30000,
      [CoffeeSize.G500]: 115000,
      [CoffeeSize.G1000]: 210000,
    },
    imageAlt: "Kemasan kopi sangrai Robusta Exselsa Kopi Rakyat",
  },
];

const SEED_TESTIMONIALS = [
  {
    id: "seed-testimoni-1",
    authorName: "Andi Pratama",
    source: TestimonialSource.Shopee,
    rating: 5,
    content:
      "Aroma Robusta Premium Dampit langsung terasa begitu kemasan dibuka. Crema espresso keluar tebal dan cocok banget untuk campuran kopi susu.",
    productSlug: "robusta-premium-dampit",
  },
  {
    id: "seed-testimoni-2",
    authorName: "Rina Wulandari",
    source: TestimonialSource.Google,
    rating: 5,
    content:
      "Arabica Dampit-nya punya rasa manis gula aren yang lembut dan tidak terlalu asam. Pengiriman dari Malang juga selalu cepat dan rapi.",
    productSlug: "arabica-dampit",
  },
  {
    id: "seed-testimoni-3",
    authorName: "Bima Santoso",
    source: TestimonialSource.WhatsApp,
    rating: 5,
    content:
      "Langganan Robusta Lanang 500gr untuk stok kedai kecil di rumah. Konsistensi sangrainya stabil dan gilingan halusnya pas.",
    productSlug: "robusta-lanang",
  },
  {
    id: "seed-testimoni-4",
    authorName: "Dewi Kusuma",
    source: TestimonialSource.Shopee,
    rating: 4,
    content:
      "Baru pertama kali coba Robusta Exselsa dan suka sekali dengan aroma buah nangkanya yang unik saat diseduh V60.",
    productSlug: "robusta-exselsa",
  },
] as const;

async function main() {
  const env = seedEnvSchema.parse(process.env);
  const adapter = new PrismaMariaDb(env.DATABASE_URL);
  const prisma = new PrismaClient({ adapter });

  try {
    const productMap = new Map<string, string>();

    for (const item of SEED_PRODUCTS) {
      const product = await prisma.product.upsert({
        where: { slug: item.slug },
        update: {
          name: item.name,
          category: item.category,
          origin: item.origin,
          roastLevel: item.roastLevel,
          notes: item.notes,
          description: item.description,
          grindOptions: item.grindOptions,
          shopeeUrl: item.shopeeUrl,
          tokopediaUrl: item.tokopediaUrl,
          isFeatured: item.isFeatured,
          isActive: item.isActive,
        },
        create: {
          slug: item.slug,
          name: item.name,
          category: item.category,
          origin: item.origin,
          roastLevel: item.roastLevel,
          notes: item.notes,
          description: item.description,
          grindOptions: item.grindOptions,
          shopeeUrl: item.shopeeUrl,
          tokopediaUrl: item.tokopediaUrl,
          isFeatured: item.isFeatured,
          isActive: item.isActive,
        },
      });

      productMap.set(item.slug, product.id);

      for (const size of [CoffeeSize.G100, CoffeeSize.G500, CoffeeSize.G1000]) {
        await prisma.productSize.upsert({
          where: {
            productId_size: {
              productId: product.id,
              size,
            },
          },
          update: {
            price: item.prices[size],
            isAvailable: true,
          },
          create: {
            productId: product.id,
            size,
            price: item.prices[size],
            isAvailable: true,
          },
        });
      }

      const existingImages = await prisma.productImage.count({
        where: { productId: product.id },
      });

      if (existingImages === 0) {
        await prisma.productImage.create({
          data: {
            productId: product.id,
            url: "/images/pexels-1500mcoffee-30658823.jpg",
            publicId: null,
            altText: item.imageAlt,
            sortOrder: 0,
            isPrimary: true,
          },
        });
      }
    }

    for (const review of SEED_TESTIMONIALS) {
      const productId = productMap.get(review.productSlug) ?? null;
      await prisma.testimonial.upsert({
        where: { id: review.id },
        update: {
          authorName: review.authorName,
          source: review.source,
          rating: review.rating,
          content: review.content,
          productId,
          isPublished: true,
        },
        create: {
          id: review.id,
          authorName: review.authorName,
          source: review.source,
          rating: review.rating,
          content: review.content,
          productId,
          isPublished: true,
        },
      });
    }

    const passwordHash = await hashPassword(env.SEED_ADMIN_PASSWORD);
    await prisma.adminUser.upsert({
      where: { username: env.SEED_ADMIN_USERNAME },
      update: { passwordHash },
      create: {
        username: env.SEED_ADMIN_USERNAME,
        passwordHash,
      },
    });

    console.log(
      `Seed selesai: ${SEED_PRODUCTS.length} produk, ${SEED_TESTIMONIALS.length} testimoni, admin "${env.SEED_ADMIN_USERNAME}".`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Gagal menjalankan seed database:", error);
  process.exit(1);
});
