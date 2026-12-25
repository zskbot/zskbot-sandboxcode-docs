import type { FastifyRequest, FastifyReply } from "fastify";
import { prisma } from "./db.js";
import type { WorkspaceRole, RepositoryRole } from "@prisma/client";

export type Principal = { sub: string; email: string };
declare module "@fastify/jwt" { interface FastifyJWT { payload: Principal; user: Principal } }

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try { await request.jwtVerify(); }
  catch { return reply.code(401).send({ error: "unauthorized" }); }
}

const workspaceRank: Record<WorkspaceRole, number> = { GUEST: 0, REPORTER: 1, DEVELOPER: 2, ADMIN: 3, OWNER: 4 };
const repoRank: Record<RepositoryRole, number> = { GUEST: 0, REPORTER: 1, DEVELOPER: 2, MAINTAINER: 3 };

export function workspaceRoleAllows(actual: WorkspaceRole, minimum: WorkspaceRole): boolean {
  return workspaceRank[actual] >= workspaceRank[minimum];
}

export function repositoryRoleAllows(
  workspaceRole: WorkspaceRole | null,
  repositoryRole: RepositoryRole | null,
  visibility: "PRIVATE" | "INTERNAL" | "PUBLIC",
  minimum: RepositoryRole,
): boolean {
  if (workspaceRole === "OWNER" || workspaceRole === "ADMIN") return true;
  if (workspaceRole === "DEVELOPER") return minimum !== "MAINTAINER";
  if (visibility === "PUBLIC" && minimum === "GUEST") return true;
  if (visibility === "INTERNAL" && workspaceRole !== null && minimum === "GUEST") return true;
  return repositoryRole !== null && repoRank[repositoryRole] >= repoRank[minimum];
}

export async function requireWorkspaceRole(userId: string, workspaceId: string, minimum: WorkspaceRole) {
  const member = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId, userId } } });
  if (!member || !workspaceRoleAllows(member.role, minimum)) return null;
  return member;
}

export async function requireRepositoryRole(userId: string, repositoryId: string, minimum: RepositoryRole) {
  const repository = await prisma.repository.findUnique({
    where: { id: repositoryId },
    include: { workspace: { include: { members: { where: { userId }, select: { role: true } } } }, members: { where: { userId }, select: { role: true } } },
  });
  if (!repository || repository.archivedAt) return null;
  const workspaceRole = repository.workspace.members[0]?.role ?? null;
  const repositoryRole = repository.members[0]?.role ?? null;
  if (!repositoryRoleAllows(workspaceRole, repositoryRole, repository.visibility, minimum)) return null;
  return repository;
}
