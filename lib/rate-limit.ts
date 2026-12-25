import "server-only";
import mariadb, { type Pool } from "mariadb";
import { RateLimiterMySQL, RateLimiterRes } from "rate-limiter-flexible";

export type AdminRateLimitAction =
  | "upload_image"
  | "product_mutation"
  | "product_toggle"
  | "testimonial_mutation"
  | "security_sensitive"
  | "security_session_revoke";

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

interface BucketConfig {
  keyPrefix: string;
  points: number;
  duration: number; // seconds
}

const BUCKET_CONFIGS: Record<
  AdminRateLimitAction | "upload_image_hourly",
  BucketConfig
> = {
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
  testimonial_mutation: {
    keyPrefix: "rev_mut",
    points: 30,
    duration: 60,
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

interface RateLimitPoolBundle {
  pool: Pool;
  dbName: string;
  limiters: Map<string, RateLimiterMySQL>;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __kopiRakyatRateLimitBundle?: RateLimitPoolBundle;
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
    getConnection(
      cb: (err: Error | null, conn?: unknown) => void,
    ): void {
      pool.getConnection().then(
        (conn) => {
          const wrappedConn = {
            query(
              sql: string,
              valuesOrCb: unknown,
              maybeCb?: (err: Error | null, res?: unknown) => void,
            ) {
              const hasValues = typeof valuesOrCb !== "function";
              const callback = (
                hasValues ? maybeCb : valuesOrCb
              ) as ((err: Error | null, res?: unknown) => void) | undefined;
              const rawValues = hasValues && Array.isArray(valuesOrCb)
                ? valuesOrCb
                : [];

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

function getLimiter(
  bucketName: keyof typeof BUCKET_CONFIGS,
): RateLimiterMySQL {
  const bundle = getRateLimitBundle();
  const existing = bundle.limiters.get(bucketName);
  if (existing) {
    return existing;
  }

  const config = BUCKET_CONFIGS[bucketName];
  const limiter = new RateLimiterMySQL({
    storeClient: createMariaDbCompatClient(bundle.pool),
    storeType: "pool",
    dbName: bundle.dbName,
    tableName: "admin_action_rate_limit",
    tableCreated: true,
    points: config.points,
    duration: config.duration,
    keyPrefix: config.keyPrefix,
    // Jalankan pembersihan otomatis hanya pada satu bucket untuk menghindari timer ganda
    clearExpiredByTimeout: bucketName === "product_mutation",
  });

  bundle.limiters.set(bucketName, limiter);
  return limiter;
}

async function consumeSingleBucket(
  bucketName: keyof typeof BUCKET_CONFIGS,
  keySuffix: string,
): Promise<RateLimitResult> {
  const config = BUCKET_CONFIGS[bucketName];
  const limiter = getLimiter(bucketName);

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

    // Fail-closed? Untuk mencegah bypass atau crash tak terkendali, log dan kembalikan error terkontrol
    console.error("[rate-limit] Kesalahan penyimpanan MariaDB:", bucketName, error);
    return {
      allowed: false,
      limit: config.points,
      remaining: 0,
      retryAfterSeconds: 60,
    };
  }
}

export async function consumeAdminRateLimit(params: {
  action: AdminRateLimitAction;
  userId: string;
  ipAddress: string | null;
}): Promise<RateLimitResult> {
  const safeUserId = params.userId.trim().slice(0, 100);
  const safeIp = (params.ipAddress ?? "direct").trim().slice(0, 64);

  if (params.action === "upload_image") {
    const perMinute = await consumeSingleBucket(
      "upload_image",
      `${safeUserId}:${safeIp}`,
    );
    if (!perMinute.allowed) {
      return perMinute;
    }

    const perHour = await consumeSingleBucket(
      "upload_image_hourly",
      safeUserId,
    );
    if (!perHour.allowed) {
      return perHour;
    }

    return perMinute;
  }

  return consumeSingleBucket(params.action, safeUserId);
}
