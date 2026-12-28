import "server-only";
import { createHmac, randomBytes } from "node:crypto";
import mariadb, { type Pool } from "mariadb";
import { RateLimiterMySQL, RateLimiterRes } from "rate-limiter-flexible";

export type AdminRateLimitAction =
  | "upload_image"
  | "upload_image_hourly"
  | "product_mutation"
  | "product_toggle"
  | "product_bulk"
  | "product_duplicate"
  | "product_reorder"
  | "testimonial_mutation"
  | "testimonial_bulk"
  | "settings_mutation"
  | "store_settings_mutation"
  | "data_export"
  | "data_export_hourly"
  | "media_scan"
  | "media_scan_hourly"
  | "media_orphan_cleanup"
  | "security_sensitive"
  | "security_session_revoke";

export type PublicEventRateLimitBucket =
  | "pub_click_global"
  | "pub_click_ip"
  | "pub_click_ip_hourly"
  | "pub_click_dedupe";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

export interface PublicClickRateLimitResult extends RateLimitResult {
  exceededBucket?: PublicEventRateLimitBucket;
}

interface BucketConfig {
  keyPrefix: string;
  points: number;
  duration: number; // seconds
}

type CanonicalAdminBucket = Exclude<
  AdminRateLimitAction,
  "store_settings_mutation"
>;

const ADMIN_BUCKET_CONFIGS: Record<CanonicalAdminBucket, BucketConfig> = {
  upload_image: {
    keyPrefix: "upload",
    points: 10,
    duration: 60,
  },
  upload_image_hourly: {
    keyPrefix: "upload_hr",
    points: 60,
    duration: 3600,
  },
  product_mutation: {
    keyPrefix: "prod_mut",
    points: 30,
    duration: 60,
  },
  product_toggle: {
    keyPrefix: "prod_tog",
    points: 60,
    duration: 60,
  },
  product_bulk: {
    keyPrefix: "prod_bulk",
    points: 10,
    duration: 60,
  },
  product_duplicate: {
    keyPrefix: "prod_dup",
    points: 15,
    duration: 60,
  },
  product_reorder: {
    keyPrefix: "prod_reord",
    points: 30,
    duration: 60,
  },
  testimonial_mutation: {
    keyPrefix: "rev_mut",
    points: 30,
    duration: 60,
  },
  testimonial_bulk: {
    keyPrefix: "rev_bulk",
    points: 10,
    duration: 60,
  },
  settings_mutation: {
    keyPrefix: "set_mut",
    points: 20,
    duration: 60,
  },
  data_export: {
    keyPrefix: "exp",
    points: 10,
    duration: 60,
  },
  data_export_hourly: {
    keyPrefix: "exp_hr",
    points: 60,
    duration: 3600,
  },
  media_scan: {
    keyPrefix: "m_scan",
    points: 6,
    duration: 300,
  },
  media_scan_hourly: {
    keyPrefix: "m_scan_hr",
    points: 20,
    duration: 3600,
  },
  media_orphan_cleanup: {
    keyPrefix: "m_clean",
    points: 5,
    duration: 300,
  },
  security_sensitive: {
    keyPrefix: "sec_sens",
    points: 5,
    duration: 900,
  },
  security_session_revoke: {
    keyPrefix: "sec_sess",
    points: 15,
    duration: 300,
  },
};

const PUBLIC_EVENT_BUCKET_CONFIGS: Record<
  PublicEventRateLimitBucket,
  BucketConfig
> = {
  pub_click_global: {
    keyPrefix: "pub_g",
    points: 600,
    duration: 60,
  },
  pub_click_ip: {
    keyPrefix: "pub_ip",
    points: 30,
    duration: 60,
  },
  pub_click_ip_hourly: {
    keyPrefix: "pub_ip_hr",
    points: 120,
    duration: 3600,
  },
  pub_click_dedupe: {
    keyPrefix: "pub_dd",
    points: 5,
    duration: 60,
  },
};

interface RateLimitPoolBundle {
  pool: Pool;
  dbName: string;
  limiters: Map<string, RateLimiterMySQL>;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __kopiRakyatRateLimitBundle?: RateLimitPoolBundle;
  __kopiRakyatEphemeralVisitorSecret?: string;
};

