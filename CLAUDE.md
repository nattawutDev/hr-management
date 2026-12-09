# CLAUDE.md — `poc/` (MOF-HR POC)

Web (Next.js) + one API (NestJS, modules by domain) + one PostgreSQL. Built 3 Dec 2026 for a demo to executives on 4 Dec 2026.

Read first: `docs/design-reference.md` (what the screens are built from) · `docs/structure.md` (where things go, who may import whom) · `../CONTEXT.md` (the words to use) · `../.scratch/mof-hr-poc/map.md` (open decisions) · `docs/review-2026-12-08.md` (what the 8 Dec review asked for, and its order).

## Rules from the lead

1. **No git, no deploy** unless the lead says so in that message. Work ends at a passing build and a local run, then report.
2. **Screens follow the references**: the team's Figma first, the Canva deck second, the MFA org chart, ported into `apps/web/src/features/org/` (3 Dec 2026), for the chart. Compare before showing. Do not bring a look of your own.
3. **Database**: the Railway PostgreSQL in `poc/.env`. In this project the assistant applies migrations itself with `pnpm db:apply` (lead, 3 Dec 2026). The global DB guardrail hook still blocks the bare migrate command; do not edit the hook. Never print the connection string.
4. **Flow text is never retyped.** Boxes, lanes, routes and open issues come from the SA's files through `pnpm flow:build`. When the SA sends a new draft, rebuild; do not edit `sa-flow.json` by hand.
5. **Mock is labelled.** Anything that is not the real thing (role switcher, invented people and lists, simulated systems, concept pages) carries a "จำลอง" tag on screen, `mock: true` or a `[mock]` comment in the API.
6. `../../Project-MFA/poc/` is a read-only reference.

## Code rules

- Comments in English. Thai lives in UI text and seed data.
- The recruitment menu has a hub and one screen set per channel (`docs/design-reference.md` §8). Channel (ก) is the SA's flow (`recruitment/flow/`); channels (ข) and (ค) live in `recruitment/channels/` on the table `recruit_opening`, with steps taken from the SANHA guide, not from the SA.
- A module owns its tables and its repository. Other modules import only its `index.ts`. Allowed: `org → profile` · `recruitment → org, profile` · `insight → org, profile, recruitment` · `demo → all`.
- Only repositories touch Prisma. Rules live in services and in `recruitment/flow/machine.ts` (pure, tested).
- Every colour, size and radius comes from `apps/web/src/styles/tokens.css`. No literal colours in components.
- The browser never calls the API. Pages read it on the server (`shared/lib/api.ts`); changes go through server actions.
- The API checks the caller's role on every action. Errors are RFC 9457 problem+json with a stable `code`.
- The database is about 200 ms away per query. Read in parallel, write only what changed, keep transactions short.

## Commands (from `poc/`)

```bash
pnpm install
pnpm flow:build        # SA files → apps/api/src/modules/recruitment/flow/sa-flow.json
pnpm db:apply          # apply pending migrations to the database in .env
pnpm build             # contracts → api → web
pnpm serve             # API :3201 + web :3200  →  http://localhost:3200
pnpm test              # flow state machine tests
pnpm e2e               # walks real cases through the running API and checks every route against the SA flow, then the exam and special-selection channels (resets demo data)
```

Docker: one image per app, both built from `poc/` (`docker build -f apps/api/Dockerfile -t mofhr-api .` · `docker build -f apps/web/Dockerfile -t mofhr-web .`). The API image needs `DATABASE_URL` and answers `GET /api/v1/health`; the web image needs `API_URL`. Neither image applies migrations. Built and run together on this machine on 3 Dec 2026; not deployed anywhere (rule 1).

New migration: change `apps/api/prisma/schema.prisma`, write the SQL into a new folder under `apps/api/prisma/migrations/` (generate it with `pnpm --filter @mofhr/api run db:sql` against the previous state), then `pnpm db:apply`.

## Not done yet

Lint rules that enforce the module boundaries · OpenAPI · audit table beyond the case log · unit tests for most of the API's services and any test for the web (covered: the flow's state machine and the position-matching rules by `pnpm test`, the flow through the running API by `pnpm e2e`) · forms specific to each step of channel (ก) (every step is one card with a confirm or a choice) · channels (ข), (ค), (ง) in the SA's flow (their steps here are SANHA's) and tasks for other roles on them · real sign-in.
