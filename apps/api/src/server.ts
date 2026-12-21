import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import { PrismaClient } from "@prisma/client";
import { authRoutes } from "./routes/auth.js";
import { repositoryRoutes } from "./routes/repositories.js";
import { workspaceRoutes } from "./routes/workspaces.js";

const required = ["DATABASE_URL", "JWT_SECRET"] as const;
for (const key of required) if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
if ((process.env.JWT_SECRET ?? "").length < 32) throw new Error("JWT_SECRET must contain at least 32 characters");

export const prisma = new PrismaClient();
const app = Fastify({ logger: true, trustProxy: false, bodyLimit: 1024 * 1024 });
await app.register(helmet);
await app.register(cors, { origin: process.env.CORS_ORIGIN?.split(",") ?? false, credentials: true });
await app.register(rateLimit, { max: 100, timeWindow: "1 minute" });
await app.register(jwt, { secret: process.env.JWT_SECRET! });
app.get("/health/live", async () => ({ status: "ok" }));
app.get("/health/ready", async (_request, reply) => {
  try { await prisma.$queryRaw`SELECT 1`; return { status: "ready", database: "connected" }; }
  catch { return reply.code(503).send({ status: "not_ready", database: "unavailable" }); }
});
await app.register(authRoutes, { prefix: "/v1/auth" });
await app.register(workspaceRoutes, { prefix: "/v1/workspaces" });
await app.register(repositoryRoutes, { prefix: "/v1" });
const close = async () => { await app.close(); await prisma.$disconnect(); };
process.on("SIGINT", close); process.on("SIGTERM", close);
await app.listen({ host: process.env.HOST ?? "127.0.0.1", port: Number(process.env.PORT ?? 4000) });
