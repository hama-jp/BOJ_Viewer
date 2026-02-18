import { Router } from "express";
import type { Request, Response } from "express";
import { cacheMiddleware, getCacheStats } from "../middleware/cache.js";

const router = Router();

const BOJ_BASE = "https://www.stat-search.boj.or.jp/api/v1";

const ENDPOINTS: Record<string, string> = {
  "/data": `${BOJ_BASE}/getDataCode?`,
  "/layer": `${BOJ_BASE}/getDataLayer?`,
  "/metadata": `${BOJ_BASE}/getMetadata?`,
};

async function proxyRequest(
  bojUrl: string,
  queryString: string,
  res: Response,
): Promise<void> {
  const url = `${bojUrl}${queryString}`;

  const upstream = await fetch(url, {
    headers: {
      "Accept-Encoding": "gzip",
    },
  });

  if (!upstream.ok) {
    res.status(upstream.status).json({
      error: `BOJ API returned ${upstream.status}`,
      statusText: upstream.statusText,
    });
    return;
  }

  const data = await upstream.json();
  res.json(data);
}

function buildQueryString(query: Record<string, unknown>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  }
  return params.toString();
}

// Data endpoint (getDataCode)
router.get("/data", cacheMiddleware, async (req: Request, res: Response) => {
  try {
    const qs = buildQueryString(req.query as Record<string, unknown>);
    await proxyRequest(ENDPOINTS["/data"], qs, res);
  } catch (error) {
    console.error("[BOJ Proxy] /data error:", error);
    res.status(502).json({ error: "Failed to fetch data from BOJ API" });
  }
});

// Layer endpoint (getDataLayer)
router.get("/layer", cacheMiddleware, async (req: Request, res: Response) => {
  try {
    const qs = buildQueryString(req.query as Record<string, unknown>);
    await proxyRequest(ENDPOINTS["/layer"], qs, res);
  } catch (error) {
    console.error("[BOJ Proxy] /layer error:", error);
    res.status(502).json({ error: "Failed to fetch layer data from BOJ API" });
  }
});

// Metadata endpoint (getMetadata)
router.get(
  "/metadata",
  cacheMiddleware,
  async (req: Request, res: Response) => {
    try {
      const qs = buildQueryString(req.query as Record<string, unknown>);
      await proxyRequest(ENDPOINTS["/metadata"], qs, res);
    } catch (error) {
      console.error("[BOJ Proxy] /metadata error:", error);
      res
        .status(502)
        .json({ error: "Failed to fetch metadata from BOJ API" });
    }
  },
);

// Health check
router.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    cache: getCacheStats(),
  });
});

export default router;
