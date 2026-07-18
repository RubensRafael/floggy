# fullstack-repo

Opinionated TypeScript monorepo starter: **NestJS** API + **Next.js** web + **Prisma** (Postgres/Neon) + **Redis**, wired with a real CI/CD pipeline, an e2e test harness, versioned migrations and env validation.

## Stack

| Layer | Tech |
|-------|------|
| Monorepo | Turborepo + npm workspaces |
| API | NestJS 11, JWT auth, Zod DTOs |
| Web | Next.js 16, React 19 (deploys to Cloudflare Workers via OpenNext) |
| Database | PostgreSQL / Neon, Prisma 7 (driver adapter) |
| Cache | Redis (generic injectable client) |
| Language | TypeScript (strict) |

## Structure

```
apps/
  api/                # NestJS API (port 3001)
  web/                # Next.js frontend (port 3000, Cloudflare Workers)
packages/
  database/           # Prisma schema + client, exported as @repo/database
  shared/             # Zod request DTOs + response classes, @repo/shared
.github/workflows/    # ci.yml, deploy.yml (VPS), promote.yml
Dockerfile.api        # API production image
docker-compose.yml    # local Postgres + Redis
docker-compose.vps.yml # production containers (api + redis + nginx)
```

## Conventions

- **Requests are Zod**, responses are **classes** (`packages/shared/dtos`). One file per resource, single source of truth.
- **No direct `process.env`** in the API — use `appEnv` from `src/config/env.ts` (validated at boot by `check-env`).
- Every DDL change goes through `prisma migrate dev`; migrations are committed.
- Configs are **standalone per workspace** (no shared config packages), matching the reference project's convention.

## Quick start

```bash
npm install
docker compose up -d                 # Postgres + Redis
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp packages/database/.env.example packages/database/.env
npm run db:migrate                   # apply migrations
npm run dev                          # api + web in watch mode
```

## Example feature

A minimal **auth + Note CRUD** slice runs end to end:
`shared` DTO → `api` controller/service → Prisma → `web` service (`*.api.ts`) → `useQuery` hook → UI.
Copy this vertical when adding a new resource.

## Scripts

```bash
npm run build          # build all packages in order
npm run type:check     # tsc --noEmit across the repo
npm run lint           # eslint across the repo
npm run test:backend   # api e2e suite (needs Postgres + Redis up)
npm run ci:local       # build + type-check + lint + format + unit — run before pushing
```

## Deploy

- **API** → GitHub Actions (`deploy.yml`) builds a Docker image, pushes to GHCR, runs `prisma migrate deploy`, and rolls it out on the VPS over SSH. `main` → staging, `production` branch → production. Use `promote.yml` to fast-forward `production` to `main`.
- **Web** → Cloudflare Workers via `npm run deploy` / `npm run deploy:staging` (managed from the Cloudflare dashboard, not CI).
- **Postgres** → managed (Neon/RDS); only `migrate deploy` runs in the pipeline.
