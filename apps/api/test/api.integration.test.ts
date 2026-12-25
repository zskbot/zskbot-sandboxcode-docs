import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/server.js";
import { prisma } from "../src/db.js";

test("register, login, workspace creation and tenant boundary", async () => {
  const suffix = crypto.randomUUID().replaceAll("-", "").slice(0, 16);
  const emailA = `a-${suffix}@example.invalid`;
  const emailB = `b-${suffix}@example.invalid`;
  try {
    const registerA = await app.inject({
      method: "POST", url: "/v1/auth/register",
      payload: { email: emailA, username: `usera_${suffix}`, password: "Strong-Test-Password-123!" },
    });
    assert.equal(registerA.statusCode, 201);
    const accountA = registerA.json();
    assert.ok(accountA.accessToken);

    const loginA = await app.inject({
      method: "POST", url: "/v1/auth/login",
      payload: { identity: emailA, password: "Strong-Test-Password-123!" },
    });
    assert.equal(loginA.statusCode, 200);

    const registerB = await app.inject({
      method: "POST", url: "/v1/auth/register",
      payload: { email: emailB, username: `userb_${suffix}`, password: "Strong-Test-Password-123!" },
    });
    assert.equal(registerB.statusCode, 201);

    const workspaceResponse = await app.inject({
      method: "POST", url: "/v1/workspaces",
      headers: { authorization: `Bearer ${accountA.accessToken}` },
      payload: { name: "Integration workspace", slug: `integration-${suffix}` },
    });
    assert.equal(workspaceResponse.statusCode, 201);
    const workspace = workspaceResponse.json();

    const foreignRead = await app.inject({
      method: "GET", url: `/v1/workspaces/${workspace.id}/repositories`,
      headers: { authorization: `Bearer ${registerB.json().accessToken}` },
    });
    assert.equal(foreignRead.statusCode, 404);

    await prisma.workspace.delete({ where: { id: workspace.id } });
  } finally {
    await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
  }
});
