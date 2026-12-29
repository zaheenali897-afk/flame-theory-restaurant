import "server-only";
import { db } from "./db";
import { sha256 } from "./crypto";

export class RateLimited extends Error {
  constructor() {
    super("Too many attempts. Wait a few minutes and try again.");
  }
}

/** Fixed-window limiter in Postgres, so it holds across serverless instances. */
export async function rateLimit(scope: string, id: string, max: number, seconds: number) {
  const key = `${scope}:${sha256(id).slice(0, 32)}`;
  const resetAt = new Date(Date.now() + seconds * 1000);
  const [row] = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" < now() AT TIME ZONE 'UTC' THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() AT TIME ZONE 'UTC' THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"`;
  if (row.count > max) throw new RateLimited();
}
