import { CoffeeSize } from "@/generated/prisma/enums";
import { GRIND_OPTIONS, type GrindOption } from "@/lib/constants";

export const COFFEE_SIZE_ORDER: readonly CoffeeSize[] = [
  CoffeeSize.G100,
  CoffeeSize.G500,
  CoffeeSize.G1000,
] as const;

export function parseGrindOptions(raw: unknown): GrindOption[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const allowed = new Set<string>(GRIND_OPTIONS);
  return raw.filter(
    (item): item is GrindOption =>
      typeof item === "string" && allowed.has(item),
  );
}

export function sortSizesByOrder<T extends { size: CoffeeSize }>(
  sizes: T[],
): Array<T & { label: CoffeeSizeLabel }> {
  const orderIndex = new Map<CoffeeSize, number>(
    COFFEE_SIZE_ORDER.map((size, idx) => [size, idx]),
  );

  return [...sizes]
    .sort(
      (a, b) =>
        (orderIndex.get(a.size) ?? 99) - (orderIndex.get(b.size) ?? 99),
    )
    .map((item) => ({
      ...item,
      label: formatCoffeeSizeLabel(item.size),
    }));
}

export type CoffeeSizeLabel = "100gr" | "500gr" | "1000gr";

const SIZE_LABEL_MAP: Record<CoffeeSize, CoffeeSizeLabel> = {
  [CoffeeSize.G100]: "100gr",
  [CoffeeSize.G500]: "500gr",
  [CoffeeSize.G1000]: "1000gr",
};

const DEFAULT_CONTACT_EMAIL = "halo@kopirakyat.id";
const DEFAULT_WHATSAPP_NUMBER = "6281234567890";

export function formatRupiah(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(safeAmount);
  return `Rp ${formatted}`;
}

export function formatCoffeeSizeLabel(
  size: CoffeeSize | string,
): CoffeeSizeLabel {
  if (size === CoffeeSize.G100 || size === "100gr") return "100gr";
  if (size === CoffeeSize.G500 || size === "500gr") return "500gr";
  if (size === CoffeeSize.G1000 || size === "1000gr") return "1000gr";
  return SIZE_LABEL_MAP[CoffeeSize.G100];
}

export function slugifyProductName(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export interface FooterContactLinks {
  email: string;
  emailHref: string;
  whatsappNumber: string;
  whatsappHref: string;
}

function normalizeEmail(raw: string | undefined): string {
  const trimmed = raw?.trim() ?? "";
  const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  return isValid ? trimmed : DEFAULT_CONTACT_EMAIL;
}

function normalizeWhatsappNumber(raw: string | undefined): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) {
    return DEFAULT_WHATSAPP_NUMBER;
  }
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits.length >= 8 ? digits : DEFAULT_WHATSAPP_NUMBER;
}

export function getFooterContactLinks(): FooterContactLinks {
  const email = normalizeEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL);
  const whatsappNumber = normalizeWhatsappNumber(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
  );

  return {
    email,
    emailHref: `mailto:${email}`,
    whatsappNumber,
    whatsappHref: `https://wa.me/${whatsappNumber}`,
  };
}
