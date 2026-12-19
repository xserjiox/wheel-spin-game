# GatherWheel

A multiplayer random-choice wheel. The host creates a room and spins the wheel,
while guests join through an invite link and anonymously suggest new slots.

## MVP features

- Rooms with a random eight-character code and an invite link; new codes use
  uppercase letters and digits without look-alikes, and a code typed in another
  case still opens its room
- Optional password stored only as an Argon2id hash
- Anonymous sessions without registration
- Only the host can edit and spin the wheel
- Guests can submit fully anonymous slot suggestions
- Sequential names for duplicate guests: `Alex`, `Alex 2`, `Alex 3`
- The same server-authoritative spin for every connected participant
- Room and active-spin recovery after a page refresh
- Up to 20 local slot templates without an account or backend storage
- Localized ready-made scenarios for friends, teams, and classrooms
- Repeat and no-repeat rounds with host-controlled restore/reset actions
- The 10 most recent spin results
- Room expiration after 14 days of inactivity
- Automatic pruning to the 10 most recent completed spins
- Redis-backed request and WebSocket rate limits with expiring keys
- A responsive, mobile-first interface based on the original prototype

## Limits

- Up to 100 participants per room
- Up to 100 slots
- Up to 10 pending suggestions per guest
- Spin duration from 3 to 120 seconds, 5 by default
- Host permissions are bound to a secure cookie in the browser that created the
  room

## Tech stack

- React, React Router, TypeScript, and Vite
- NestJS, Fastify, and Socket.IO
- PostgreSQL and Prisma
- Redis adapter for Socket.IO
- Vitest
- Docker and Railway

The frontend and backend are built into a single public container. NestJS serves
the React SPA, REST API, and WebSocket connection from the same domain.
PostgreSQL and Redis remain accessible only through Railway's private network.

## Architecture

The frontend follows Feature-Sliced Design:

- `app` — application initialization, routing, and global styles
- `pages` — route components for localized home pages, `/r/:code`, `/privacy`,
  `/cookies`, and the fallback page
- `features` — user actions that are not tied to a single page
- `entities` — room model, API, realtime state, and UI
- `shared` — HTTP client, i18n, router helpers, and reusable UI

The backend is organized as a modular NestJS monolith. The `rooms` business
module is divided into `presentation`, `application`, `domain`, and
`infrastructure`. Database, security, realtime, and configuration code lives in
`shared`.

## Local development

Requirements: Node.js 22+, npm, PostgreSQL, and Redis. If Docker is available,
start the infrastructure with:

```bash
docker compose up -d
```

Create `.env` from `.env.example`, then run:

```bash
npm install
npm run db:generate
npm run db:migrate
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3000`
- Healthcheck: `http://localhost:3000/health`

Vite proxies `/api` and `/socket.io` to the backend.

## Production build

```bash
npm run build
npm start
```

After the build, the backend serves the frontend from `apps/web/dist`.

## Quality checks

```bash
npm run format        # Apply Prettier formatting
npm run format:check  # Check formatting
npm run lint          # Run ESLint
npm run typecheck     # Check TypeScript
npm run validate      # Run all checks and tests
npm run verify        # Run validation and the production build
```

GitHub Actions runs `validate` and `build` for every pull request and push to
`main`. The Dockerfile also runs `validate`, so Railway will not build a version
with ESLint, Prettier, TypeScript, or test failures.

## Railway deployment

1. Create a Railway project and connect this GitHub repository as the
   application service.
2. Add PostgreSQL and Redis to the same project and environment.
3. Add the following private variables to the application service:
   - `DATABASE_URL` referencing the PostgreSQL service
   - `REDIS_URL` referencing the Redis service
   - `REDIS_REQUIRED=true`
   - `REDIS_PREFIX=gatherwheel:production`
   - `APP_ENV=production`
   - `COOKIE_SECURE=true`
   - `PUBLIC_URL` with the canonical public origin, for example
     `https://gatherwheel.com`
   - `VITE_LEGAL_CONTROLLER_NAME` with the public name of the service operator
   - `VITE_PRIVACY_EMAIL` with the public privacy contact
   - `VITE_GA_MEASUREMENT_ID=G-3G5H8H6FD6` for the production Google Analytics
     4 web data stream
