# Floggy

Self-hosted Feature Flags system: a unified **NestJS** server (API + dashboard) backed by **Redis**, plus a zero-dependency **TypeScript SDK** (`floggy-flags`) for consuming apps.

Docs: [floggy.uk/docs](https://floggy.uk/docs) · Live demo: [demo.floggy.uk](https://demo.floggy.uk)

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
    public/            # dashboard build output, served at "/" (gitignored, generated)
  dashboard/           # React + Vite SPA, builds into apps/server/public
packages/
  shared/              # Zod schemas + shared helpers, @repo/shared
.github/workflows/    # ci.yml, deploy.yml (VPS)
Dockerfile.server      # Server production image
docker-compose.yml     # runs the app: pulls the published server image + Redis
docker-compose.dev.yml # local Redis only, for `npm run dev` / CI
```

## Conventions

- **No direct `process.env`** in the server — use `appEnv` from `src/config/env.ts` (validated at boot by `check-env`).
- Configs are **standalone per workspace** (no shared config packages), matching the reference project's convention.
- `apps/dashboard` is a normal npm workspace (matched by the `apps/*` glob, same as `apps/server`) — it just happens to build its output into `apps/server/public` via a relative `outDir` in `vite.config.ts`, since that's what the server's `ServeStaticModule` reads. It was originally nested at `apps/server/dashboard`, which triggered an npm bug where nested workspaces get recorded in the lockfile but never actually installed to `node_modules`; moving it to a sibling of `apps/server` fixed that for free.

## Quick start

```bash
npm install
docker compose -f docker-compose.dev.yml up -d   # Redis
cp apps/server/.env.example apps/server/.env
npm run build --workspace=dashboard              # produces apps/server/public/
npm run dev                                      # server + dashboard in watch mode
```

The server serves whatever is in `apps/server/public/` at `/` — if that folder doesn't exist yet (fresh clone, dashboard not built), `/` just 404s; `/health` and other API routes are unaffected.

## Scripts

```bash
npm run build          # build all packages in order
npm run type:check     # tsc --noEmit across the repo
npm run lint           # eslint across the repo
npm run test:backend   # server e2e suite (needs Redis up)
npm run ci:local       # build + type-check + lint + format + unit — run before pushing
```

## Deploy

- **Server** → GitHub Actions (`deploy.yml`) builds a Docker image on every push to `main`, pushes it to GHCR (`ghcr.io/<repo>/server:latest`), and rolls it out on the VPS over SSH by pulling that image via `docker-compose.yml`.
- Self-hosting: `docker-compose.yml` only references a published image (no local build) and takes config via `.env` (see `.env.example`) — so the exact same file runs the app locally (`docker compose up -d`, once `.env` is filled in and the image has been published at least once) or on any VPS with Docker installed. TLS/reverse-proxy is not part of this repo — put one in front if you expose it publicly.
