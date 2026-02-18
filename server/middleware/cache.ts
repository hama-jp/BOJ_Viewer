import type { Request, Response, NextFunction } from "express";

interface CacheEntry {
  data: unknown;
  contentType: string;
  createdAt: number;
  ttl: number;
}

const cache = new Map<string, CacheEntry>();
const MAX_CACHE_SIZE = 500;

// TTL values in milliseconds
const TTL = {
  metadata: 24 * 60 * 60 * 1000, // 24 hours
  layer: 24 * 60 * 60 * 1000, // 24 hours
  historicalData: 6 * 60 * 60 * 1000, // 6 hours
  currentMonthData: 30 * 60 * 1000, // 30 minutes
} as const;

function isCurrentMonth(url: string): boolean {
  const now = new Date();
  const yyyy = now.getFullYear().toString();
  const mm = (now.getMonth() + 1).toString().padStart(2, "0");
  const currentYM = `${yyyy}${mm}`;

  // If ENDDATE is not specified or includes current month, treat as current
  const endMatch = url.match(/ENDDATE=(\d{6})/i);
  if (!endMatch) return true;
  return endMatch[1] >= currentYM;
}

function getTtl(path: string, url: string): number {
  if (path.includes("/metadata")) return TTL.metadata;
  if (path.includes("/layer")) return TTL.layer;
  if (path.includes("/data")) {
    return isCurrentMonth(url) ? TTL.currentMonthData : TTL.historicalData;
  }
  return TTL.currentMonthData;
}

function evictOldest(): void {
  if (cache.size <= MAX_CACHE_SIZE) return;

  let oldestKey: string | null = null;
  let oldestTime = Infinity;

  for (const [key, entry] of cache) {
    if (entry.createdAt < oldestTime) {
      oldestTime = entry.createdAt;
      oldestKey = key;
    }
  }

  if (oldestKey) cache.delete(oldestKey);
}

function evictExpired(): void {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (now - entry.createdAt > entry.ttl) {
      cache.delete(key);
    }
  }
}

export function cacheMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const cacheKey = req.originalUrl;
  const cached = cache.get(cacheKey);

  if (cached) {
    const age = Date.now() - cached.createdAt;
    if (age < cached.ttl) {
      res.setHeader("X-Cache", "HIT");
      res.setHeader("Content-Type", cached.contentType);
      res.json(cached.data);
      return;
    }
    // Expired
    cache.delete(cacheKey);
  }

  // Store original json method to intercept response
  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => {
    // Only cache successful responses (2xx status codes)
    if (res.statusCode >= 200 && res.statusCode < 300) {
      const contentType =
        (res.getHeader("Content-Type") as string) || "application/json";
      const ttl = getTtl(req.path, req.originalUrl);

      cache.set(cacheKey, {
        data: body,
        contentType,
        createdAt: Date.now(),
        ttl,
      });

      evictOldest();
    }
    res.setHeader("X-Cache", "MISS");
    return originalJson(body);
  };

  next();
}

// Periodic cleanup every 10 minutes
setInterval(evictExpired, 10 * 60 * 1000);

export function getCacheStats() {
  return {
    size: cache.size,
    maxSize: MAX_CACHE_SIZE,
  };
}