4. Create a public domain only for the application service.

Before enabling analytics in production, complete this Google Analytics Admin
checklist so the property matches the code and legal notices:

1. In **Data streams → Web stream**, confirm the production URL and turn
   **Enhanced measurement off**. GatherWheel sends its own privacy-normalized
   page views; automatic history page views can duplicate them and expose a room
   URL.
2. In **Data settings → Data retention**, select **2 months** and turn
   **Reset user data on new activity** off.
3. Keep Google Signals, ads personalization, granular ads data collection,
   User-ID, Google Ads links, and all optional account data-sharing settings off.
4. In **Account details**, verify the Google Ads Data Processing Terms and add
   the legal entity, primary contact, DPO, and EEA representative details where
   applicable.
5. Configure internal-traffic and unwanted-referral filters if needed, then use
   Realtime/DebugView to confirm there is one normalized `page_view` per route
   and the product events `room_create`, `room_join_start`, `room_join`,
   `room_join_failed`, `spin_start`, `share_room`, `share_room_failed`,
   `preset_select`, `template_select`, `template_save`, `elimination_enable`,
   `round_reset`, `feature_interest`, `customize_step`, `room_save`, `survey_view`,
   `support_view`, and `support_click`. Verify
   the fixed-category parameters `has_password` and `origin` (`new`,
   `returning`, `returning_host`, `former_guest`, `guest_cta`, `unknown`) on
   `room_create`, `entry_type`, `has_password`, and `reason` on join events,
   `role` and `method` (`copy_link`, `system_share`, `whatsapp`) on share
   events, `feature` (`saved_group`, `permanent_room`, `split_teams`,
   `projector_mode`, `wheel_themes`, `pro`, `slot_reels`,
   `one_second_spin`, `nothing_missing`) and
   `placement` (`settings`,
   `history`, `after_spin`, `survey`) on `feature_interest`, `action`
   (`apply`, `skip`, `close`) and `quick_set` (`names`, `food`, `yes_no`,
   `tasks`, `none`) on `customize_step`, `role` on `room_save`, `survey_version` on
   `survey_view`, and `role` and `placement` (`after_spin`, `settings`) on
   `support_view` and `support_click`; none may
   contain room identifiers or user-provided content. Every event reports `/r/:room` instead
   of the room URL; only `utm_*` campaign tags are kept from query strings.
6. Mark `room_join` and `share_room` as key events. Use the recommended
   **Once per event** counting method, and register `entry_type`, `has_password`,
   `reason`, `role`, `method`, `origin`, `feature`, `placement`, `action`, and
   `quick_set`, and `survey_version` as event-scoped custom dimensions when these breakdowns are
   needed in reports. `experiment` belonged to the finished starting-wheel test
   and is no longer sent.

GatherWheel uses Basic Consent Mode: the Google tag is not loaded until a
visitor allows analytics, advertising consent remains denied, and analytics
cookies are capped at 180 days without renewal on return visits.

`railway.json` configures the Dockerfile build, Prisma migration before startup,
the healthcheck, and one replica in EU West. The Redis adapter already supports
multiple replicas, while spin initiation is protected by an atomic room-status
update in PostgreSQL.

For PostgreSQL, append an explicit Prisma pool limit to `DATABASE_URL` after
checking the database's `max_connections`. With one application replica, a
conservative starting point is
`connection_limit=5&pool_timeout=10&connect_timeout=5`. Use `&` instead of `?`
when the URL already contains query parameters.

The API performs a guarded cleanup of expired rooms at startup and once per
hour. Run `npm run db:cleanup-expired` manually when an immediate cleanup is
needed. A separate Railway Cron service requires its own config-as-code file so
that the web service's start command and healthcheck are not inherited.

