# manshya

Monorepo with a Next.js web app and a Bun + Elysia voting API. This README is written for GitHub users who want to run the project locally.

## Requirements

- Bun (package manager + runtime)
- Postgres (local DB for both apps)
- Redis (optional, used for caching + rate limits; can be disabled)

## Quickstart (local)

1) Clone and install deps

```bash
git clone <your-repo-url>
cd manshya
bun install
```

2) Configure environment

- API env: `apps/api-voting/.env`
- Web env: `apps/web/.env`

These files already exist in the repo. Update them to match your local setup. Common values:

- `DB_URL` (Postgres connection for the API; add it if missing)
- `DATABASE_URL` (Postgres connection for the web app)
- `REDIS_URL` (Redis connection, or keep `REDIS_DISABLED=true`)
- `PORT` (API port)
- `CORS_CLIENT_ORIGIN` (web app origin)
- `NEXT_PUBLIC_VOTING_API_URL` (points the web app to the API)

3) Create the database + run migrations

```bash
bun run --cwd apps/api-voting migrate
```

4) Start development servers (API + Web)

```bash
bun run dev
```

By default the web app runs on `http://localhost:3000` and the API on the port set in `apps/api-voting/.env`.

## Useful scripts

From the repo root:

- `bun run dev` — run web + API in parallel
- `bun run build` — build all apps
- `bun run start` — start all apps
- `bun run typecheck` — typecheck all apps

From app folders:

- `apps/api-voting`: `bun run dev`, `bun run start`, `bun run migrate`
- `apps/web`: `bun run dev`, `bun run build`, `bun run start`, `bun run lint`

## How to use the project well

- Read `PROJECT_OVERVIEW.md` for architecture, data model, and key flows.
- Start with the web app for UI and auth logic in `apps/web`.
- Use the API (`apps/api-voting`) for voting logic, rate limits, and Redis caching.
- Shared types and schemas live in `packages/shared` and are used by both apps.

## Troubleshooting

- **CORS errors**: add your web app URL to `CORS_CLIENT_ORIGIN`.
- **Redis not running**: set `REDIS_DISABLED=true` in `apps/api-voting/.env`.
- **DB connection errors**: verify `DATABASE_URL` points to a running Postgres instance.
