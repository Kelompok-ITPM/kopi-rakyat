import "dotenv/config";
import { defineConfig } from "prisma/config";
import { z } from "zod";

const databaseUrlSchema = z
  .string()
  .trim()
  .min(1)
  .refine(
    (value) => value.startsWith("mysql://") || value.startsWith("mariadb://"),
    "DATABASE_URL harus menggunakan skema mysql:// atau mariadb://",
  );

const rawDatabaseUrl = process.env.DATABASE_URL?.trim();
const parsedDatabaseUrl = rawDatabaseUrl
  ? databaseUrlSchema.parse(rawDatabaseUrl)
  : undefined;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  ...(parsedDatabaseUrl ? { datasource: { url: parsedDatabaseUrl } } : {}),
});
