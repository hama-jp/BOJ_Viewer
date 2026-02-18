import type { Request, Response, NextFunction } from "express";

interface RateLimitEntry {
  count: number;
  resetAt: number;
  lastRequest: number;
}

const ipLimits = new Map<string, RateLimitEntry>();
const globalState: RateLimitEntry = {
  count: 0,
  resetAt: Date.now() + 60_000,
  lastRequest: 0,
};

const IP_MAX = 60;
const GLOBAL_MAX = 120;
const WINDOW_MS = 60_000;

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") return forwarded.split(",")[0].trim();
  return req.ip ?? "unknown";
}

function resetIfExpired(entry: RateLimitEntry): void {
  const now = Date.now();
  if (now >= entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + WINDOW_MS;
  }
}

export function rateLimitMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const now = Date.now();

  // Global rate limit
  resetIfExpired(globalState);
  if (globalState.count >= GLOBAL_MAX) {
    res.status(429).json({ error: "Global rate limit exceeded." });
    return;
  }

  // Per-IP rate limit
  const ip = getClientIp(req);
  let ipEntry = ipLimits.get(ip);
  if (!ipEntry) {
    ipEntry = { count: 0, resetAt: now + WINDOW_MS, lastRequest: 0 };
    ipLimits.set(ip, ipEntry);
  }
  resetIfExpired(ipEntry);

  if (ipEntry.count >= IP_MAX) {
    res.status(429).json({ error: "Per-IP rate limit exceeded." });
    return;
  }

  // Record the request
  globalState.count++;
  globalState.lastRequest = now;
  ipEntry.count++;
  ipEntry.lastRequest = now;

  next();
}

// Periodic cleanup of stale IP entries
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of ipLimits) {
    if (now - entry.lastRequest > WINDOW_MS * 2) {
      ipLimits.delete(ip);
    }
  }
}, WINDOW_MS * 2);