function formatMysqlIdentifierPlaceholders(
  sql: string,
  params: unknown[],
): { sql: string; params: unknown[] } {
  if (!Array.isArray(params) || !sql.includes("??")) {
    return { sql, params: params ?? [] };
  }

  const outParams: unknown[] = [];
  let idx = 0;
  const outSql = sql.replace(/\?\?|\?/g, (token) => {
    const val = params[idx++];
    if (token === "??") {
      return "`" + String(val).replace(/`/g, "``") + "`";
    }
    outParams.push(val);
    return "?";
  });

  return { sql: outSql, params: outParams };
}

function createMariaDbCompatClient(pool: Pool) {
  return {
    getConnection(cb: (err: Error | null, conn?: unknown) => void): void {
      pool.getConnection().then(
        (conn) => {
          const wrappedConn = {
            query(
              sql: string,
              valuesOrCb: unknown,
              maybeCb?: (err: Error | null, res?: unknown) => void,
            ) {
              const hasValues = typeof valuesOrCb !== "function";
              const callback = (hasValues ? maybeCb : valuesOrCb) as
                | ((err: Error | null, res?: unknown) => void)
                | undefined;
              const rawValues =
                hasValues && Array.isArray(valuesOrCb) ? valuesOrCb : [];

              const { sql: finalSql, params } =
                formatMysqlIdentifierPlaceholders(sql, rawValues);

              conn.query(finalSql, params).then(
                (result) => callback?.(null, result),
                (error: Error) => callback?.(error),
              );
            },
            rollback(cbFn?: (err?: Error | null) => void) {
              conn.rollback().then(
                () => cbFn?.(null),
                (error: Error) => cbFn?.(error),
              );
            },
            release() {
              conn.release();
            },
          };

          cb(null, wrappedConn);
        },
        (error: Error) => cb(error),
      );
    },
  };
}

function getRateLimitBundle(): RateLimitPoolBundle {
  if (globalForRateLimit.__kopiRakyatRateLimitBundle) {
    return globalForRateLimit.__kopiRakyatRateLimitBundle;
  }

  const rawUrl = (process.env.DATABASE_URL ?? "").trim();
  if (!rawUrl) {
    throw new Error("DATABASE_URL wajib dikonfigurasi untuk rate limiter.");
  }

  const parsed = new URL(rawUrl);
  const dbName = parsed.pathname.replace(/^\//, "");
  if (!dbName) {
    throw new Error("Nama database pada DATABASE_URL tidak valid.");
  }

  const pool = mariadb.createPool({
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database: dbName,
    connectionLimit: 5,
    bigIntAsNumber: true,
  });

  const bundle: RateLimitPoolBundle = {
    pool,
    dbName,
    limiters: new Map(),
  };

  globalForRateLimit.__kopiRakyatRateLimitBundle = bundle;
  return bundle;
}

function getAdminLimiter(bucketName: CanonicalAdminBucket): RateLimiterMySQL {
  const bundle = getRateLimitBundle();
  const cacheKey = `admin:${bucketName}`;
  const existing = bundle.limiters.get(cacheKey);
  if (existing) {
    return existing;
  }

  const config = ADMIN_BUCKET_CONFIGS[bucketName];
  const limiter = new RateLimiterMySQL({
    storeClient: createMariaDbCompatClient(bundle.pool),
    storeType: "pool",
    dbName: bundle.dbName,
    tableName: "admin_action_rate_limit",
    tableCreated: true,
    points: config.points,
    duration: config.duration,
    keyPrefix: config.keyPrefix,
    // Jalankan pembersihan otomatis hanya pada satu bucket per tabel untuk menghindari timer ganda
    clearExpiredByTimeout: bucketName === "product_mutation",
  });

  bundle.limiters.set(cacheKey, limiter);
  return limiter;
}

function getPublicEventLimiter(
  bucketName: PublicEventRateLimitBucket,
): RateLimiterMySQL {
  const bundle = getRateLimitBundle();
  const cacheKey = `public:${bucketName}`;
  const existing = bundle.limiters.get(cacheKey);
  if (existing) {
    return existing;
  }

  const config = PUBLIC_EVENT_BUCKET_CONFIGS[bucketName];
  const limiter = new RateLimiterMySQL({
    storeClient: createMariaDbCompatClient(bundle.pool),
    storeType: "pool",
    dbName: bundle.dbName,
    tableName: "public_event_rate_limit",
    tableCreated: true,
    points: config.points,
    duration: config.duration,
    keyPrefix: config.keyPrefix,
    // Pembersihan otomatis aktif tepat pada 1 bucket untuk tabel public_event_rate_limit
    clearExpiredByTimeout: bucketName === "pub_click_global",
  });

  bundle.limiters.set(cacheKey, limiter);
  return limiter;
}

async function consumeFromLimiter(
  limiter: RateLimiterMySQL,
  config: BucketConfig,
  bucketLabel: string,
  keySuffix: string,
): Promise<RateLimitResult> {
  try {
    const res = await limiter.consume(keySuffix, 1);
    return {
      allowed: true,
      limit: config.points,
      remaining: Math.max(res.remainingPoints, 0),
      retryAfterSeconds: Math.max(Math.ceil(res.msBeforeNext / 1000), 1),
    };
  } catch (error) {
    if (error instanceof RateLimiterRes) {
      return {
        allowed: false,
        limit: config.points,
        remaining: 0,
        retryAfterSeconds: Math.max(Math.ceil(error.msBeforeNext / 1000), 1),
      };
    }

    console.error(
      "[rate-limit] Kesalahan penyimpanan MariaDB:",
      bucketLabel,
      error,
    );
    return {
      allowed: false,
      limit: config.points,
      remaining: 0,
      retryAfterSeconds: 60,
    };
  }
}

async function consumeAdminSingleBucket(
  bucketName: CanonicalAdminBucket,
  keySuffix: string,
): Promise<RateLimitResult> {
  const config = ADMIN_BUCKET_CONFIGS[bucketName];
  const limiter = getAdminLimiter(bucketName);
  return consumeFromLimiter(limiter, config, bucketName, keySuffix);
}

async function consumePublicSingleBucket(
  bucketName: PublicEventRateLimitBucket,
  keySuffix: string,
): Promise<RateLimitResult> {
  const config = PUBLIC_EVENT_BUCKET_CONFIGS[bucketName];
  const limiter = getPublicEventLimiter(bucketName);
  return consumeFromLimiter(limiter, config, bucketName, keySuffix);
}

export async function consumeAdminRateLimit(params: {
  action: AdminRateLimitAction;
  userId: string;
  ipAddress: string | null;
}): Promise<RateLimitResult> {
  const safeUserId = params.userId.trim().slice(0, 100);
  const safeIp = (params.ipAddress ?? "direct").trim().slice(0, 64);
  const canonicalAction: CanonicalAdminBucket =
    params.action === "store_settings_mutation"
      ? "settings_mutation"
      : params.action;

  if (canonicalAction === "upload_image") {
    const perMinute = await consumeAdminSingleBucket(
      "upload_image",
      `${safeUserId}:${safeIp}`,
    );
    if (!perMinute.allowed) {
      return perMinute;
    }

    const perHour = await consumeAdminSingleBucket(
      "upload_image_hourly",
      safeUserId,
    );
    if (!perHour.allowed) {
      return perHour;
    }

    return perMinute;
  }

  if (canonicalAction === "data_export") {
    const perMinute = await consumeAdminSingleBucket("data_export", safeUserId);
    if (!perMinute.allowed) {
      return perMinute;
    }

    const perHour = await consumeAdminSingleBucket(
      "data_export_hourly",
      safeUserId,
    );
    if (!perHour.allowed) {
      return perHour;
    }

    return perMinute;
  }

  if (canonicalAction === "media_scan") {
    const perWindow = await consumeAdminSingleBucket("media_scan", safeUserId);
    if (!perWindow.allowed) {
      return perWindow;
    }

    const perHour = await consumeAdminSingleBucket(
      "media_scan_hourly",
      safeUserId,
    );
    if (!perHour.allowed) {
      return perHour;
    }

    return perWindow;
  }

  return consumeAdminSingleBucket(canonicalAction, safeUserId);
}

function resolvePublicVisitorHmacSecret(): string {
  const configured = (process.env.BETTER_AUTH_SECRET ?? "").trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "BETTER_AUTH_SECRET wajib dikonfigurasi di environment production.",
    );
  }

  if (!globalForRateLimit.__kopiRakyatEphemeralVisitorSecret) {
    globalForRateLimit.__kopiRakyatEphemeralVisitorSecret =
      randomBytes(32).toString("hex");
  }

  return globalForRateLimit.__kopiRakyatEphemeralVisitorSecret;
}

