# Structure — `poc/`

```
poc/
├── apps/
│   ├── web/                       Next.js App Router. Pages read the API on the server.
│   │   ├── src/app/(app)/         routing only: one folder per screen
│   │   ├── src/features/<area>/   shell · org · recruitment · profile · insight (components + server actions)
│   │   ├── src/shared/ui/         design-system components (Button, Pill, Card, Banner, PageHeader …)
│   │   ├── src/shared/lib/        api.ts (server-only fetch as the current role) · format · cn
│   │   └── src/styles/tokens.css  every colour, size and radius, in two tiers
│   └── api/                       NestJS, one app, one database
│       ├── prisma/                schema.prisma · migrations/
│       └── src/
│           ├── main.ts · app.module.ts          bootstrap and wiring only
│           ├── shared/            prisma (the one client) · http (problem filter, role, errors) · dates
│           └── modules/
│               ├── org/           units, positions, the chart            tables org_*
│               ├── profile/       people, career ledger                  tables profile_*
│               ├── recruitment/   cases along the SA flow (flow/) · exams and special selection (channels/)   tables recruit_*, number_series
│               │   ├── flow/      sa-flow.json (generated) · flow.ts · machine.ts (+ spec)
│               │   └── channels/  opening.repository.ts · exam.ts (+ spec) · exam.service.ts · special.service.ts · *.mock.ts
│               ├── insight/       concept pages: dashboard, matching     no tables
│               └── demo/          seed and reset                         no tables
├── packages/contracts/            roles, request schemas (zod), response types; no framework imports
├── scripts/                       build-flow.py · db-apply.mjs · serve.mjs
├── infra/compose/                 optional local PostgreSQL (not used while .env points at Railway)
└── docs/                          design-reference.md · structure.md
```

## Boundaries

| From | May import |
| --- | --- |
| `org` | `profile` |
| `recruitment` | `org`, `profile` |
| `insight` | `org`, `profile`, `recruitment` |
| `demo` | every module |
| any module | another module's `index.ts` only, never a file inside it |
| web `app/` | `features/*`, `shared/*` |
| web `features/x` | `shared/*`, and another feature's exported actions |
| web `shared/` | nothing from `features/` |

Inside a module: `controller → service → repository`. Only a repository queries Prisma, and only its own tables.
Ids of another module's rows are stored as plain values with no foreign key, so a module can later leave for its own service and database without untangling joins.

These boundaries are kept by review today. A lint rule that enforces them is not written yet.

## Why one API and not services

The lead chose the web + one API + one database shape on 2 Dec 2026, laid out so it can grow toward services. What that costs now: nothing extra. What it saves later: each module already has its own tables, its own repository and one public surface.
