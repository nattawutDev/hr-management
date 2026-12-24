import type { WorkSystemDto } from "@mofhr/contracts"
import { ChevronRight, Plus } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"
import { PerfTabs } from "@/features/perf/perf-tabs"
import { ProbationBoard } from "@/features/perf/probation-board"
import { mayOpen, partsFor } from "@/shared/lib/access"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"
import { type PillRow, PillTable } from "@/shared/ui/pill-table"
import { PersonSheet } from "./board/person-sheet"
import { BOARD_SYSTEMS, BoardSkeleton, SystemBoard } from "./board/system-board"

/** The systems whose page opens a person's month of time and leave beside it (`?person=`). */
const PERSON_SYSTEMS = new Set(["time", "leave"])

/**
 * The systems whose start stands beside the title instead of on a card of its own, for the page opens on its overview:
 * outlined where the overview itself starts work from a row (เส้นทางความก้าวหน้าทางอาชีพ, 22 Dec 2026; บริหารกำลังคน and
 * HiPPS, 24 Dec), solid where it is the one thing to start (the stages of วินัย and the rest, 24 Dec 2026).
 */
const HEAD_START: Record<string, "outline" | "primary"> = { career: "outline", workforce: "outline", hipps: "outline", discipline: "primary", develop: "primary", grievance: "primary", appeal: "primary" }

/** A page of another menu that deals with the same thing, beside the title: the two lead to each other. */
const HEAD_LINK: Record<string, { href: string; label: string; tip: string }> = {
  relocate: { href: "/recruitment/transfer", label: "สรรหา โดยรับโอน", tip: "ตำแหน่งที่ว่าง และข้าราชการกรมอื่นที่เหมาะสมจะรับโอน" },
}

/**
 * The page of one of the seven systems of the work engine (21 Dec 2026): the kinds of work it has, who may start
 * each, and every piece of work with what it waits for. Work waiting for the role comes first. A system the SA's
 * sheet "Side Bar" splits into parts (the menu's third level) has a tab for each; a part's page lists its work only
 * and the start cards of its kinds (`/work/<system>/part/<part>`). A role that has some of the parts sees those tabs
 * only (`partsFor`), and `/work/<system>` leads it to the first of them (proxy.ts).
 */