/**
 * Menghasilkan kunci pengunjung harian ter-HMAC (24 hex char) dari IP + tanggal WIB.
 * Tidak pernah menyimpan IP mentah pengunjung ke MariaDB (zero PII).
 */
export function computePublicVisitorKey(
  ipAddress: string | null,
  dateKeyWib: string,
): string {
  const baseSecret = resolvePublicVisitorHmacSecret();
  const dailySalt = createHmac("sha256", baseSecret)
    .update(`kopi-rakyat:public-click-salt:v1:${dateKeyWib}`)
    .digest();

  const normalizedIp = (ipAddress ?? "direct").trim().slice(0, 64) || "direct";
  return createHmac("sha256", dailySalt)
    .update(normalizedIp)
    .digest("hex")
    .slice(0, 24);
}

export async function consumePublicClickRateLimit(params: {
  ipAddress: string | null;
  dateKeyWib: string;
  target: string;
  productKey: string;
}): Promise<PublicClickRateLimitResult> {
  const visitorKey = computePublicVisitorKey(
    params.ipAddress,
    params.dateKeyWib,
  );

  const globalRes = await consumePublicSingleBucket("pub_click_global", "all");
  if (!globalRes.allowed) {
    return { ...globalRes, exceededBucket: "pub_click_global" };
  }

  const perIpMinute = await consumePublicSingleBucket(
    "pub_click_ip",
    visitorKey,
  );
  if (!perIpMinute.allowed) {
    return { ...perIpMinute, exceededBucket: "pub_click_ip" };
  }

  const perIpHour = await consumePublicSingleBucket(
    "pub_click_ip_hourly",
    visitorKey,
  );
  if (!perIpHour.allowed) {
    return { ...perIpHour, exceededBucket: "pub_click_ip_hourly" };
  }

  const safeTarget = params.target.trim().slice(0, 32);
  const safeProductKey = params.productKey.trim().slice(0, 64);
  const dedupeKey = `${visitorKey}:${safeTarget}:${safeProductKey}`;
  const dedupeRes = await consumePublicSingleBucket(
    "pub_click_dedupe",
    dedupeKey,
  );
  if (!dedupeRes.allowed) {
    return { ...dedupeRes, exceededBucket: "pub_click_dedupe" };
  }

  return dedupeRes;
}
