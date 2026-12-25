import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../db.js";
import { authenticate, requireWorkspaceRole } from "../security.js";

const createSchema = z.object({
  workspaceId: z.string().uuid(), name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(100).regex(/^[a-z0-9][a-z0-9._-]*$/),
  description: z.string().max(500).optional(), visibility: z.enum(["PRIVATE", "INTERNAL", "PUBLIC"]).default("PRIVATE"),
});
export async function repositoryRoutes(app: FastifyInstance) {
  app.post("/repositories", { preHandler: authenticate }, async (request, reply) => {
    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: "invalid_input", details: parsed.error.flatten() });
    const { workspaceId, name, slug, description, visibility } = parsed.data;
    const member = await requireWorkspaceRole(request.user.sub, workspaceId, "DEVELOPER");
    if (!member) return reply.code(404).send({ error: "workspace_not_found_or_forbidden" });
    try {
      const repository = await prisma.$transaction(async tx => {
        const created = await tx.repository.create({
          data: { workspaceId, creatorId: request.user.sub, name, slug, description, visibility, storageKey: `${workspaceId}/${slug}-${crypto.randomUUID()}.git` },
        });
        await tx.repositoryMember.create({ data: { repositoryId: created.id, userId: request.user.sub, role: "MAINTAINER" } });
        await tx.auditEvent.create({ data: { actorId: request.user.sub, workspaceId, action: "repository.create", targetType: "repository", targetId: created.id, metadata: { slug, visibility } } });
        return created;
      });
      return reply.code(201).send(repository);
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "P2002") return reply.code(409).send({ error: "repository_exists" });
      throw error;
    }
  });
  app.get("/workspaces/:workspaceId/repositories", { preHandler: authenticate }, async (request, reply) => {
    const params = z.object({ workspaceId: z.string().uuid() }).safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: "invalid_workspace_id" });
    const member = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: params.data.workspaceId, userId: request.user.sub } } });
    if (!member) return reply.code(404).send({ error: "workspace_not_found" });
    const repositories = await prisma.repository.findMany({
      where: { workspaceId: params.data.workspaceId, archivedAt: null },
      orderBy: { updatedAt: "desc" },
      select: { id: true, name: true, slug: true, description: true, visibility: true, defaultBranch: true, createdAt: true, updatedAt: true },
    });
    return { repositories };
  });
}
