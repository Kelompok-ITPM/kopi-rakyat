import "server-only";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { z } from "zod";
import { PrismaClient } from "@/generated/prisma/client";

const databaseUrlSchema = z
  .string()
  .trim()
  .min(1, "DATABASE_URL wajib diisi di file .env.")
  .refine(
    (value) => value.startsWith("mysql://") || value.startsWith("mariadb://"),
    "DATABASE_URL harus menggunakan skema mysql:// atau mariadb://.",
  );

const globalForPrisma = globalThis as typeof globalThis & {
  __kopiRakyatPrisma?: PrismaClient;
};

function createPrismaClient(): PrismaClient {
  const databaseUrl = databaseUrlSchema.parse(process.env.DATABASE_URL ?? "");
  const adapter = new PrismaMariaDb(databaseUrl);
  return new PrismaClient({ adapter });
}

function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.__kopiRakyatPrisma) {
    const client = createPrismaClient();
    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.__kopiRakyatPrisma = client;
    }
    return client;
  }

  return globalForPrisma.__kopiRakyatPrisma;
}

export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
