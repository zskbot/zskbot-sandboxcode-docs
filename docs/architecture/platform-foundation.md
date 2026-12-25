# DevHub platform foundation

## Delivery boundary

This branch introduces the API and persistence foundation only. It does not claim to provide Git smart-HTTP transport, SSH transport, a runner, merge requests, or an IDE. No sample repositories, users, pipeline counts, or activity records are seeded.

## Services

- API: Fastify + TypeScript under `apps/api`.
- Persistence: PostgreSQL via Prisma.
- Identity: email/username + bcrypt password hashes; short-lived JWT access tokens.
- Authorization: workspace roles and repository grants, enforced server-side.
- Audit: append-only application audit events for registration and repository creation.

## Initial role model

Workspace roles: OWNER, ADMIN, DEVELOPER, REPORTER, GUEST.
Repository roles: MAINTAINER, DEVELOPER, REPORTER, GUEST.
Workspace owners/admins inherit repository administration. Developers can create repositories and perform non-maintainer repository actions. Explicit repository grants are required for other users.

## Configuration and local bring-up

1. Copy `apps/api/.env.example` to `.env` in the API working directory and set a unique JWT secret (32+ characters).
2. Supply a real PostgreSQL database through `DATABASE_URL`.
3. Run `npm install`, `npm run db:generate`, and `npm run db:dev` from `apps/api`.
4. Run `npm run dev`.
5. Verify `GET /health/live` and `GET /health/ready`.

The repository contains no credentials or database URL. Registration does not create a workspace automatically; workspace provisioning and owner bootstrap must be explicit operational actions.

## Security notes / known next work

- Add email verification, password reset, refresh-token rotation and revocation before production exposure.
- Add CSRF protection if cookie-based sessions are introduced; current API uses bearer tokens.
- Configure trusted proxy only behind a known proxy boundary.
- Add workspace creation/owner bootstrap endpoint with one-time setup authorization.
- Implement Git receive/upload-pack transport with isolated storage, quotas, hooks and object validation. Repository metadata alone is not Git hosting.
- Add integration tests for cross-tenant access and role matrices, then run against a real PostgreSQL instance.
