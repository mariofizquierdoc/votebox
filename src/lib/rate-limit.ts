import "server-only";
import { headers } from "next/headers";

// In-memory limiter for FAILED attempts only (unknown email, already voted, wrong password).
// The whole office likely shares one public IP, so successful votes are never counted.
// Fine for a single `next start` process on one instance.
const failures = new Map<string, { count: number; resetAt: number }>();

export function tooManyFailures(key: string, limit: number): boolean {
  const entry = failures.get(key);
  return !!entry && entry.resetAt > Date.now() && entry.count >= limit;
}

export function recordFailure(key: string, windowMs: number): void {
  const now = Date.now();
  const entry = failures.get(key);
  if (!entry || entry.resetAt <= now) {
    failures.set(key, { count: 1, resetAt: now + windowMs });
    if (failures.size > 10_000) for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
  } else {
    entry.count++;
  }
}

/** Client IP as set by Nginx (`proxy_set_header X-Real-IP $remote_addr`). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}
