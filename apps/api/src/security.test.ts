import test from "node:test";
import assert from "node:assert/strict";
import { repositoryRoleAllows, workspaceRoleAllows } from "./security.js";

test("workspace role hierarchy is monotonic", () => {
  assert.equal(workspaceRoleAllows("OWNER", "ADMIN"), true);
  assert.equal(workspaceRoleAllows("DEVELOPER", "ADMIN"), false);
  assert.equal(workspaceRoleAllows("REPORTER", "DEVELOPER"), false);
});

test("workspace administrators inherit repository permissions", () => {
  assert.equal(repositoryRoleAllows("ADMIN", null, "PRIVATE", "MAINTAINER"), true);
  assert.equal(repositoryRoleAllows("DEVELOPER", null, "PRIVATE", "DEVELOPER"), true);
  assert.equal(repositoryRoleAllows("DEVELOPER", null, "PRIVATE", "MAINTAINER"), false);
});

test("public and internal visibility grants read only", () => {
  assert.equal(repositoryRoleAllows(null, null, "PUBLIC", "GUEST"), true);
  assert.equal(repositoryRoleAllows(null, null, "PUBLIC", "REPORTER"), false);
  assert.equal(repositoryRoleAllows("GUEST", null, "INTERNAL", "GUEST"), true);
  assert.equal(repositoryRoleAllows(null, null, "INTERNAL", "GUEST"), false);
});

test("explicit repository grants are respected", () => {
  assert.equal(repositoryRoleAllows(null, "DEVELOPER", "PRIVATE", "DEVELOPER"), true);
  assert.equal(repositoryRoleAllows(null, "REPORTER", "PRIVATE", "DEVELOPER"), false);
});
