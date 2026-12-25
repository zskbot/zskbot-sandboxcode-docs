# DevHub implementation and verification boundaries

## Implemented in the foundation branch
- API process validates required environment variables without logging their values.
- Prisma client is isolated in `src/db.ts`; route modules no longer import the server entrypoint.
- Registration/login use bounded input validation, bcrypt password hashing, short-lived access tokens and route-level rate limits.
- Workspace and repository access checks are centralized. New repositories grant their creator MAINTAINER membership.
- Unit tests cover the role policy. PostgreSQL tenant-isolation test is gated by `TEST_DATABASE_URL`.
- GitHub Actions validates the Prisma schema, generates the client, compiles the API and frontend, and runs unit tests.

## Infrastructure still required before production claims
- Configure `DATABASE_URL`, `JWT_SECRET` and `TEST_DATABASE_URL` in the server/CI secret stores. Never commit or print their values.
- Run migration against a disposable test database, then run API integration and tenant-isolation suites against PostgreSQL.
- Git smart HTTP requires persistent repository storage, the Git executable/backend, authenticated receive-pack authorization and pre-receive enforcement. SSH requires a separately operated SSH gateway and key lifecycle. A database row or storage key is not a Git repository.
- Merge Requests require durable diff/review/approval state and Git ref updates.
- CI/CD requires isolated, resource-limited runners and artifact/log storage. Do not execute untrusted repository code in the API process.
- Web IDE requires an isolated workspace/runtime service and repository checkout integration.

These components must not be presented as operational until end-to-end tests pass in the target environment.
