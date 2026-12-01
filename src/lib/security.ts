import crypto from "crypto";
import { NextRequest } from "next/server";

interface RateBucket {
  count: number;
  resetAtMs: number;
}

const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, RateBucket>();

function pruneExpiredBuckets(now: number) {
  if (rateBuckets.size < MAX_RATE_BUCKETS) return;
  for (const [k, v] of rateBuckets) {
    if (v.resetAtMs <= now) {
      rateBuckets.delete(k);
    }
  }
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (oldestKey) rateBuckets.delete(oldestKey);
  }
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAtMs <= now) {
    rateBuckets.set(key, { count: 1, resetAtMs: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: NextRequest): string {
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp && cfIp.length <= 64) return cfIp;
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first && first.length <= 64) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp && realIp.length <= 64) return realIp;
  return "local";
}

export function isPayloadTooLarge(req: NextRequest, maxBytes: number): boolean {
  const raw = req.headers.get("content-length");
  if (!raw) return false;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > maxBytes;
}

export function isAllowedOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) {
    // Non-browser API callers or same-origin requests without Origin header;
    // if Sec-Fetch-Site is explicitly cross-site, reject.
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite === "cross-site") {
      return false;
    }
    return true;
  }

  try {
    const parsedOrigin = new URL(origin).origin;
    const reqOrigin = req.nextUrl.origin;
    if (parsedOrigin === reqOrigin) return true;

    const configuredSite = (process.env.NEXT_PUBLIC_SITE_URL || "https://capagraph.com")
      .trim()
      .replace(/\/+$/, "");
    const allowedOrigins = new Set<string>([
      configuredSite,
      "https://capagraph.com",
      "https://www.capagraph.com",
    ]);
    if (process.env.NODE_ENV !== "production") {
      allowedOrigins.add("http://localhost:3000");
      allowedOrigins.add("http://127.0.0.1:3000");
    }
    return allowedOrigins.has(parsedOrigin);
  } catch {
    return false;
  }
}

const DISALLOWED_PLACEHOLDER_SECRETS = new Set([
  "capagraph-dispatch-auto",
  "changeme",
  "secret",
  "default",
]);

export function verifySecretConstantTime(provided: string, expected: string): boolean {
  const cleanProvided = provided.trim();
  const cleanExpected = expected.trim();
  if (
    !cleanProvided ||
    !cleanExpected ||
    cleanExpected.length < 16 ||
    DISALLOWED_PLACEHOLDER_SECRETS.has(cleanExpected.toLowerCase())
  ) {
    return false;
  }

  const hashProvided = crypto.createHash("sha256").update(cleanProvided, "utf8").digest();
  const hashExpected = crypto.createHash("sha256").update(cleanExpected, "utf8").digest();
  return crypto.timingSafeEqual(hashProvided, hashExpected);
}

export function sanitizeHeaderLine(raw: string, maxLen = 160): string {
  return raw
    .replace(/[\r\n\0\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function parseSafeHttpsUrl(raw: string, maxLen = 500): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  if (/[\r\n\0\s<>]/.test(trimmed)) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;

    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) ||
      host.startsWith("[")
    ) {
      return null;
    }
    if (!host.includes(".")) return null;

    return parsed.toString();
  } catch {
    return null;
  }
}
