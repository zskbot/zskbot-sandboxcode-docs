import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { prisma } from "./db.js";
import { authRoutes } from "./routes/auth.js";
import { repositoryRoutes } from "./routes/repositories.js";
import { workspaceRoutes } from "./routes/workspaces.js";

const jwtSecret = process.env.JWT_SECRET;
if (!process.env.DATABASE_URL) throw new Error("Missing required environment variable: DATABASE_URL");
if (!jwtSecret || Buffer.byteLength(jwtSecret, "utf8") < 32) {
  throw new Error("JWT_SECRET must contain at least 32 bytes");
}

export const app = Fastify({ logger: true, trustProxy: process.env.TRUST_PROXY === "true", bodyLimit: 1024 * 1024 });
await app.register(helmet);
await app.register(cors, { origin: process.env.CORS_ORIGIN?.split(",") ?? false, credentials: true });
await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });
await app.register(jwt, { secret: jwtSecret });
app.get("/health/live", async () => ({ status: "ok" }));
app.get("/health/ready", async (_request, reply) => {
  try { await prisma.$queryRaw`SELECT 1`; return { status: "ready", database: "connected" }; }
  catch { return reply.code(503).send({ status: "not_ready", database: "unavailable" }); }
});
await app.register(authRoutes, { prefix: "/v1/auth" });
await app.register(workspaceRoutes, { prefix: "/v1/workspaces" });
await app.register(repositoryRoutes, { prefix: "/v1" });

const close = async () => { await app.close(); await prisma.$disconnect(); };
process.once("SIGINT", () => { void close(); });
process.once("SIGTERM", () => { void close(); });
if (process.env.NODE_ENV !== "test") {
  await app.listen({ host: process.env.HOST ?? "0.0.0.0", port: Number(process.env.PORT ?? 4000) });
}
