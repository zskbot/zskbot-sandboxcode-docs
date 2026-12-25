import type { FastifyInstance } from "fastify";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { prisma } from "../db.js";

const registerSchema = z.object({
  email: z.string().email().max(254),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(12).max(128),
  displayName: z.string().trim().min(1).max(80).optional(),
});
const loginSchema = z.object({ identity: z.string().min(1).max(254), password: z.string().min(1).max(128) });

export async function authRoutes(app: FastifyInstance) {
  app.post("/register", { config: { rateLimit: { max: 5, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input", details: parsed.error.flatten() });
    const { email, username, password, displayName } = parsed.data;
    const normalizedEmail = email.toLowerCase();
    try {
      const user = await prisma.$transaction(async tx => {
        const created = await tx.user.create({
          data: { email: normalizedEmail, username: username.toLowerCase(), passwordHash: await bcrypt.hash(password, 12), displayName },
          select: { id: true, email: true, username: true, displayName: true, createdAt: true },
        });
        await tx.auditEvent.create({ data: { actorId: created.id, action: "auth.register", targetType: "user", targetId: created.id } });
        return created;
      });
      const accessToken = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "15m" });
      return reply.code(201).send({ user, accessToken, tokenType: "Bearer", expiresIn: 900 });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") return reply.code(409).send({ error: "account_conflict" });
      throw error;
    }
  });

  app.post("/login", { config: { rateLimit: { max: 10, timeWindow: "15 minutes" } } }, async (request, reply) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input" });
    const identity = parsed.data.identity.toLowerCase();
    const user = await prisma.user.findFirst({ where: { OR: [{ email: identity }, { username: identity }] } });
    const valid = user && !user.disabledAt && await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid || !user) return reply.code(401).send({ error: "invalid_credentials" });
    const accessToken = app.jwt.sign({ sub: user.id, email: user.email }, { expiresIn: "15m" });
    return { user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName }, accessToken, tokenType: "Bearer", expiresIn: 900 };
  });
}
