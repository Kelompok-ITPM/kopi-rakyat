import "dotenv/config";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { hashPassword } from "better-auth/crypto";
import { v2 as cloudinary } from "cloudinary";
import { z } from "zod";
import {
  AnnouncementTone,
  CoffeeSize,
  PrismaClient,
  ProductCategory,
  TestimonialSource,
} from "../generated/prisma/client";

const seedEnvSchema = z.object({
  DATABASE_URL: z
    .string()
    .trim()
    .min(1, "DATABASE_URL wajib diisi di .env sebelum menjalankan seed.")
    .refine(
      (value) => value.startsWith("mysql://") || value.startsWith("mariadb://"),
      "DATABASE_URL harus menggunakan skema mysql:// atau mariadb://.",
    ),
  SEED_ADMIN_EMAIL: z
    .string()
    .trim()
    .pipe(z.email("SEED_ADMIN_EMAIL harus berupa alamat email yang valid."))
    .transform((value) => value.toLowerCase()),
  SEED_ADMIN_NAME: z
    .string()
    .trim()
    .min(2, "SEED_ADMIN_NAME wajib diisi (minimal 2 karakter)."),
  SEED_ADMIN_PASSWORD: z
    .string()
    .min(12, "SEED_ADMIN_PASSWORD wajib diisi (minimal 12 karakter).")
    .max(128, "SEED_ADMIN_PASSWORD maksimal 128 karakter."),
  CLOUDINARY_CLOUD_NAME: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_CLOUD_NAME wajib diisi di .env untuk upload gambar seed."),
  CLOUDINARY_API_KEY: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_KEY wajib diisi di .env untuk upload gambar seed."),
  CLOUDINARY_API_SECRET: z
    .string()
    .trim()
    .min(1, "CLOUDINARY_API_SECRET wajib diisi di .env untuk upload gambar seed."),
});

const DEFAULT_STORE_CONTACT_EMAIL = "halo@kopirakyat.id";
const DEFAULT_STORE_WHATSAPP_NUMBER = "6281234567890";
const DEFAULT_STORE_ADDRESS_ID =
  "Jl. Soekarno-Hatta No. 45, Lowokwaru, Kota Malang, Jawa Timur";
const DEFAULT_STORE_ADDRESS_EN =
  "Jl. Soekarno-Hatta No. 45, Lowokwaru, Malang, East Java";
const DEFAULT_STORE_HOURS_ID = "Senin – Minggu, 09.00 – 21.00 WIB";
const DEFAULT_STORE_HOURS_EN = "Mon – Sun, 09:00 – 21:00 WIB";

function resolveSeedContactEmail(raw: string | undefined): string {
  const trimmed = raw?.trim().toLowerCase() ?? "";
  const parsed = z.string().max(255).pipe(z.email()).safeParse(trimmed);
  return parsed.success ? parsed.data : DEFAULT_STORE_CONTACT_EMAIL;
}

function resolveSeedWhatsappNumber(raw: string | undefined): string {
  const cleaned = (raw ?? "").trim().replace(/[\s\-().]/g, "").replace(/^\+/, "");
  if (!/^\d+$/.test(cleaned)) {
    return DEFAULT_STORE_WHATSAPP_NUMBER;
  }
  const normalized = cleaned.startsWith("0") ? `62${cleaned.slice(1)}` : cleaned;
  return /^[1-9]\d{7,14}$/.test(normalized)
    ? normalized
    : DEFAULT_STORE_WHATSAPP_NUMBER;
}

const SHARED_GALLERY_FILES = new Set([
  "1000124051.avif",
  "1000124055.avif",
  "1000124056.avif",
]);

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
  assetFolder: string;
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
    assetFolder: "product_1",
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
    assetFolder: "product_2",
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
    assetFolder: "product_3",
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
    assetFolder: "product_4",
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
    assetFolder: "product_5",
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

async function resolveProductGallery(
  prisma: PrismaClient,
  productId: string,
  item: SeedProductInput,
): Promise<
  Array<{
    productId: string;
    url: string;
    publicId: string;
    altText: string;
    sortOrder: number;
    isPrimary: boolean;
  }>
> {
  const assetDir = path.resolve(process.cwd(), "..", "assets", item.assetFolder);
  const entries = await readdir(assetDir, { withFileTypes: true });
  const avifFiles = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".avif"))
    .map((entry) => entry.name)
    .sort((a, b) => {
      const aShared = SHARED_GALLERY_FILES.has(a);
      const bShared = SHARED_GALLERY_FILES.has(b);
      if (aShared !== bShared) {
        return aShared ? 1 : -1;
      }
      return a.localeCompare(b);
    });

  if (avifFiles.length === 0) {
    throw new Error(`Tidak ada file gambar .avif di ${assetDir}`);
  }

  const existingImages = await prisma.productImage.findMany({
    where: {
      productId,
      publicId: { not: null },
    },
    select: {
      url: true,
      publicId: true,
    },
  });

  const existingByPublicId = new Map<string, string>(
    existingImages
      .filter((img): img is { url: string; publicId: string } =>
        Boolean(img.publicId),
      )
      .map((img) => [img.publicId, img.url]),
  );

  const gallery: Array<{
    productId: string;
    url: string;
    publicId: string;
    altText: string;
    sortOrder: number;
    isPrimary: boolean;
  }> = [];

  for (const [index, filename] of avifFiles.entries()) {
    const stem = path.basename(filename, path.extname(filename));
    const publicId = `kopi-rakyat/products/${item.slug}/${stem}`;
    let url = existingByPublicId.get(publicId);

    if (!url) {
      const uploaded = await cloudinary.uploader.upload(
        path.join(assetDir, filename),
        {
          public_id: publicId,
          overwrite: false,
          resource_type: "image",
          timeout: 30000,
        },
      );
      url = uploaded.secure_url;
    }

    gallery.push({
      productId,
      url,
      publicId,
      altText:
        index === 0 ? item.imageAlt : `${item.imageAlt} (${index + 1})`,
      sortOrder: index,
      isPrimary: index === 0,
    });
  }

  return gallery;
}

