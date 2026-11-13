import "server-only";
import { headers } from "next/headers";
import { lt, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** Client IP. On Vercel these headers are set by the platform, not the visitor. */
export async function clientIp() {
  const h = await headers();
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local"
  );
}

/**
 * Fixed-window limiter stored in Postgres, so every serverless instance shares
 * the same counters (an in-memory map would reset on each cold start).
 * `scope: "ip"` (default) counts per visitor; pass a string to count per
 * account/email instead, which stops attacks spread over many IPs.
 */
export async function rateLimit(key: string, limit: number, windowMs: number, scope?: string): Promise<boolean> {
  const id = `${key}:${scope ?? (await clientIp())}`.slice(0, 200);
  const resetAt = new Date(Date.now() + windowMs);
  try {
    const db = await getDb();
    const [row] = await db
      .insert(schema.rateLimits)
      .values({ key: id, count: 1, resetAt })
      .onConflictDoUpdate({
        target: schema.rateLimits.key,
        set: {
          count: sql`case when ${schema.rateLimits.resetAt} < now() then 1 else ${schema.rateLimits.count} + 1 end`,
          resetAt: sql`case when ${schema.rateLimits.resetAt} < now() then excluded.reset_at else ${schema.rateLimits.resetAt} end`,
        },
      })
      .returning({ count: schema.rateLimits.count });
    if (Math.random() < 0.01) {
      await db.delete(schema.rateLimits).where(lt(schema.rateLimits.resetAt, new Date(Date.now() - 86_400_000)));
    }
    return row.count <= limit;
  } catch (err) {
    console.error("[rate-limit] falling back to memory", err);
    return memoryLimit(id, limit, windowMs);
  }
}

const buckets = new Map<string, { count: number; resetAt: number }>();
function memoryLimit(id: string, limit: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(id);
  if (!b || b.resetAt < now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    return true;
  }
  return ++b.count <= limit;
}
