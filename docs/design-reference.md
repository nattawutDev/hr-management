# Design reference — what the POC screens are built from

Read on 2026-12-03. The lead's rule: screens follow these references, not a self-chosen look.

## 1. Team Figma (primary) — file `ot7blhADJw5X00gciy0N4a`, page "Screens"

Sections: Design Directions (289:1161) · Journey 01 ผังองค์กรและอัตรากำลัง W1–W5 (437:2186) ·
Journey 02 Profile W6–W10 (438:2547) · Journey 03 สรรหาและบรรจุ W11–W16 (439:2940).
The Journey 03 screens were drawn before SA draft2, so their steps (ประกาศรับสมัคร, AI matching) are
not the SA flow. Take their layout and components; take the steps from the SA flow.

Shell
- Since 21 Dec 2026 the side layout B of page 00 ("Direction · Side Menu B", 1024:4857; screens SMB-01–04):
  a white side menu 280px wide (seal + "MOF-HR / สำนักงานปลัดกระทรวงการคลัง" and a round fold button on top;
  "เมนู", then items 46px high, 22px icon, bold 14/22 label, menus opening their pages in place, indented 48px,
  regular grey; the current item in highlight blue #0267FF on #F5F8FF; a warning pill with the count of waiting
  work), folding to a 76px rail; at its foot a gradient card (#DBEBFF → #287EFF → navy) with the unit in use and
  "สลับหน่วยงาน / บทบาท". Same day, at the lead's word (the menu "ยังไม่สวยมากพอ", and "เอาอันนี้ใต้ sidebar ออก"),
  it departs from the Figma: the card at the foot is gone; "เมนูหลัก" over items 44px high with a 20px icon and a
  medium 14/22 label, bold only on the page you are on; that page navy on lavender (#151787 on #EBEBF7) with a 3px
  bar at its left edge, since the bright blue fought the navy brand; a menu's pages hang on a 1px guide line under
  its icon, the current one marked on the line; the menus are an accordion, one open at a time ("จะได้ไม่รก").
  Beside it a white top bar 64px high: breadcrumb (14/22 grey), search field 320×36 with
  "Ctrl K", bell, avatar + name + role. Content padding 32. The Figma's other option A (SM-01–04) and the earlier
  top navigation (v3.6.0, still on the screens of pages 01–07) are not used.
- Until 21 Dec 2026: a white top bar with the seal and a horizontal menu, active item navy bold with a 2px
  underline; bell and avatar at the right.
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
- Type: **IBM Plex Sans Thai** (without loops) on the screens and **Sarabun** on the official papers since 22 Dec 2026
  (`--font-plex` as `--font-sans`; `.paper-page` sets `--font-sarabun`). The lead: "ตัวอักษรบนเว็บ ยกเว้นหนังสือราชการ
  ให้ลองเอากลับมาใช้ font แบบแรกที่เราทำกันมาหน่อย", the first typeface back on the screens, a day after this:
- Until then, **Sarabun** on every screen and every official paper (one `next/font` instance, `--font-sarabun`), chosen by
  the lead on 21 Dec 2026 from the Figma's option T1 on page 00 ("สุภาพ คุ้นตาราชการ"), after the web had used IBM
  Plex Sans Thai (loopless until that morning, then looped, as every text style of the Figma) and the lead found it
  "ติดเล่นเกินไป" and wanted it "ทางการกว่านี้ แต่ยังคง modern". The other options compared on real pages that day:
  T2 Anuphan + Sarabun, T5 Maitree, Noto Sans Thai Looped, Noto Serif Thai headings (`.scratch/mof-hr-poc/
  font-compare/`). The Figma's text styles still say Plex Looped: the team's file has to follow. The Figma's scale
  since v3.6.0 is Body 14/22, Body Small 12/18, Caption 12/16, H3 16/24, H2 20/28, H1 24/32, Display 30/40.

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
- Top bar: the bell is real — it counts and lists the steps waiting for the current role; when none wait it says
  which roles the work waits on (staff and the head only). Since 21 Dec 2026 (the lead: "เอาเมนูงานของฉัน ไปใส่
  header ดีกว่าและ system ย้ายเป็นเมนูเหมือน setting") it is a named button, "งานของฉัน" with the list icon and the
  count, which also took the menu entry's place; and the gear, gone while there was no settings page, is back as
  a cog that opens System (users and rights, and its systems not built yet, greyed out). Both are lit on their pages. The person
  block (the account menu) opens a menu that holds the role switcher [mock] (with how many steps wait for each
  role) and "เริ่มข้อมูลสาธิตใหม่", now behind a confirm step (it was a bare footer link that wiped the demo in one
  click). **The account menu is the only place to change role** (lead, 8 Dec 2026, after the review asked to
  remove the role-switch buttons): the bell, the home hero, the task list, the step cards and the presenter's
  shortcut no longer switch it.
- The side menu leaves out the Figma's ตั้งค่า, ช่วยเหลือและคู่มือ and ออกจากระบบ (no such pages, no sign-in), lists
  ภาพรวมผู้บริหาร where the Figma has รายงาน, and its head is as tall as the top bar (64px, not 128) so their two lines
  run on as one. Its card's "สลับหน่วยงาน / บทบาท" opens the account menu rather than a list of its own. A folded
  menu opens its pages on a click (also from the keyboard), not on hover. Below 1280px the menu is a sheet with a
  line per item. The search field's hint says what it finds (people, cases, skills, pages), not the Figma's
  "ชื่อ เลขประจำตัว ตำแหน่ง".
- Home opens with one hero: the next step for this role and a "ทำต่อ" button, or which role the flow waits
  on and a link to the waiting work (outside agencies and the applicant are only told it is not their turn yet);
  the four-step story sits beside it as frosted tiles.
- Whole rows open their record (tasks, case list, people, dashboard lists), not only the small link.
- Every route answers a click at once with a skeleton (`loading.tsx` per section, plus one per detail page);
  page blocks rise in (`.page` in `globals.css`, off under reduced motion). Detail pages get a "← back" link,
  breadcrumbs start at หน้าหลัก, missing records show a not-found page instead of a crash, and a failed
  load shows a retry page.

## 6. Role views, menu, tooltips, search (lead, 3 Dec 2026)

The lead's words: the SA flow stays the backbone, but the web must be "smart, modern, smooth, ทรงพลัง ไม่ซับซ้อน";
split what each role sees; organise the menu; tooltips on the important parts; find people by skill in the
office or across departments.

- **Role views** — who may open what is `apps/web/src/shared/lib/access.ts` (the SA's sheet "Side Bar", 22 Dec 2026); how a role's screens read is `apps/web/src/features/shell/role-views.ts` (which parts of a case
  each role sees, whether it sees other roles' queues). `src/proxy.ts` answers a page the role may not open with
  the no-access page at the same address. [mock] The role comes from the demo switcher; the API enforces roles on
  writes and on the talent search, not yet on other reads. Each role has a colour (its SA lane colour): a 3px band
  on top of the bar and a pill by the avatar. Home differs by space: staff see the work path and figures, the head
  of the agency sees the numbers, outside agencies and the applicant see what their screen is for. The applicant
  never sees other applicants; outside agencies do not see the internal history.
- **Menu** — งานของฉัน · บุคลากร ▾ (ทะเบียนประวัติ, จัดทำ, ปรับปรุง, ผู้ใช้งานและสิทธิ์, ค้นหาตามทักษะ) · โครงสร้างและอัตรากำลัง ▾ ·
  สรรหาและบรรจุ ▾ (ภาพรวมสรรหา and one entry per channel, see §8) · ภาพรวมผู้บริหาร, filtered by role (a menu left with one page becomes
  that page); home is the seal. Since 21 Dec 2026 a column on the left (see §1, Shell); until then a bar across the top.
- **Tooltips** — one `TooltipLayer`; any element with `data-tip` explains itself on hover or keyboard focus.
  The SA's source references and box numbers moved into tooltips, out of the way of the person doing the step.
- **Search ⌘K** — Ctrl/⌘+K or "/" anywhere: pages, people, cases, skills, only what the role may see.
- **ค้นหาตามทักษะ** (`/talent`, API `GET /insight/talent`, roles div/hr/head) — สป.กค. staff are the demo data;
  staff of other departments are invented (`apps/api/src/modules/insight/talent.mock.ts`) and their profile is
  behind a mocked cross-department request (PDPA). Skills on a profile open this search.

## 7. Position matching (`/insight/matching`, lead, 3 and 8 Dec 2026)

3 Dec: the lead asked for the page to be "ฉลาด และครบวงจร"; it first followed the team's Figma **J03-6**. 8 Dec: after the
review with พี่นิม (who liked this menu: keep it), the lead said to rebuild it on the **SANHA** screens 01, 01b and 01c
(Figma `qKoUBX6FRvH3svVFEOTer4`), with **our POC as the base and SANHA as the guide** ("ยึดหลักคือของเรา").

Three screens, each saying where it sits (`MatchSteps`: เลือกคนที่เหมาะ → เปรียบเทียบ → ตรวจรายบุคคลและนำเข้า; the meeting
asked to show "ผู้ใช้ต้องทำอะไร ที่หน้าจอไหน"):
- **01 list** `/insight/matching?position=` — target post card (core skills, numbers, เปลี่ยนตำแหน่ง, recommended channel
  folded under it, a banner when the post is held up) · filters on the left (สายงาน, ระดับ with counts, อายุ two-thumb
  slider, เพศ, ทักษะ chips, หน่วยงาน, ประสบการณ์) · ranked table with rings, 8 a page · chips of filters in use · a navy bar
  for the people ticked (เปรียบเทียบผู้สมัคร, นำเข้าตำแหน่งว่าง). Filtering runs in the page: the pool is tens of people.
- **01b compare** `/insight/matching/compare?position=&ids=&pick=` — cards of the people ticked (or the top 4) · the match
  in the middle (ring, reasons ✓/⚠) · ladder and skill gap on the right · below: score make-up with weights, the ก.พ.
  criteria, what to develop · our side-by-side table last.
- **01c person** `/insight/matching/person/[key]?position=` — profile, skills (needed ones lit), **status in 4 steps**
  with its actions · score panel · work history (career ledger) · ladder and gap · ก.พ. criteria · what to develop.
  Back goes to the page the person came from (history), as SANHA asks.

**นำเข้าตำแหน่งว่าง** (insight module, table `insight_nomination`): confirm dialog → consent request to the home unit
(สป.กค. staff) or home department (others) → [mock] the answer is entered for that agency (no Integration Hub yet) →
import: สป.กค. staff move (their old post falls vacant, a "ย้าย" line on their ledger); other departments' staff get a
new profile by transfer ("รับโอน"). สบค. only (API: 403 otherwise). One live nomination per post (one seat). A person
can be put forward for one post at a time. A definite fail in the ก.พ. checks blocks it. **Not while the post has an open
recruitment case, exam or selection** (one post, one channel, see §8): after a demo reset that means 104, 412, 202 and
402; 212, 422 and 502 are free.
The profile opens after an import with a banner and links to the org chart and back to matching.

Where it departs from SANHA, and why:
- Our shell, navy, tokens and components; SANHA's sidebar and bright blue are not used.
- **Not called AI.** Scores come from the four open rules (skills 45 · line of work 25 · education 15 · level and
  experience 15), shown as "คะแนนแต่ละด้าน × น้ำหนัก" like SANHA's card. Tiers stay 80/65/50 (SANHA: 90/75): our coarse
  rules do not reach 90 on this data.
- **One post = one seat.** Our org data is by position number; SANHA counts posts by title (อัตราว่าง 3). The ticks are
  for comparing (up to 4); the import takes exactly one person.
- **Only what the data can show.** No competency scores, no 4-round evaluation chart, no 0–100 skill levels, no civil
  servant ID: the POC has no such data. The ก.พ. card marks "ผลการประเมิน" and "วินัย" as ต้องตรวจเพิ่ม (no DPIS link).
- **Development** points at mentors who hold the missing skill (the talent search, real) instead of invented courses.
- The recommended channel (ย้าย / (ง) รับโอน / (ก) บัญชี) is ours; SANHA splits channels into menus.

Links in: "หาผู้เหมาะสม" on vacant posts in the org chart's unit panel, "ผู้เหมาะสมกับตำแหน่งนี้" on an open case.

[mock] Post profiles (`matching/needs.mock.ts`), other departments' staff (`talent.mock.ts`, now with degree and year of
birth) and the consent answer. Tests: `apps/api/src/modules/insight/matching/rules.spec.ts`.

## 8. The recruitment menu (`/recruitment…`, lead, 9 Dec 2026)

> 10 Dec 2026: the chips on the channel cards that said which of the SA's channels a card was ("SA (ก)", "SANHA")
> and the line explaining them were removed on the SA team's request (§9). The table below keeps that mapping for the team.

The lead: "เมนูสรรหาและบรรจุ เอาตาม figma SANHA". The same rule as §7 holds: **our POC is the base** (shell, navy, tokens,
components, the SA's flow for channel ก) and **SANHA is the guide** for which screens exist and what each asks the user to
do. It also answers the 8 Dec review ("หน้าจอแสดงแค่ Process ต้องเห็นว่าผู้ใช้ทำอะไร ที่หน้าจอไหน"). SANHA screens read:
00 · 02 · 02b · 02c · 03 · 03b · 04 (01, 01b, 01c are §7).

The menu "สรรหาและบรรจุ" is now a hub and one entry per way of filling a post:

| Entry | Address | SANHA | SA's channel (A06) | Data |
|---|---|---|---|---|
| ภาพรวมสรรหา | `/recruitment` | 00 | — | real: chart, cases, openings, nominations |
| คัดสรร · จับคู่ตำแหน่งว่าง | `/insight/matching` | 01 · 01b · 01c | none (a move inside สป.กค.) | §7 |
| คัดเลือกจากบัญชี | `/recruitment/cases`, `/recruitment/R…` | not in SANHA | (ก), the only one the SA draws | the SA flow, unchanged |
| แข่งขัน | `/recruitment/exams`, `/new`, `/E…` | 02 · 02b · 02c | (ข) | exams are kept; applicants and scores are generated |
| คัดเลือกพิเศษ | `/recruitment/special` (`?type=scholar`) | 03 · 03b | (ค) | [mock] people; real posts |
| รับโอน | `/recruitment/transfer` | 04 | (ง) | the matching's data and its nominations (§7) |

- **00 hub**, drawn three times on 9 Dec. First: the guide's structure in our plainest components (the lead: "ทำจาก FIGMA
  ไหม ขอสวยกว่านี้"). Second: the guide's look part by part. Third, after "สวยกว่านี้ได้ไหม": the guide's parts in the
  depth of our own home page (§5), which is what stands now:
  - **the figures on white cards** (since 24 Dec 2026, as on the other overviews; a navy hero with frosted tiles until
    then): the number of vacant posts first, with **one segment per vacant post** filled as far as its recruitment has
    come, a picture only, since the table below lists the same posts to open; then under way, not started, and appointed
    through the system;
  - a card per channel: navy icon square, the SA letter as a chip (name and rule read from the flow file in the
    tooltip), two figures, an arrow that fills on hover, a line of the brand colours drawn along the top edge
    (the channel's icon behind the text was taken out on 24 Dec 2026);
  - the table of **vacant posts** flush in its card: an icon per row (the channel's, or a dashed ring when idle),
    **steps as segments** ("ขั้น 4 / 6"; the guide's bar shows approved quota, which we do not have), round channel chips,
    a dot for the status, a totals row; an idle post offers the channels it can start on, each a link with the post
    already chosen;
  - the five latest events as a **timeline** (channel icon, "2 วันก่อน", what happened, which work);
  - "ดาวน์โหลดรายงาน" downloads the table as CSV. Bars and the ring draw themselves once (`grow-x`, `ring-draw` in
    `globals.css`, off under reduced motion). `FigureCard` (the guide's white figure card) stays on the exam and scholar
    screens.
- **02 exams**: figures · status tabs with counts, search, unit · one card per exam (status line, dates, the post it fills,
  three figures of which the third changes with the step, the "…" menu, ดูผู้สมัคร) over the **five-step strip**
  (เปิดรับสมัคร → ตรวจคุณสมบัติ → สอบข้อเขียน → สอบสัมภาษณ์ → ประกาศผล / บรรจุ). Drafts sit in their own card.
- **02b new exam**: four numbered parts (post, details, dates, scores) and, on the right, the summary and the completeness
  ticks that follow what is typed; publish is disabled until the form is complete and says what is missing; dates are
  checked for order on every change (`examProblems` in contracts, shared by the form and the API); draft or publish.
- **02c one exam**: the strip · **"สิ่งที่ต้องทำตอนนี้"** (the step's action in a sentence, a confirm dialog for what others
  will see) · four figures that filter · the applicants (tabs, search, sort, 8 a page, export as CSV that Excel opens,
  an application dialog per row) · scoring table · the exam's events.
- **03 experts**: the post, must-have criteria, weighted criteria on the left; funnel, the people who met every must-have,
  the interviewees side by side on the right. One action: the committee's choice, which appoints.
- **03b scholars**: figures, the matching rule, a card per scholar with the post their contract and degree lead to.
  A free post: บรรจุเข้าตำแหน่ง. No post: แจ้งต้นสังกัดขออัตรา (recorded only).
- **04 transfer**: choose the destination post · sources → destination · the seat · the stages a request passes through
  (they filter) · the people. A request is the matching's "นำเข้าตำแหน่งว่าง", made on 01c.

**One post, one channel.** `org_position.case_no` names what holds a vacant post: `R…` a case (ก), `E…` an exam (ข),
`S…` a selection of an expert (ค). The exam form, the case start, the scholars and the matching all read it. A link to
`/recruitment/<no>` reaches the right screen for any of them (`proxy.ts` sends E / S / G on). Known gap: a nomination from
the matching does not hold the post against a new case or exam; its import is refused while one is open.

**API** (recruitment module, `channels/`): table `recruit_opening` (one row per exam, selection or scholars' batch; what
the channel keeps is JSON) · `exam.ts` pure rules with tests · `GET|POST /recruitment/exams…`, `GET /recruitment/special`,
`POST …/experts/:no/select`, `…/scholars/:id/place|ask` · สบค. only for every write (403 otherwise). The hub is
`GET /insight/recruiting` (insight reads the other modules; nothing kept). Appointing through (ข) or (ค) creates the
profile (probation) and fills the post, as the SA flow's B21 does for (ก).

Where it departs from SANHA, and why:
- **Five channels, not four**: SANHA has no screen for the SA's channel (ก), the one flow the SA has drawn and the POC
  walks role by role. It stays, as its own entry. SANHA's คัดสรร is not one of the SA's four.
- **No "อนุมัติกรอบให้จ้าง" figures**: the POC has no approved-quota data; the SA decides the budget inside a case (A03).
  The hub counts vacant posts, posts under way and idle ones instead.
- **One post = one seat** (as §7): an exam opens exactly one seat, the stepper for the number is shown but fixed; a post
  cannot be split between channels as SANHA's "แข่งขัน 9 · รับโอน 3".
- **Not called AI** (as §7): an applicant's "ความเหมาะสม" is four open rules (degree, ภาค ก, GPA, higher degree), shown
  in the tooltip and the application dialog. The experts' table has no AI ring: the committee's weighted score ranks.
- **Who appoints**: (ข) and (ค) let สบค. record the appointment; the dialogs say the real system needs the order of the
  authority under ม.57 (the SA flow's B21 lane). No task is raised for other roles on these channels yet.
- **Not built**: forms "เปิดตำแหน่งคัดเลือกพิเศษ" and "นำเข้ารายชื่อนักเรียนทุน" (SANHA marks the first as not designed), the
  third kind ผู้มีความสามารถพิเศษ, the PDF attachment, editing a published exam, the funnel as a filter.

[mock] Exam applicants and their scores (`channels/exam.mock.ts`, generated: the same exam always yields the same people;
they "apply" day by day across the window) · experts and scholars (`channels/special.mock.ts`) · the request to a unit for
a post (recorded, not sent). Two vacant posts were added to the chart's seed for the seeded examples: 202 (exam E001) and
402 (selection S001). After a demo reset: 104, 412 held by cases, 202 by E001, 402 by S001; 212, 422, 502 are free.

Tests: `apps/api/src/modules/recruitment/channels/exam.spec.ts` · scenario 6 of `scripts/e2e-flow.mjs`.

How the SANHA file was read on 9 Dec: the Figma connector had run out of calls (Starter plan), so the file was opened in
the lead's Chrome and read through the page's own `figma` object, read-only (texts with positions, then screenshots).

## 9. The SA team's feedback of 9 Dec 2569 (lead, 10 Dec 2026)

The lead sent the SA team's written feedback and said "ลองดูและปรับตามนี้". Item by item, with what was done and what
is still to be confirmed: `review-2026-12-09-sa.md`. What it changed in how screens are built:

- **A step is a task.** The SA: the screens showed the flow's boxes ("A03 · มีงบประมาณจ้าง?", "ขั้น 1/6") and did not tell
  the user what to do, nor on which screen. Every waiting step is now a card with the same five parts, in this order:
  whose it is · the task as an instruction · what to do (numbered) · the paper that comes with it · what to record ·
  at a decision what the system found, then the ways out as equal cards, each saying where the work goes next, and one button. The same card serves a recruitment case (`step-card.tsx`), an
  e-record (`record-task.tsx`) and a request to change a post (`change-task.tsx`). A row in "งานของฉัน", the bell and
  the home hero names the task and "ทำที่หน้าจอ …". Box numbers live under "รายละเอียดขั้นตอนและหลักเกณฑ์".
- **Paper is shown.** A step that receives paper shows a sample of it, and a step that sends a document out shows
  its draft: `shared/ui/doc-sample.tsx`, one sheet in the form of a Thai official document (บันทึกข้อความ, หนังสือ, คำสั่ง,
  ประกาศ, แบบ), with a "ตัวอย่าง" watermark and, on paper that came in, the registry's stamp. Labelled "ภาพตัวอย่าง".
- **No "SA" on a page.** The chips "SA (ก)" … "SA (ง)" and "SANHA" on the hub's channel cards (§8) and every sentence
  naming the SA are gone. Where a thing comes from is written in these docs and in code comments.
- **The chart is the office's own** (§3 keeps the canvas). Units, their order, the posts by line and level and the
  counts of the other three kinds of staff come from the chart of 14 Nov 2565. Cards differ in height by what the
  chart gives a unit (a head's row, a line for พรก. · ลจป. · ลจช.); ten units under the root stand in a column, as the
  ported layout does for a unit with many closed sub-units. A unit with no units below shows its staff's portraits;
  one with units below shows how many.
- **Three states of a vacant post, one colour each, everywhere**: พร้อมสรรหา amber (`warn`), อยู่ระหว่างสรรหา navy
  (`info`), ยังสรรหาไม่ได้ grey with a lock (`neutral`). On the chart's cards, the strip under the figures, the table
  by unit, the position rows, and the recruitment hub's status column (`features/org/vacancy.ts`).
- **The day the data is of.** The chart page says which day it shows, which chart its frame is, and which resolution
  and order the structure rests on; the history lists every change, and a change whose "before" is known offers the
  chart as it stood until then (`/org?at=`), on a sand-coloured banner that says what such a view cannot show.
- **New pages**: `/records`, `/records/[id]` (M1A) · `/users` (accounts and who may make them) · `/org/changes`,
  `/org/changes/new`, `/org/changes/[no]` (M2B). They reuse the case page's shape: header, stage stepper, the task
  card on the left, history on the right.

Not from a design file: none of these pages has a frame in the team's Figma or in SANHA. They are built from the
components and tokens already in use, in the shape of the recruitment case page (W15).

### Org chart: easier to read (11 Dec 2026)

The lead found the chart hard to read. Four changes, all in `apps/web/src/features/org/`:

- **A card carries three things**: the unit's name, its head, and "ครอง n/n" with the vacancy chips. The portraits, the three other kinds of staff and the count of sub-units moved to the panel under the chart ("หน่วยงานที่เลือก"), which opens with the unit's figures by kind of staff. The SA asked for the four kinds on the chart's cards (9 Dec 2569): they are now in that panel, the table view, the strip of four figures and the table by unit. Tell the SA.
- **Below 58% zoom a card is compact**: the name in large type and "ว่าง n" with one dot per state (`COMPACT_BELOW` in `org-canvas.tsx`); the branch toggle grows too.
- **A table view** (`org-table.tsx`) beside the chart: the same tree as indented rows with every figure, a search by unit name, and "ว่างมากก่อน".
- **"เฉพาะหน่วยงานที่มีตำแหน่งว่าง"**: dims the full units on the chart, hides them in the table.
- **Top-down is an indented list drawn as a chart** (`org-layout.ts`): the office spreads its units over columns of four (`STACK_ROWS`); under every other unit the sub-units stand in one column on a spine, and an open sub-unit carries its own column. Opening a unit pushes down what is below it and nothing moves sideways, so the chart stays about as wide as the frame. "พอดีจอ" shows the whole chart when that can be read, and otherwise its full width from the top at no less than 50% (`READABLE`), the rest a scroll away. Left to right keeps the plain tree.

### Home as a portal (11 Dec 2026)

The lead: "หน้าหลักปรับ UXUI ให้ smart เป็น portal ที่ดูเหมาะสม และฉลาด". The page is `app/(app)/page.tsx`; its parts are in
`apps/web/src/features/home/`. Top to bottom:

1. **Who and when, and a search** (`Welcome`): the greeting for the hour and the date in full (Bangkok time), the role and
   its scope, and a search box that opens the same dialog as ⌘K (one search in the system). Its hint names only what the
   role can find.
2. **The one thing to do next** (`Focus`, the navy hero): the role's next task and "ทำต่อ". Beside it, in this order of
   preference: the next three tasks; whom the rest of the work waits on (roles that may see other queues); what the
   role's screen is for.
3. **Shortcuts** (`shortcuts.ts`): at most four things the role comes to start. A shortcut that starts work is listed
   only for the roles the API lets start it; every one is dropped when the role may not open its page.
4. **"สิ่งที่ควรรู้วันนี้"** (`insights.ts`, `Briefing`) beside the latest activity: up to five sentences worked out from
   the data the role's own pages show, the most pressing first, each with one button to the page behind it: vacant posts
   ready but not started · requests to change a post under way · the idle post with the most people who fit it (tagged
   "ข้อมูลสาธิต": the matching's rules run on demo data) · who retires soon · vacant posts that cannot be recruited yet.
   Rules, not a model, and the card says so at its foot. The first sentence carries the page's one filled button.
5. **"ระบบงานของคุณ"** (`Modules`): one card per menu of the role, read from the same list as the side menu (`menuFor`), with
   the figure that says how that part stands, a bar with its legend where the figure has parts, and a link to every page.

The office's staff and its head get all five. The committee, outside agencies and the applicant get the first three:
they see only their own part of the work. The four stat cards and the "เส้นทางของงาน" tiles of the earlier home are gone;
their figures are in parts 4 and 5.

How it loads: the page waits for nothing but the role, so parts 1 and 3 are on the screen at once; parts 2, 4 and 5 each
stream in behind a skeleton of their own shape (`<Suspense>`), and share their reads through React's `cache`
(`features/home/data.ts`). When the API cannot be reached the page still stands and says so: the hero does not claim
"ไม่มีงานรอคุณ" (`tasksWithHealth` in `shared/lib/tasks.ts`), and the briefing shows a notice in place of "nothing to watch".

Checked on 11 Dec 2026 on the local dev server and on a production build served beside it: seven roles, every link on
the page opens for its role, the search box opens the dialog, no overflow at 390 and 1100 px, the page with the API
unreachable. Not checked: Safari and Firefox, a screen reader, the live server on :3200 (not rebuilt).

## 10. The check of every screen, and the meetings of 14–22 Dec 2569 (24 Dec 2026)

Every page was opened as each role on a desk screen and a phone, and what was hard to read or to find was corrected in
the shared parts, so a new page has it by using them:

- **Greys by what they are for** (`tokens.css`): `text-muted` for words of the second rank (4.5:1 or more on every ground
  of ours, the lavender tints included), `text-idle` for what cannot be used now, `text-faint` for arrows, empty rings and
  icons only. Nothing is set under 12px.
- **One solid button a screen**: the thing to do next. Buttons repeated down a list are outlined. A button says what the
  press does ("เปิดรับสมัคร HiPPS"), not the name of a document.
- **A name is never cut.** `PersonName` breaks it between the first name and the surname; a column with nobody in it gives
  its room away.
- **Dates** are `DateField`: "24 ธ.ค. 2569", a calendar in years of the Buddhist Era. **Lists** are `Select`.
- **Figures at the head of a page** are `StatCard`: white, the number with its unit, what it counts, one line more.
- **The title of a page is the name of its menu entry**, and the same thing has the same name on cards, buttons and tasks.
- **A page the role may not open** names the part, says whose it is, and leads to a part of the same system that it may.
- **White ground, navy lines.** `/recruitment` joined the rest on 24 Dec 2026; the dark panel on home ("งานถัดไปของคุณ")
  is the one left, and stays (the lead, the same day).
- **A path is told in stages**: how many are in each, who they are, the step they wait at and whose turn it is
  (`features/work/board/stage-rows.tsx`). A long list opens on its first rows with "ดูทั้งหมด" under them.
- **A decision** shows the facts, what the system found, the ways out as equal cards and one button (§9).
