# Design reference — what the POC screens are built from

Read on 2026-12-03. The lead's rule: screens follow these references, not a self-chosen look.

## 1. Team Figma (primary) — file `ot7blhADJw5X00gciy0N4a`, page "Screens"

Sections: Design Directions (289:1161) · Journey 01 ผังองค์กรและอัตรากำลัง W1–W5 (437:2186) ·
Journey 02 Profile W6–W10 (438:2547) · Journey 03 สรรหาและบรรจุ W11–W16 (439:2940).
The Journey 03 screens were drawn before SA draft2, so their steps (ประกาศรับสมัคร, AI matching) are
not the SA flow. Take their layout and components; take the steps from the SA flow.

Shell
- White top bar: ministry seal + "MOF-HR / สำนักงานปลัดกระทรวงการคลัง", horizontal nav
  (หน้าหลัก · งานของฉัน · ทะเบียนประวัติ · โครงสร้างและอัตรากำลัง · สรรหาและบรรจุ · ผลการปฏิบัติงาน · รายงาน),
  active item = navy bold text with a 2px navy underline. Right: gear, bell with red dot, avatar + name + role.
- Page: light grey ground (#F6F6F6), breadcrumb (small grey), title (bold), actions right:
  outline button with icon, primary navy button with icon.

Components
- Stat card: white, 1px border, radius ~10; small grey label, large bold number, caption + status pill.
- Status pill: tinted ground + dot + bold label. green = ok, amber = needs action, red = risk, lavender = info, grey = neutral.
- Card: title (bold) + grey subtitle; underlined tabs inside the card.
- Org node: white card, unit name bold, head's name grey, "ครอง 45/48" + pill "ว่าง 3"; root node lavender;
  selected node 2px navy border; grey elbow connectors on a grey rounded canvas.
- Table: grey header row, hairline rows, selected row lavender.
- Banner: lavender ground with a navy left bar and round "i" icon (info); amber variant (warning).
- Stepper: horizontal segments, done = green bar + green check, current = navy bar + navy number, todo = grey.
- List card (left rail): stacked bordered items, selected one lavender with navy border, chip top-right.
- Profile (W7): person card (photo, name, grade chips, 2-column facts, completeness bar) ·
  Personnel Knowledge Graph (tabs, navy centre node, pill nodes: lavender = ตำแหน่ง/เอกสาร, green = ทักษะ, sand = สังกัด/ฝึกอบรม) ·
  Career History Ledger (vertical timeline, coloured type chips, "แก้ไขไม่ได้" lock tag) ·
  Cross-Department Data row (round initials + name + "ดูข้อมูล ›").

Tokens
- Primary navy #151787 (stated in the Design Directions frame). Lavender tint for info and selection.
- Type: IBM Plex Sans Thai. Figma text styles are set small (Body 11/18, H1 20/30, Display 28/40);
  on the web the scale is raised two steps so Thai body text is 14px.

## 2. Canva deck "MOF_HR_Ideation" (secondary) — slides 10–18

Same family, a little richer: navy header bar with the seal, violet as accent, score rings,
icons in tinted rounded squares, radial knowledge graph with navy/violet/lavender round nodes,
Integration Hub with a centre node and four systems (SEIS, DPIS6, GMIS, PRSIS) each "ซิงค์ข้อมูลแล้ว".
Used for: Personnel Data Hub blocks, Executive Dashboard, AI Position Matching.

## 3. MFA POC org chart (concept) — `Project-MFA/poc/apps/web/src/features/connect/components/org-canvas.tsx`

A pan-and-zoom canvas: unit cards with a level accent, the line of command lit when a unit is chosen,
branches that open and close, zoom controls. The HR org page follows this concept at a smaller scale.

## 4. Portraits (mock)

`apps/web/public/avatars/pool/*.jpg`: 25 AI-generated portraits ported from the MFA POC's shared pool
(`Project-MFA/poc/apps/web/public/avatars/poc/pool`, origin recorded in MFA's `docs/evidence/avatars-ai/README.md`:
Figma generate_image, 384px JPEG, grouped exec / dir / it / prof × m / f). No picture is of a real person.
The lead asked for mock portraits "แบบที่ mfa ทำ" on 3 Dec 2026. Seeded staff name a file in `profile.seed.ts`;
a newly appointed person gets one from the pool by the title in the name.

## 5. Depth and interaction layer (lead, 3 Dec 2026)

The lead asked to make the UI easier to understand and to click, smoother, and said blurred colour used in
some places "ดูมีมิติ คล้ายๆ apple". Layout, colours, type and components above still come from the Figma;
this layer adds depth and motion on top. Tokens: "depth" and "motion" blocks in `apps/web/src/styles/tokens.css`.

Glass (frosted, `glass` / `glass-strong` / `glass-dark` utilities in `globals.css`) only on chrome:
top bar, menus and the mobile sheet (native `popover`, so they sit in the top layer and blur the page),
the home hero, stat cards, the case stepper. Reading surfaces (cards with tables, forms, text) stay solid white
with a soft shadow. A fixed soft light (`body::before`, three blurred lavender / periwinkle / sky spots) sits
behind every page. Radii went up a step (card 14, control 10).

Where this departs from the Figma, and why:
- Top bar: the gear (no settings page) is gone; the bell is real — it counts and lists the steps waiting for
  the current role, and offers to switch role when none wait. The person block opens a menu that holds the
  role switcher [mock] (with how many steps wait for each role) and "เริ่มข้อมูลสาธิตใหม่", now behind a
  confirm step (it was a bare footer link that wiped the demo in one click).
- Menu items carry icons from 1440px up; below 1280px the menu folds into a sheet with a line per item.
  The active underline slides to the clicked item at once; "งานของฉัน" shows a count badge.
- Home opens with one hero: the next step for this role and a "ทำต่อ" button, or which role the flow waits
  on and a button to switch to it; the four-step story sits beside it as frosted tiles.
- Whole rows open their record (tasks, case list, people, dashboard lists), not only the small link.
- Every route answers a click at once with a skeleton (`loading.tsx` per section, plus one per detail page);
  page blocks rise in (`.page` in `globals.css`, off under reduced motion). Detail pages get a "← back" link,
  breadcrumbs start at หน้าหลัก, missing records show a not-found page instead of a crash, and a failed
  load shows a retry page.

## 6. Role views, menu, tooltips, search (lead, 3 Dec 2026)

The lead's words: the SA flow stays the backbone, but the web must be "smart, modern, smooth, ทรงพลัง ไม่ซับซ้อน";
split what each role sees; organise the menu; tooltips on the important parts; find people by skill in the
office or across departments.

- **Role views** — one table, `apps/web/src/features/shell/role-views.ts` (pages per role, which parts of a case
  each role sees, whether it sees other roles' queues). `src/proxy.ts` answers a page the role may not open with
  the no-access page at the same address. [mock] The role comes from the demo switcher; the API enforces roles on
  writes and on the talent search, not yet on other reads. Each role has a colour (its SA lane colour): a 3px band
  on top of the bar and a pill by the avatar. Home differs by space: staff see the work path and figures, the head
  of the agency sees the numbers, outside agencies and the applicant see what their screen is for. The applicant
  never sees other applicants; outside agencies do not see the internal history.
- **Menu** — at most six items: หน้าหลัก · งานของฉัน · บุคลากร ▾ (ทะเบียนประวัติ, ค้นหาตามทักษะ) · โครงสร้างและอัตรากำลัง ·
  สรรหาและบรรจุ ▾ (งานสรรหา, จับคู่ตำแหน่งว่าง) · ภาพรวมผู้บริหาร, filtered by role (a menu left with one page becomes
  that page). The bar measures itself: drops icons, then moves trailing items into "เพิ่มเติม" — items never overlap.
- **Tooltips** — one `TooltipLayer`; any element with `data-tip` explains itself on hover or keyboard focus.
  The SA's source references and box numbers moved into tooltips, out of the way of the person doing the step.
- **Search ⌘K** — Ctrl/⌘+K or "/" anywhere: pages, people, cases, skills, only what the role may see.
- **ค้นหาตามทักษะ** (`/talent`, API `GET /insight/talent`, roles div/hr/head) — สป.กค. staff are the demo data;
  staff of other departments are invented (`apps/api/src/modules/insight/talent.mock.ts`) and their profile is
  behind a mocked cross-department request (PDPA). Skills on a profile open this search.

## 7. Position matching (`/insight/matching`, lead, 3 Dec 2026)

The lead asked for the matching page to be "ฉลาด และครบวงจร". The old page showed three invented scores
(92 / 88 / 85) on the first three people it found; for the HR officer post it put a procurement officer first.

Layout follows the team's Figma **J03-6 "จับคู่ตำแหน่งด้วย AI"** (node 439:3618): ranked list with score bars
(left) · the post, a score ring, reasons and the "AI เสนอ คนตัดสิน" banner (middle) · career ladder and skill gap
with the พร้อม / ควรพัฒนา / ต้องพัฒนาเร่งด่วน legend (right) · "ส่งออก Shortlist" top right.

Where it departs from J03-6, and why:
- **Vacancy cards on top**: J03-6 sits inside one recruitment; this page starts from any vacant post, so each
  card shows its case and the best score at a glance.
- **Channel row**: the three ways to fill the post (ย้ายภายใน · (ง) รับโอน · (ก) บัญชีผู้สอบแข่งขันได้) with the
  recommended one marked and the reason. Only (ก) is in the POC flow, so only it carries a real action (open the
  running case, or start one). J03-6's "ส่งให้คณะกรรมการพิจารณา" is not used: no such step exists in the SA flow.
- **Comparison table** under the columns: the top three (and the person in view) side by side, best of each row green.
- **Not called AI.** The score is four open rules (`apps/api/src/modules/insight/matching/rules.ts`, tested in
  `rules.spec.ts`): skills 45 · line of work 25 · education 15 · level and experience 15. People above the post's
  level, in the same unit, in management, or on probation are left out and counted by reason. Every point and
  every reason on screen traces to one fact.
- **Ladder bands** use the real level-to-C-grade equivalents (ปฏิบัติการ 3–5 … ทรงคุณวุฒิ 10–11), not J03-6's.

[mock] What each post asks for is written for the demo (`matching/needs.mock.ts`, with per-unit lists for
the two IT groups); other departments' staff come from `talent.mock.ts` (now with a degree each, plus two people
at entry level) and are listed only for roles that may search them (`TALENT_ROLES`).

Links into the page: "หาผู้เหมาะสม" on every vacant post in the org chart's unit panel, and "ผู้เหมาะสมกับตำแหน่งนี้"
on an open case. Links out: profile, the cross-department request, the talent search for a missing core skill,
the case.
