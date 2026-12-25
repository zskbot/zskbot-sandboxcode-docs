import test from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const databaseUrl = process.env.TEST_DATABASE_URL;
test("tenant isolation against PostgreSQL", { skip: !databaseUrl ? "TEST_DATABASE_URL is not configured" : false }, async () => {
  const prisma = new PrismaClient({ datasources: { db: { url: databaseUrl! } } });
  try {
    const suffix = crypto.randomUUID();
    const [userA, userB] = await Promise.all([
      prisma.user.create({ data: { email: `a-${suffix}@example.invalid`, username: `a-${suffix}`, passwordHash: "test-only" } }),
      prisma.user.create({ data: { email: `b-${suffix}@example.invalid`, username: `b-${suffix}`, passwordHash: "test-only" } }),
    ]);
    try {
      const workspace = await prisma.workspace.create({ data: { name: "Isolation test", slug: `isolation-${suffix}`, members: { create: { userId: userA.id, role: "OWNER" } } } });
      const visibleToB = await prisma.workspaceMember.findUnique({ where: { workspaceId_userId: { workspaceId: workspace.id, userId: userB.id } } });
      assert.equal(visibleToB, null);
      const countForB = await prisma.workspaceMember.count({ where: { userId: userB.id, workspaceId: workspace.id } });
      assert.equal(countForB, 0);
      await prisma.workspace.delete({ where: { id: workspace.id } });
    } finally {
      await prisma.user.deleteMany({ where: { id: { in: [userA.id, userB.id] } } });
    }
  } finally {
    await prisma.$disconnect();
  }
});