export async function WorkSystemView({ system, part, show, person, month }: { system: string; part?: string; show?: string; person?: string; month?: string }) {
  const [s, role] = await Promise.all([api<WorkSystemDto>(`/work/${system}${part ? `?part=${encodeURIComponent(part)}` : ""}`).catch(notFoundOn404), currentRole()])
  const open = partsFor(role, s.key)
  // the civil servant's own page of that name lists these very requests
  const also = role !== "emp" && HEAD_LINK[s.key] && mayOpen(role, HEAD_LINK[s.key]!.href) ? HEAD_LINK[s.key] : null
  const tabs = [...(open.whole ? [{ key: "", name: "ทั้งหมด", count: null as number | null }] : []), ...s.parts.filter((p) => open.keys.includes(p.key))]
  // `?show=` (links from the home page and the menus) becomes the list's starting filter
  const STATE = { mine: "รอคุณ", open: "กำลังดำเนินการ", done: "เสร็จแล้ว" } as const
  const start = show === "mine" || show === "open" || show === "done" ? STATE[show] : null
  const rows: PillRow[] = s.items
    .toSorted((a, b) => Number(b.mine) - Number(a.mine))
    .map((i) => {
      const state = i.mine ? STATE.mine : i.status === "done" ? STATE.done : STATE.open
      return {
        id: i.no,
        link: true,
        lit: i.mine,
        facets: { state, kind: i.kindName, about: i.about ?? "", lane: i.status === "done" ? "" : (i.waiting[0]?.laneName ?? "") },
        sort: { title: i.title, started: i.startedAt, state: i.mine ? 0 : i.status === "open" ? 1 : 2 },
        text: `${i.no} ${i.title} ${i.kindName} ${i.about ?? ""} ${i.person?.name ?? ""}`,
        cells: [
          <span key="title" className="flex min-w-0 items-center gap-3">
            {i.person ? <Avatar name={i.person.name} src={i.person.photo} className="size-9" /> : null}
            <span className="min-w-0">
              <Link href={`/work/${s.key}/${i.no}`} className="row-target block font-semibold">{i.title}</Link>
              <span className="text-muted block text-xs">
                {i.no} · {i.about ?? i.kindName}
              </span>
            </span>
          </span>,
          <span key="waiting" className="flex min-w-0 flex-col gap-1">
            {i.status === "done" ? (
              <span className="text-ink-2">{i.ended}</span>
            ) : (
              i.waiting.slice(0, 2).map((w) => (
                <span key={w.box} className="flex min-w-0 flex-wrap items-center gap-x-2">
                  <span className="font-medium">{w.title}</span>
                  <LaneTag lane={w.lane} name={w.laneName} />
                </span>
              ))
            )}
            {i.stage ? <span className="text-muted text-xs">ช่วง: {i.stage}</span> : null}
          </span>,
          <span key="started" className="tabular-nums whitespace-nowrap">{thDate(i.startedAt)}</span>,
          i.mine ? <Pill key="state" tone="info">รอคุณ</Pill> : i.status === "done" ? <Pill key="state" tone="ok">เสร็จแล้ว</Pill> : <Pill key="state" tone="warn">กำลังดำเนินการ</Pill>,
          <ChevronRight key="go" className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />,
        ],
      }
    })
  return (
    <>
      <PageHeader
        crumbs={[{ label: s.module }, ...(s.key === "probation" ? [{ label: "ประเมินการปฏิบัติราชการ", href: "/perf" }] : []), ...(s.part ? [{ label: s.name, href: `/work/${s.key}` }, { label: s.part.name }] : [{ label: s.name }])]}
        // a part has its own entry in the menu, so its page goes by that name; the breadcrumb says which system it is of
        title={s.key === "probation" ? "ประเมินทดลองปฏิบัติหน้าที่ราชการ" : (s.part?.name ?? s.name)}
        meta={<span>{s.part ? s.part.hint : s.hint}</span>}
        actions={
          HEAD_START[s.key] && s.kinds.some((k) => k.canStart)
            ? s.kinds
                .filter((k) => k.canStart)
                .map((k) => (
                  <LinkButton key={k.key} href={`/work/${s.key}/new/${k.key}`} variant={HEAD_START[s.key]} tip={k.hint}>
                    <Plus className="size-4" aria-hidden />
                    {k.verb}
                  </LinkButton>
                ))
            : also
              ? <LinkButton href={also.href} variant="outline" tip={also.tip}>{also.label}</LinkButton>
              : undefined
        }
      />
      {/* probation is a tab of the evaluation's page (the lead, 21 Dec 2026) */}
      {s.key === "probation" ? <PerfTabs at="probation" /> : null}
      {tabs.length > 1 ? (
        <nav aria-label={`ส่วนของ${s.name}`} className="border-line flex flex-wrap gap-x-1 border-b">
          {tabs.map((t) => {
            const on = (s.part?.key ?? "") === t.key
            return (
              <Link
                key={t.key || "all"}
                href={t.key ? `/work/${s.key}/part/${t.key}` : `/work/${s.key}`}
                aria-current={on ? "page" : undefined}
                className={cn("-mb-px border-b-2 px-3 py-2 text-[14px] font-medium transition-colors", on ? "border-highlight text-highlight font-semibold" : "text-ink-2 hover:text-ink border-transparent")}
              >
                {t.name}
                {t.count !== null ? <span className="text-muted ml-1.5 text-xs font-normal tabular-nums">{t.count}</span> : null}
              </Link>
            )
          })}
        </nav>
      ) : null}

      {/* every system but probation shows its figures or its stages first (the lead: "เน้น UX ที่ดี เพื่อใช้งาน present") */}
      {BOARD_SYSTEMS.has(s.key) ? (
        <Suspense fallback={<BoardSkeleton />}>
          <SystemBoard system={s.key} />
        </Suspense>
      ) : null}

      {HEAD_START[s.key] ? null : s.kinds.length > 2 ? (
        // more than two kinds (the eleven of leave): one card of small tiles, not a wall of cards with a solid button each
        <Card>
          <CardHeader title="เริ่มงานใหม่" subtitle={`${s.kinds.length} ประเภท เลือกประเภทที่ต้องการ`} />
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {s.kinds.map((k) => (
              <li key={k.key}>
                {k.canStart ? (
                  <Link href={`/work/${s.key}/new/${k.key}`} data-tip={k.hint} className="border-line hover:border-primary hover:bg-highlight-bg/50 group flex h-full items-start gap-3 rounded-control border px-3.5 py-3 transition-colors">
                    <span className="bg-info-bg text-primary grid size-8 shrink-0 place-items-center rounded-full">
                      <Plus className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] leading-[1.4] font-semibold">{k.verb}</span>
                      <span className="text-muted line-clamp-2 text-xs leading-[1.5]">{k.hint}</span>
                    </span>
                  </Link>
                ) : (
                  <span data-tip={k.hint} className="border-line flex h-full flex-col rounded-control border border-dashed px-3.5 py-3">
                    <span className="text-ink-2 text-[14px] leading-[1.4] font-semibold">{k.name}</span>
                    <span className="text-muted text-xs">เริ่มโดย{k.startedBy}</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Card>
      ) : s.kinds.length ? (
        <div className={cn("grid gap-4", s.kinds.length > 1 && "md:grid-cols-2")}>
          {s.kinds.map((k) => (
            <Card key={k.key} className="flex flex-col gap-3">
              <div>
                <h2 className="text-[16px] leading-[1.4]">{k.name}</h2>
                <p className="text-ink-2 mt-0.5 text-[13px] leading-[1.55]">{k.hint}</p>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 text-[13px]">
                <Pill tone={k.open ? "warn" : "ok"}>กำลังดำเนินการ {k.open}</Pill>
                <span className="flex-1" />
                {k.canStart ? (
                  <LinkButton href={`/work/${s.key}/new/${k.key}`} variant={s.kinds.filter((x) => x.canStart).length > 1 ? "outline" : "primary"} size="sm">
                    <Plus className="size-4" aria-hidden />
                    {k.verb}
                  </LinkButton>
                ) : (
                  // whoever may not start it is told who does; the role is changed only in the profile menu (lead, 21 Dec 2026)
                  <span className="text-muted text-xs">เริ่มโดย{k.startedBy}</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : null}

      {s.key === "probation" ? <ProbationBoard items={s.items} onlyMine={show === "mine"} /> : <PillTable
        label={`รายการ${s.part ? s.part.name : s.name}`}
        initial={start ? { state: start } : undefined}
        split={{ key: "state", label: "รายการตามสถานะ", order: [STATE.mine, STATE.open, STATE.done], tones: { [STATE.mine]: "solid", [STATE.open]: "tint", [STATE.done]: "hatch" } }}
        filters={[
          { key: "kind", label: "ประเภทงาน" },
          { key: "about", label: "เรื่องที่ร้องเรียน" },
          { key: "state", label: "สถานะ", order: [STATE.mine, STATE.open, STATE.done] },
          { key: "lane", label: "รอใคร" },
        ]}
        search="ค้นหาเลขที่ เรื่อง หรือชื่อบุคคล"
        columns={[
          { key: "title", label: "เรื่อง", sort: true, className: "min-w-[260px]" },
          { key: "waiting", label: "งานที่รออยู่", className: "min-w-[260px]" },
          { key: "started", label: "เริ่มเมื่อ", sort: true },
          { key: "state", label: "สถานะ", sort: true },
          { key: "go", label: "", className: "w-8" },
        ]}
        rows={rows}
        pageSize={15}
        minWidth={900}
        empty={s.part ? "ไม่มีรายการในส่วนนี้" : "ไม่มีรายการ"}
      />}

      {/* one person's month beside the time and leave pages, opened from a row of people (the lead's reference of 22 Dec 2026) */}
      {person && PERSON_SYSTEMS.has(s.key) ? (
        <Suspense fallback={null}>
          <PersonSheet base={s.part ? `/work/${s.key}/part/${s.part.key}` : `/work/${s.key}`} id={person} month={month} role={role} />
        </Suspense>
      ) : null}
    </>
  )
}
