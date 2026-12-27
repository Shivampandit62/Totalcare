# TOTALCARE — Progress

Last updated: 2026-12-05

## Overall: ~90%

## Backend — 100%

- [x] Prisma schema: 40 models / 14 enums / 41 tables
- [x] Dev DB: PGlite socket server (port 5433, persistent `.data/pglite`)
- [x] Migrations: baseline SQL + `db push` for dev
- [x] Seed: 5 roles, permissions, 8 categories, 8 services, 3 spaces, admin + provider users, 6 integrations, audit logs
- [x] Auth: register/login/refresh/logout/me, JWT access+refresh, sessions, bcryptjs
- [x] Guards: CombinedAuthGuard (global), RolesGuard, @Public, @CurrentUser
- [x] Engines:
  - [x] Users (admin-gated, no password leak)
  - [x] Services (public catalog, categories, slugify, provider auto-profile)
  - [x] Bookings (create + overlap + past-check + status transitions)
  - [x] Quotes (create/sent, respond accept→payment PENDING)
  - [x] Payments (create, capture simulated=true, partial refunds)
  - [x] Spaces (public list/detail/availability, booking with capacity+overlap+price)
  - [x] Events (CRUD + tasks + vendors + budget spent)
  - [x] Orders (create + invoice, status transitions, invoice GET)
  - [x] Tickets (numbered TC-*, messages, status events, notifications)
  - [x] Notifications (list, unread count, read/read-all)
  - [x] Messaging (conversations, messages, read receipts, notify)
  - [x] Integrations (masked list, admin PATCH, honest test fallback)
  - [x] Admin (stats, audit logs, settings, jobs)
- [x] Tests: **38/38 passing** (enums, schemas, auth crypto, live API integration)

## Frontend — ~85%

- [x] Design system: Tailwind 4 `@theme` (ink/surface/ivory/gold/edge/muted), Manrope + serif
- [x] Auth context (localStorage JWT), authenticated API client
- [x] Navbar with login/logout state
- [x] Pages: home, about, services (+detail + booking form), spaces (+detail), events, support (+ticket form), login, register, dashboard (bookings/orders/tickets/notifications), admin (stats/integrations/audit)
- [x] `next build` passes (12/12 routes)
- [ ] Deeper space booking UI (availability picker → book)
- [ ] Event planner interactive UI (tasks/vendors forms)
- [ ] Messaging inbox UI
- [ ] Admin settings editor UI
- [ ] Polish: loading skeletons, error boundaries, mobile nav

## Docs — 100%

- [x] README.md
- [x] .env.example
- [x] PROGRESS.md (this file)

## Known gaps / honest notes

- Payment capture is simulated (`simulated: true`) — no real PSP.
- Integration live tests return honest "not configured" without credentials.
- Background jobs (BullMQ) not wired — JobRun table + admin listing exist only.
- PGlite socket: `max: 1` Prisma pool required; stale server instances can cause prepared-statement conflicts — restart DB server if hit.
