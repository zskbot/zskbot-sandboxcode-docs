import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../server.js";
import { authenticate } from "../security.js";

const createSchema = z.object({ name: z.string().trim().min(2).max(80), slug: z.string().trim().min(2).max(48).regex(/^[a-z0-9][a-z0-9-]*$/) });

export async function workspaceRoutes(app: FastifyInstance) {
  app.post("/", { preHandler: authenticate }, async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input", details: parsed.error.flatten() });
    try {
      const workspace = await prisma.$transaction(async tx => {
        const created = await tx.workspace.create({ data: { ...parsed.data } });
        await tx.workspaceMember.create({ data: { workspaceId: created.id, userId: request.user.sub, role: "OWNER" } });
        await tx.auditEvent.create({ data: { actorId: request.user.sub, workspaceId: created.id, action: "workspace.create", targetType: "workspace", targetId: created.id } });
        return created;
      });
      return reply.code(201).send(workspace);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") return reply.code(409).send({ error: "workspace_slug_exists" });
      throw error;
    }
  });
}