Right before an expired room is deleted, the cleanup adds it to the anonymous
`DailyRoomStat` totals: creation day, password presence, starting-wheel test
group, room source, guest and participant counts, whether the wheel was spun,
whether it was spun on two or more different UTC days (`multiDayRooms`),
whether its spin time was below 5 seconds (`shortSpinRooms`), and
whether the starting options were never changed (`untouchedRooms`). Run `npm run build`
and then `npm run stats:weekly` (optionally `-- --weeks=12` or `-- --json`) with
the production `DATABASE_URL` to combine those totals with rooms that still
exist into a weekly report.

Room source: when a room is created, the server looks up the room-session
cookies the browser already sends and stores one category in `Room.source`:
`guest_cta` (the host came from the "Create your own wheel" button a guest
sees), `returning_host`, `former_guest`, `returning` (only passes to rooms that
are gone), or `new`. Only the category is stored, never the earlier rooms.
`Room.locale` keeps the host's site language for link previews, and
`Room.spinDays` counts distinct UTC days with a finished spin. `stats:weekly`
prints a table per source and week; for `guest_cta` it also relates the rooms
to the guests of that week.

Every new room stores an md5 fingerprint of its starting labels, so
`untouchedRooms` compares it with the room's current labels without copying
wheel content into the statistics.

Starting-wheel A/B test (ended on December 19, 2026): rooms created before that
without a template were assigned to group `A` (the usual sample options) or
`B` (neutral "Option 1" placeholders), stored in `Room.experiment`. While such
rooms are within the report window, `stats:weekly` still prints their table
per group. With `--json`, the output is
`{ "weeks": [...], "sources": [...], "startingWheelTest": [...] }`.

Before the first deployment of the retention changes, create a PostgreSQL
backup. After deploying the code that prevents new growth, inspect and remove
old processed proposals and spin snapshots in bounded batches:

```bash
npm run build
npm run db:cleanup-storage -- --dry-run
npm run db:cleanup-storage -- --batch-size=500
```

The cleanup command is idempotent and uses PostgreSQL advisory locks. After a
large cleanup, run `VACUUM (ANALYZE) "Spin";` and
`VACUUM (ANALYZE) "Proposal";`. Do not run `VACUUM FULL` without a maintenance
window because it takes an exclusive table lock.

Production Redis keys use the configured prefix and all rate-limit keys have a
TTL. `/health` is a liveness endpoint; `/ready` verifies PostgreSQL and required
Redis connectivity.

The production build pre-renders the indexable home pages at `/`, `/ru/`,
`/uk/`, `/de/`, `/zh/`, `/zh-hant/`, `/es/`, `/pt/`, `/ja/`, `/vi/`, and `/ms/`. Temporary room,
API, Socket.IO, and health URLs are served with `X-Robots-Tag: noindex, nofollow`.
The application also exposes `/robots.txt`, a localized `/sitemap.xml`, and
`/llms.txt`, a plain-language product summary for AI assistants.

Localized home URLs take priority over language preferences. On `/` and app
routes, the saved language is used first, then the first supported language in
the browser's preference list, with English as the fallback. Regional variants
such as `vi-VN` and `ms-MY` are supported, including Simplified and Traditional
Chinese. Automatic language selection on `/` replaces the URL with the matching
localized home path without adding a browser history entry.

## Project structure

```text
apps/
├── api/
│   ├── prisma/                         PostgreSQL schema and migrations
│   ├── src/
│   │   ├── app/                        root NestJS module
│   │   ├── modules/rooms/              vertical room business module
│   │   ├── modules/system/             SPA, health, and readiness endpoints
│   │   └── shared/                     database, security, realtime, config
│   └── test/                           room and wheel rule tests
└── web/
    └── src/
        ├── app/                        app bootstrap, router, and styles
        ├── pages/                      route pages
        ├── features/                   user-facing features
        ├── entities/                   room model and UI
        └── shared/                     shared API, i18n, helpers, and UI

Dockerfile
docker-compose.yml
railway.json
```
