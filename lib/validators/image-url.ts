export const CLOUDINARY_PRODUCT_FOLDER_PREFIX = "kopi-rakyat/products/";

const CLOUDINARY_PUBLIC_ID_REGEX =
  /^kopi-rakyat\/products\/[a-zA-Z0-9/_-]{1,180}$/;

const LOCAL_BUNDLED_IMAGE_REGEX =
  /^\/images\/[a-zA-Z0-9/_-]+\.(?:avif|webp|jpe?g|png)$/i;

export const ALLOWED_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".webp",
  ".jpg",
  ".jpeg",
  ".png",
]);

const DEFAULT_ALLOWED_IMAGE_DOMAIN = "res.cloudinary.com";

const IPV4_STANDARD_REGEX = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const IPV4_NUMERIC_OR_HEX_REGEX =
  /^(?:0x[0-9a-f]+|0[0-7]+|\d+)(?:\.(?:0x[0-9a-f]+|0[0-7]+|\d+)){0,3}$/i;
const VALID_DOMAIN_REGEX =
  /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export function isIpLiteralHostname(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!normalized) {
    return true;
  }

  // IPv6 literal (contains colon)
  if (normalized.includes(":")) {
    return true;
  }

  // Standard dotted IPv4
  if (IPV4_STANDARD_REGEX.test(normalized)) {
    return true;
  }

  // Integer, hex, octal, or shorthand IPv4 (e.g., 2130706433, 0x7f000001, 0177.0.0.1, 127.1)
  if (IPV4_NUMERIC_OR_HEX_REGEX.test(normalized)) {
    return true;
  }

  return false;
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  if (!lower) {
    return true;
  }

  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localdomain") ||
    lower === "0.0.0.0"
  ) {
    return true;
  }

  if (isIpLiteralHostname(lower)) {
    return true;
  }

  if (!lower.includes(".")) {
    return true;
  }

  return false;
}

export function getAllowedImageDomains(): Set<string> {
  const domains = new Set<string>([DEFAULT_ALLOWED_IMAGE_DOMAIN]);
  const raw =
    typeof process !== "undefined" ? process.env.ALLOWED_IMAGE_DOMAINS : "";

  if (!raw) {
    return domains;
  }

  for (const entry of raw.split(",")) {
    const candidate = entry.trim().toLowerCase();
    if (!candidate) {
      continue;
    }
    if (
      candidate.includes("*") ||
      candidate.includes("/") ||
      candidate.includes(":") ||
      candidate.includes("@") ||
      isPrivateOrLocalHostname(candidate) ||
      !VALID_DOMAIN_REGEX.test(candidate)
    ) {
      continue;
    }
    domains.add(candidate);
  }

  return domains;
}

export function isValidCloudinaryPublicId(value: string): boolean {
  const trimmed = value.trim();
  if (!CLOUDINARY_PUBLIC_ID_REGEX.test(trimmed)) {
    return false;
  }
  if (trimmed.includes("..") || trimmed.includes("//")) {
    return false;
  }
  return true;
}

export type ImageUrlValidationResult =
  | { ok: true; url: string; host: string | null }
  | { ok: false; error: string };

export function validateProductImageUrl(
  rawUrl: string,
  options: { allowLocalBundled?: boolean } = {},
): ImageUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "URL gambar wajib diisi." };
  }

  if (options.allowLocalBundled && trimmed.startsWith("/images/")) {
    if (
      trimmed.includes("..") ||
      trimmed.includes("//") ||
      trimmed.includes("\\") ||
      trimmed.includes("%") ||
      trimmed.includes("?") ||
      trimmed.includes("#") ||
      !LOCAL_BUNDLED_IMAGE_REGEX.test(trimmed)
    ) {
      return {
        ok: false,
        error: "Path gambar lokal harus berada di /images/ dengan format AVIF, WebP, JPEG, atau PNG.",
      };
    }

    return { ok: true, url: trimmed, host: null };
  }

  if (trimmed.includes("\\") || /%00/i.test(trimmed)) {
    return { ok: false, error: "Format URL gambar tidak valid." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Format URL gambar tidak valid." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "URL gambar eksternal harus menggunakan HTTPS." };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "URL gambar tidak boleh menyertakan kredensial.",
    };
  }

  if (parsed.port !== "" && parsed.port !== "443") {
    return { ok: false, error: "Port pada URL gambar tidak diizinkan." };
  }

  if (
    parsed.pathname.includes("..") ||
    parsed.pathname.includes("\\") ||
    /%00/i.test(parsed.pathname)
  ) {
    return { ok: false, error: "Path URL gambar tidak valid." };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || isPrivateOrLocalHostname(host)) {
    return {
      ok: false,
      error: "Hostname URL gambar eksternal tidak diizinkan.",
    };
  }

  const allowedDomains = getAllowedImageDomains();
  if (!allowedDomains.has(host)) {
    return {
      ok: false,
      error: "Domain URL gambar tidak termasuk dalam daftar domain yang diizinkan.",
    };
  }

  const lastSegment = parsed.pathname.split("/").pop() ?? "";
  const dotIndex = lastSegment.lastIndexOf(".");
  if (dotIndex !== -1) {
    const ext = lastSegment.slice(dotIndex).toLowerCase();
    if (!ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
      return {
        ok: false,
        error: "Format gambar harus berupa AVIF, WebP, JPEG, atau PNG.",
      };
    }
  } else if (host !== DEFAULT_ALLOWED_IMAGE_DOMAIN) {
    return {
      ok: false,
      error: "URL gambar eksternal harus diakhiri ekstensi AVIF, WebP, JPEG, atau PNG.",
    };
  }

  return { ok: true, url: parsed.toString(), host };
}

export function isValidMarketplaceUrl(
  rawUrl: string,
  platform?: "shopee" | "tokopedia",
): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== "https:") {
    return false;
  }

  if (parsed.username || parsed.password) {
    return false;
  }

  if (parsed.port !== "" && parsed.port !== "443") {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || isPrivateOrLocalHostname(host)) {
    return false;
  }

  const isShopee =
    host === "shopee.co.id" ||
    host.endsWith(".shopee.co.id") ||
    host === "shp.ee";
  const isTokopedia =
    host === "tokopedia.com" ||
    host.endsWith(".tokopedia.com") ||
    host === "tokopedia.link";

  if (platform === "shopee") {
    return isShopee;
  }
  if (platform === "tokopedia") {
    return isTokopedia;
  }
  return isShopee || isTokopedia;
}
