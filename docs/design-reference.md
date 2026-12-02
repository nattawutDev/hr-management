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
