import type { FastifyInstance } from "fastify";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../server.js";

const registerSchema = z.object({ email: z.string().email().max(254), username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/), password: z.string().min(12).max(128), displayName: z.string().trim().min(1).max(80).optional() });
const loginSchema = z.object({ identity: z.string().min(1).max(254), password: z.string().min(1).max(128) });

export async function authRoutes(app: FastifyInstance) {
  app.post("/register", async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input", details: parsed.error.flatten() });
    const { email, username, password, displayName } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    const exists = await prisma.user.findFirst({ where: { OR: [{ email: normalizedEmail }, { username: username.toLowerCase() }] }, select: { id: true } });
    if (exists) return reply.code(409).send({ error: "account_conflict" });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({ data: { email: normalizedEmail, username: username.toLowerCase(), passwordHash, displayName }, select: { id: true, email: true, username: true, displayName: true, createdAt: true } });
    await prisma.auditEvent.create({ data: { actorId: user.id, action: "auth.register", targetType: "user", targetId: user.id } });
    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "15m" });
    return reply.code(201).send({ user, accessToken: token, tokenType: "Bearer", expiresIn: 900 });
  });
  app.post("/login", async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input" });
    const identity = parsed.data.identity.toLowerCase();
    const user = await prisma.user.findFirst({ where: { OR: [{ email: identity }, { username: identity }] } });
    const valid = user && !user.disabledAt && await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid || !user) return reply.code(401).send({ error: "invalid_credentials" });
    const token = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "15m" });
    return { user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName }, accessToken: token, tokenType: "Bearer", expiresIn: 900 };
  });
}