async function main() {
  const env = seedEnvSchema.parse(process.env);
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true,
  });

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

      const gallery = await resolveProductGallery(prisma, product.id, item);

      await prisma.$transaction(async (tx) => {
        await tx.productImage.deleteMany({
          where: { productId: product.id },
        });
        await tx.productImage.createMany({
          data: gallery,
        });
      });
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

    const forceResetPassword = process.env.SEED_FORCE_RESET_PASSWORD === "true";
    const existingAdmin = await prisma.user.findUnique({
      where: { email: env.SEED_ADMIN_EMAIL },
      select: { id: true },
    });

    let adminActionSummary: string;

    if (!existingAdmin) {
      const hashedPassword = await hashPassword(env.SEED_ADMIN_PASSWORD);
      await prisma.$transaction(async (tx) => {
        const createdUser = await tx.user.create({
          data: {
            email: env.SEED_ADMIN_EMAIL,
            name: env.SEED_ADMIN_NAME,
            emailVerified: true,
            twoFactorEnabled: false,
          },
          select: { id: true },
        });

        await tx.account.create({
          data: {
            userId: createdUser.id,
            accountId: createdUser.id,
            providerId: "credential",
            password: hashedPassword,
          },
        });
      });
      adminActionSummary = `dibuat baru (${env.SEED_ADMIN_EMAIL})`;
    } else {
      await prisma.user.update({
        where: { id: existingAdmin.id },
        data: { name: env.SEED_ADMIN_NAME },
      });

      const existingCredential = await prisma.account.findFirst({
        where: {
          userId: existingAdmin.id,
          providerId: "credential",
        },
        select: { id: true },
      });

      if (!existingCredential) {
        const hashedPassword = await hashPassword(env.SEED_ADMIN_PASSWORD);
        await prisma.account.create({
          data: {
            userId: existingAdmin.id,
            accountId: existingAdmin.id,
            providerId: "credential",
            password: hashedPassword,
          },
        });
        adminActionSummary = `nama diperbarui & akun credential dibuat (${env.SEED_ADMIN_EMAIL})`;
      } else if (forceResetPassword) {
        const hashedPassword = await hashPassword(env.SEED_ADMIN_PASSWORD);
        await prisma.account.update({
          where: { id: existingCredential.id },
          data: { password: hashedPassword },
        });
        adminActionSummary = `nama & password di-reset paksa (${env.SEED_ADMIN_EMAIL})`;
      } else {
        adminActionSummary = `eksisting dipertahankan tanpa menimpa password (${env.SEED_ADMIN_EMAIL})`;
      }
    }

    const existingStoreSetting = await prisma.storeSetting.findUnique({
      where: { id: "default" },
      select: { id: true },
    });

    let storeSettingSummary: string;
    if (!existingStoreSetting) {
      await prisma.storeSetting.upsert({
        where: { id: "default" },
        update: {},
        create: {
          id: "default",
          contactEmail: resolveSeedContactEmail(
            process.env.NEXT_PUBLIC_CONTACT_EMAIL,
          ),
          whatsappNumber: resolveSeedWhatsappNumber(
            process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
          ),
          addressId: DEFAULT_STORE_ADDRESS_ID,
          addressEn: DEFAULT_STORE_ADDRESS_EN,
          hoursId: DEFAULT_STORE_HOURS_ID,
          hoursEn: DEFAULT_STORE_HOURS_EN,
          officialShopeeUrl: null,
          officialTokopediaUrl: null,
          announcementEnabled: false,
          announcementTextId: null,
          announcementTextEn: null,
          announcementHref: null,
          announcementCtaId: null,
          announcementCtaEn: null,
          announcementTone: AnnouncementTone.COPPER,
        },
      });
      storeSettingSummary = 'dibuat baru (id: "default")';
    } else {
      storeSettingSummary =
        'eksisting dipertahankan tanpa menimpa perubahan admin (id: "default")';
    }

    // Sengaja TIDAK men-seed baris dummy ke OutboundClickDaily agar analitik mulai jujur dari 0.
    console.log(
      `Seed selesai: ${SEED_PRODUCTS.length} produk, ${SEED_TESTIMONIALS.length} testimoni, store_setting ${storeSettingSummary}, admin ${adminActionSummary}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Gagal menjalankan seed database:", error);
  process.exit(1);
});
