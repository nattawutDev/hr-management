# CLAUDE.md — `poc/` (MOF-HR POC)

Web (Next.js) + one API (NestJS, modules by domain) + one PostgreSQL. Built 3 Dec 2026 for a demo to executives on 4 Dec 2026.

Read first: `docs/design-reference.md` (what the screens are built from) · `docs/structure.md` (where things go, who may import whom) · `../CONTEXT.md` (the words to use) · `../.scratch/mof-hr-poc/map.md` (open decisions) · `docs/review-2026-12-08.md` (what the 8 Dec review asked for, and its order) · `docs/review-2026-12-09-sa.md` (the SA team's written feedback and what was done about each item on 10 Dec; open questions to the SA).

## Rules from the lead

1. **No git, no deploy** unless the lead says so in that message. Work ends at a passing build and a local run, then report.
2. **Screens follow the references**: the team's Figma first, the Canva deck second, the MFA org chart, ported into `apps/web/src/features/org/` (3 Dec 2026), for the chart. Compare before showing. Do not bring a look of your own. The structure itself (units, posts, counts of the four kinds of staff) is the office's own chart, "แผนภูมิโครงสร้างและอัตรากำลัง สำนักงานปลัดกระทรวงการคลัง" of 14 Nov 2565 (`org/org.seed.ts`); holders, vacancies and position numbers stay demo data.
3. **Database**: the Railway PostgreSQL in `poc/.env`. In this project the assistant applies migrations itself with `pnpm db:apply` (lead, 3 Dec 2026). The global DB guardrail hook still blocks the bare migrate command; do not edit the hook. Never print the connection string.
4. **Flow text is never retyped.** Boxes, lanes, routes and open issues come from the SA's files through `pnpm flow:build` (M3A, M3B) and `python3 -I scripts/build-side-flows.py` (M1A, M2B, read from the SA's drawings). When the SA sends a new draft, rebuild; do not edit the JSON by hand. What a box asks of a person (the task's title, what to do, what to record) is this system's own wording, kept beside the box and never in place of it: `recruitment/flow/task-guide.ts`, `profile/record/record.ts`, `org/change/change.ts`.
5. **A screen says what to do, not which box it is, and never says "SA"** (the SA team, 9 Dec 2569). The headline of a step is its task; the box's number and text sit under "รายละเอียดขั้นตอน". A task in a list names the screen it is done on. No label, chip or tooltip on a page names the SA or SANHA.
6. **Mock is labelled.** Anything that is not the real thing (role switcher, invented people and lists, simulated systems, concept pages) carries a "จำลอง" tag on screen, `mock: true` or a `[mock]` comment in the API.
7. `../../Project-MFA/poc/` is a read-only reference.

## Code rules

- Comments in English. Thai lives in UI text and seed data.
- The recruitment menu has a hub and one screen set per channel (`docs/design-reference.md` §8). Channel (ก) is the SA's flow (`recruitment/flow/`); channels (ข) and (ค) live in `recruitment/channels/` on the table `recruit_opening`, with steps taken from the SANHA guide, not from the SA.
- An official paper is drawn by `shared/ui/paper.tsx` as an A4 sheet to scale (every length in centimetres of the page), laid out by the Regulation on Correspondence: the Garuda 3 cm on an external letter, an order and an announcement, 1.5 cm on a memorandum; Thai numerals; the month in full only inside a date ("ก.พ." alone is the OCSC). The lead asked for papers that look real (10 Dec 2026); every sheet still carries the "ตัวอย่าง" watermark, and names and telephone numbers on it are invented (`task-view.ts` `dress`). The Garuda is the MFA project's file (Wikimedia Commons, "Thai government Garuda emblem (Version 5)").
- A finished e-record has a verification code (`profile_person.record.verify`), a QR code that carries the address of `/verify/<code>`, and the certified form at `/records/<id>/document`, laid out after the form at the end of the handbook of ว 8/2567. The QR encoder is our own (`packages/contracts/src/qr.ts`, versions 1–6); the verification page stands outside the app's pages and shows no national id. Boxes 02 and 09 of M1A ask for values (`RECORD_TASKS[..].fields`); a national id signs in one account only.
- A recruitment case starts at `/recruitment/cases/new`: a vacant post from a list, then the unit's notice with its attached files (box A01, kept on the first line of the history). The chart's "เริ่มสรรหา" leads there. A file is chosen from the machine but only its name is kept.
- Two habits of the task screens, kept since the UX check of the e-record flow (11 Dec 2026): a long form is sent from its own foot, in one press that saves and sends (`personal-form.tsx`); an act that cannot be taken back, a signature above all, is asked for through `ConfirmButton`, whose dialog says what is being certified. A history line is headed in this system's words and in the third person (`record.ts` `logLine`); the flow's box text rides in its tooltip.
- The bar across the top holds the menus of the modules and nothing else (`nav-items.ts` `barFor`; the lead, 11 Dec 2026: the menu was too long, the three module menus are right). Home is the seal, "งานของฉัน" is the bell, the executives' overview is an icon beside them; a role with fewer than two entries of its own keeps "งานของฉัน" in the bar. The phone's drawer and the search still list every page (`navFor`).
- Every mock person has a picture (the lead, 11 Dec 2026): a person saved without one is given a pool portrait by `portraitOf` (`profile.seed.ts`), a pure function of id, title and year of birth, applied when the seed is written and again when a person is read, so data made before it needs no reset. There are 25 portraits for some 220 people: faces repeat, never for neighbours in the chart's order.
- Every box that can wait for someone has a task written for it; a test fails when the flow gains a box without one (`flow/task-view.spec.ts`). The same holds for M1A (`profile/record/`) and M2B (`org/change/`), each a small pure state machine with its own spec.
- A vacant post is in one of three states, worked out in one place (`OrgService` `toDto`): ready, recruiting (`case_no`), blocked (`block_note` or `change_no`). Anything that starts work on a post checks `postBlock()` from contracts.
- A constant a server page needs must not live in a `"use client"` file: the page gets a reference, not the value (`features/org/vacancy.ts`, `features/recruitment/channels.ts`).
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
python3 -I scripts/build-side-flows.py   # SA drawings of M1A and M2B → profile/record/m1a-flow.json · org/change/m2b-flow.json
pnpm db:apply          # apply pending migrations to the database in .env
pnpm build             # contracts → api → web
pnpm serve             # API :3201 + web :3200  →  http://localhost:3200
pnpm test              # flow state machine tests
pnpm e2e               # walks real cases through the running API and checks every route against the SA flow, then the exam and special-selection channels, the e-record (M1A, to its QR code), a change of a post (M2B), the chart, and the reviewers' asks of 10 Dec (resets demo data)
```

Docker: one image per app, both built from `poc/` (`docker build -f apps/api/Dockerfile -t mofhr-api .` · `docker build -f apps/web/Dockerfile -t mofhr-web .`). The API image needs `DATABASE_URL` and answers `GET /api/v1/health`; the web image needs `API_URL`. Neither image applies migrations. Built and run together on this machine on 3 Dec 2026 and again on 10 Dec 2026. The lead deployed both to Railway on 10 Dec 2026 (project with services `web`, `api`, `Postgres`; the web is public at https://web-mof-hr-management-demo.up.railway.app, the API has no public address). Deploying stays the lead's to do (rule 1); `railway status --json` reads the state of a deployment, and `railway variables` is never run, since it prints secrets.

New migration: change `apps/api/prisma/schema.prisma`, write the SQL into a new folder under `apps/api/prisma/migrations/` (generate it with `pnpm --filter @mofhr/api run db:sql` against the previous state), then `pnpm db:apply`.

## Not done yet

Lint rules that enforce the module boundaries · OpenAPI · audit table beyond the case log · unit tests for most of the API's services and any test for the web (covered: the three state machines, the task guide, the chart seed against the office's chart and the position-matching rules by `pnpm test`; the flows through the running API by `pnpm e2e`) · channels (ข), (ค), (ง) in the SA's flow (their steps here are SANHA's) and tasks for other roles on them · real sign-in, Digital ID, the civil registry, e-mail or SMS to the owner of a record, and file storage (all simulated: a chosen file leaves only its name) · the QR code is checked by this prototype's own page, not by the OCSC's SEIS · a person whose record begins at `/users/new` holds no post · people of the three kinds of staff other than civil servants (the chart gives counts only) · adding a post and removing one from the establishment in M2B · M1B (changing an existing record) · the chart as it stood on an earlier day shows today's holders.
