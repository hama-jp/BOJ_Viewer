import express from "express";
import cors from "cors";
import bojRoutes from "./routes/boj.js";
import { rateLimitMiddleware } from "./middleware/rateLimit.js";

const app = express();
const PORT = 3001;

// CORS
app.use(cors());

// Rate limiting on BOJ API routes
app.use("/api/boj", rateLimitMiddleware);

// BOJ API proxy routes
app.use("/api/boj", bojRoutes);

app.listen(PORT, () => {
  console.log(`[BOJ Proxy] Server running on http://localhost:${PORT}`);
  console.log(`[BOJ Proxy] Endpoints:`);
  console.log(`  GET /api/boj/data     -> BOJ getDataCode`);
  console.log(`  GET /api/boj/layer    -> BOJ getDataLayer`);
  console.log(`  GET /api/boj/metadata -> BOJ getMetadata`);
  console.log(`  GET /api/boj/health   -> Health check`);
});
