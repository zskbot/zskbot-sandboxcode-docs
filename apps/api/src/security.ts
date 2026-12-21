import type { FastifyRequest, FastifyReply } from "fastify";
import { prisma } from "./server.js";
import type { WorkspaceRole, RepositoryRole } from "@prisma/client";

export type Principal = { sub: string; email: string };
declare module "@fastify/jwt" { interface FastifyJWT { payload: Principal; user: Principal } }

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try { await request.jwtVerify(); }
  catch { return reply.code(401).send({ error: "unauthorized" }); }
}
const workspaceRank: Record<WorkspaceRole, number> = { GUEST: 0, REPORTER: 1, DEVELOPER: 2, ADMIN: 3, OWNER: 4 };
const repoRank: Record<RepositoryRole, number> = { GUEST: 0, REPORTER: 1, DEVELOPER: 2, MAINTAINER: 3 };

export async function requireWorkspaceRole(userId: string, workspaceId: string, minimum: WorkspaceRole) {
  const member = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!member || workspaceRank[member.role] < workspaceRank[minimum]) return null;
  return member;
}
export async function requireRepositoryRole(userId: string, repositoryId: string, minimum: RepositoryRole) {
  const repository = await prisma.repository.findUnique({ where: { id: repositoryId }, include: { workspace: { include: { members: { where: { userId } } } }, members: { where: { userId } } } });
  if (!repository || repository.archivedAt) return null;
  const workspaceRole = repository.workspace.members[0]?.role;
  const grant = repository.members[0];
  const workspaceAllowed = workspaceRole === "OWNER" || workspaceRole === "ADMIN" || (workspaceRole === "DEVELOPER" && minimum !== "MAINTAINER");
  if (workspaceAllowed) return repository;
  if (repository.visibility === "PUBLIC" && minimum === "GUEST") return repository;
  if (!grant || repoRank[grant.role] < repoRank[minimum]) return null;
  return repository;
}
