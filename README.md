# SocietyOS — Milestone 1

Foundation, authentication/RBAC/multi-tenancy, and Residents/Staff/Attendance CRUD for a
multi-tenant society management platform, replacing the legacy `SocietyManagementSystem.java`
console app. This is the first of several planned milestones — see **Scope** below for what
is and isn't here yet.

## Architecture

```
apps/
  api/      NestJS + Prisma + PostgreSQL — REST API at /api/v1
  web/      Next.js (App Router) — server-rendered UI, BFF session pattern
packages/
  shared/   Zod schemas + permission/role model, shared by both apps
scripts/
  migrate-legacy.ts   Imports the Java app's text-file data (see below)
```

**Multi-tenancy**: every tenant-scoped route is `/api/v1/societies/:societyId/...`. A
`TenantGuard` checks the caller's JWT membership against `:societyId` *before* any query
runs — never "fetch then authorize." See `apps/api/src/common/guards/`.

**Auth**: JWT access token (15 min) + rotating refresh token (7 days, hashed in DB,
revocable), argon2 password hashing. The browser never holds a token directly — the
Next.js server keeps it in an httpOnly session cookie and calls the API server-to-server
(BFF pattern), which sidesteps cross-origin cookie issues between `:3000` and `:4000` in
dev. See `apps/web/lib/session.ts`, `apps/web/lib/api-client.ts`, `apps/web/middleware.ts`.

**RBAC**: 13 roles seeded (`packages/shared/src/permissions.ts`), but only the roles this
milestone's modules use (SOCIETY_ADMIN, SECRETARY, OWNER/TENANT/RESIDENT read-only, plus
platform admins) have real permission grants — the rest are seeded for future milestones,
not faked capabilities today.

## Prerequisites

- Node.js 20+
- Docker Desktop (for local Postgres + Redis) — **not installed by this setup**; install it
  yourself, then run `docker compose up -d` from the repo root.

## Setup

```bash
npm install

cp docker-compose.yml docker-compose.yml   # already present — just run it
docker compose up -d

cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
# then edit apps/api/.env and apps/web/.env with real secrets before anything beyond local dev

# Create the test database once (used only by `npm test`):
#   psql -h localhost -U societyos -c "CREATE DATABASE societyos_test;"

npm run build:shared
npm run db:migrate   # applies Prisma migrations to societyos_dev
npm run db:seed      # seeds roles/permissions + a demo org/society/secretary (see console output for login)

npm run dev:api   # http://localhost:4000
npm run dev:web   # http://localhost:3000
```

## Testing

```bash
npm test -w apps/api
```

Runs against a dedicated `societyos_test` database (`DATABASE_URL_TEST` in
`apps/api/.env`), migrated automatically before the suite runs. Covers: auth flow (login/
refresh/logout/logout-all), RBAC (allowed/denied role, unauthenticated, wrong tenant),
**tenant isolation** (a Society A user cannot read/write Society B data even by guessing
IDs), Residents/Staff CRUD + search, attendance marking + duplicate-mark rejection, and
audit log creation.

The web app has no automated test suite in this milestone — verify manually by running
both dev servers and walking the golden path: log in → create a resident → see it in the
list → add staff → mark attendance twice (second attempt is rejected) → check Society
Settings.

## Migrating data from the Java app

```bash
npm run migrate:legacy -- --dir <path-to-java-app's-users-folder> --societyId <uuid> --actorUserId <uuid>
```

Add `--dry-run` to parse and print a report without touching the database (works without
Postgres running at all — useful for checking a legacy export before committing to it).
Donations and maintenance payments are detected and counted but **not imported** — there's
no Payment/Donation schema yet (Finance is a later milestone). See `scripts/migrate-legacy.ts`
for details and `scripts/fixtures/legacy-sample/` for a sample input matching the Java
app's exact text format.

## Scope of this milestone

**In**: foundation (monorepo, Postgres/Prisma, env validation, structured logging, audit
log), real authentication + RBAC + multi-tenancy, Buildings/Blocks/Flats, Residents CRUD +
search, Staff CRUD, Attendance (mark/duplicate-rejection/monthly summary), Society settings.

**Explicitly out, planned for later milestones**: finance/payments/donations, complaints,
documents, notices/events/polls, visitors/parking/vendors/assets, RAG, AI copilot, agents,
automation/workflows, billing/subscriptions, notifications, i18n, production Docker/CI-CD
deploy, dark mode toggle, command palette. Nothing in this codebase stubs or fakes these —
they simply aren't built yet.

## Known limitations

- No production Docker images or deploy pipeline yet — `docker-compose.yml` is dev-only
  (Postgres + Redis).
- Redis is provisioned but unused — reserved for the queue-based work in later milestones.
- The legacy migration script is verified via `--dry-run` against a synthetic fixture, not
  against real Java-app data (none exists on the source machine).
- Multi-society users get a minimal "choose a society" picker; there's no full society
  switcher in the main UI chrome yet.
