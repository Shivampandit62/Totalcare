# TOTALCARE — EVERY NEED. ONE PLACE.

Universal Service & Arrangement Ecosystem. Book trusted home services, discover bookable spaces, plan events, manage orders and get support — one unified account.

## Stack

| Layer | Tech |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| Backend | NestJS 12, Prisma 7, PostgreSQL |
| Auth | JWT (access 15m + refresh 7d), bcryptjs, role guards |
| Dev DB | PGlite (embedded PostgreSQL) on port `5433` |
| Monorepo | npm workspaces: `apps/web`, `apps/api`, `packages/shared` |

## Quick start (local)

Prerequisites: Node.js 20+.

```bash
npm install
npx prisma generate --schema apps/api/prisma/schema.prisma

# 1. Start embedded PostgreSQL (port 5433, data in .data/pglite)
node scripts/db-server.mjs

# 2. Push schema + seed
cd apps/api
npx prisma db push
npm run db:seed
cd ../..

# 3. Start API (port 4400)
node scripts/api-runner.mjs

# 4. Start web (port 3100)
cd apps/web
npm run dev
```

Or use the helper scripts:

- `scripts/db-start.cmd` — start DB server
- `scripts/api-start.cmd` — start API with logs in `apps/api/api.log`

Open **http://localhost:3100**.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Org admin | `admin@totalcare.io` | `Admin123!` |
| Provider | `provider@totalcare.io` | `Provider123!` |
| Customer | register any account | — |

## Environment variables

Copy `.env.example` → `.env` (root) and `apps/api/.env`.

| Variable | Default | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://postgres:postgres@127.0.0.1:5433/postgres` | Dev PGlite socket URL |
| `JWT_SECRET` | dev fallback | Set a strong secret in production |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4400/api` | Web → API base |

For production, point `DATABASE_URL` at a real PostgreSQL instance (e.g. managed RDS/Neon). No code changes required.

## Product engines

1. **Services** — public catalog, categories, provider profiles, booking requests
2. **Spaces** — venue/space discovery, hourly availability, capacity-aware booking
3. **Events** — event planning with tasks, vendors, budget tracking
4. **Orders & Payments** — order lifecycle, invoices, simulated payment capture/refunds (honestly flagged `simulated: true`)
5. **Support** — tickets with numbered references, threaded messages, status events

Plus: quotes (provider ↔ customer), notifications, messaging, admin (stats, audit logs, integrations, settings).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run typecheck` | Typecheck all workspaces |
| `npm run build` | Build shared + api + web |
| `npm test` (in `apps/api`) | Unit + integration tests (38) |
| `npm run db:seed` (in `apps/api`) | Seed roles, users, catalog, integrations |

## Project layout

```
apps/
  api/    NestJS + Prisma (port 4400)
  web/    Next.js app router (port 3100)
packages/
  shared/ enums + zod schemas
scripts/  db/api launchers (PGlite, logging)
```

## Honest limitations

- Payment capture is **simulated** — no real PSP keys; webhook flows are stubbed with clear flags.
- Email/SMS integrations (Twilio/SendGrid/Resend) are **not live** without credentials; admin UI tests report this honestly.
- Redis/BullMQ deps are installed but background workers are not yet wired (job runs table exists).
