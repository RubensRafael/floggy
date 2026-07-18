# fullstack-repo

Self-hosted Feature Flags system: a unified **NestJS** server (API + dashboard) backed by **Redis**, plus a zero-dependency **TypeScript SDK** for consuming apps.

## Stack

| Layer | Tech |
|-------|------|
| Monorepo | Turborepo + npm workspaces |
| Server | NestJS 11, serves the API and the built dashboard on the same origin |
| Store | Redis (flags, groups, stats) |
| SDK | Pure TypeScript, in-memory cache + background polling |
| Language | TypeScript (strict) |

## Structure

```
apps/
  server/              # NestJS server: API + dashboard (port 3001)
packages/
  shared/              # Zod schemas + shared helpers, @repo/shared
.github/workflows/    # ci.yml, deploy.yml (VPS), promote.yml
Dockerfile.server      # Server production image
docker-compose.yml     # local Redis
docker-compose.vps.yml # production containers (server + redis + nginx)
```

## Conventions

- **No direct `process.env`** in the server — use `appEnv` from `src/config/env.ts` (validated at boot by `check-env`).
- Configs are **standalone per workspace** (no shared config packages), matching the reference project's convention.

## Quick start

```bash
npm install
docker compose up -d                 # Redis
cp apps/server/.env.example apps/server/.env
npm run dev                          # server in watch mode
```

## Scripts

```bash
npm run build          # build all packages in order
npm run type:check     # tsc --noEmit across the repo
npm run lint           # eslint across the repo
npm run test:backend   # server e2e suite (needs Redis up)
npm run ci:local       # build + type-check + lint + format + unit — run before pushing
```

## Deploy

- **Server** → GitHub Actions (`deploy.yml`) builds a Docker image, pushes to GHCR, and rolls it out on the VPS over SSH. `main` → staging, `production` branch → production. Use `promote.yml` to fast-forward `production` to `main`.
