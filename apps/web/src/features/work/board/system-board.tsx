import type { BoardBarDto, BoardBlock, BoardDto, BoardFigureDto, BoardIcon, BoardListRowDto, BoardStageDto, BoardTone, RoleKey } from "@mofhr/contracts"
import { ArrowRight, Banknote, CalendarDays, Check, ChevronRight, CircleCheck, Clock, TriangleAlert, Users } from "lucide-react"
import Link from "next/link"
import { mayOpen } from "@/shared/lib/access"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { NameOrText, PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"
import { PillTable } from "@/shared/ui/pill-table"
import { StatCard } from "@/shared/ui/stat-card"
import { MoreRows } from "./more-rows"
import { OpeningsBoard } from "./openings"
import { PayrollBoard } from "./payroll"
import { StageRows } from "./stage-rows"
import { TimeMonth } from "./time-month"

/**
 * The figures above the list of the six systems built on 21 Dec 2026 night, drawn from the API's board (`/boards/<system>`):
 * the lead asked for screens to present ("เน้น UX ที่ดี เพื่อใช้งาน present เป็นหลัก") and sent pictures of attendance
 * boards: a month of one person's days as bars on the hours, a stat strip, who came in today in a table, people against
 * a criterion as a bar. Every kind of block is drawn one way here; what goes in them is the API's.
 */

/** The systems that have a board. */
export const BOARD_SYSTEMS = new Set(["time", "leave", "career", "qual", "decor", "exit", "workforce", "relocate", "overtime", "pay", "hipps", "discipline", "develop", "grievance", "appeal"])

export const FILL: Record<BoardTone, string> = { ok: "bg-ok-dot", warn: "bg-warn-dot", danger: "bg-danger-dot", info: "bg-primary", neutral: "bg-faint" }
export const INK: Record<BoardTone, string> = { ok: "text-ok", warn: "text-warn", danger: "text-danger", info: "text-primary", neutral: "text-ink-2" }
const SPAN: Record<1 | 2 | 3, string> = { 1: "", 2: "md:col-span-2", 3: "md:col-span-2 xl:col-span-3" }

export async function SystemBoard({ system }: { system: string }) {
  // a board that cannot be read leaves the page as it was: the list below is the work itself
  const [b, role] = await Promise.all([api<BoardDto>(`/boards/${system}`).catch(() => null), currentRole()])
  if (!b?.blocks.length) return null
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {b.blocks.map((x, i) => (
        <div key={i} className={cn("min-w-0", SPAN[x.size])}>
          <Block b={within(role, x.block)} size={x.size} />
        </div>
      ))}
    </div>
  )
}

/** A block without the links its reader may not open: a button may lead to another system, or to a page of another role. */
function within(role: RoleKey, b: BoardBlock): BoardBlock {
  const ok = (href?: string) => !href || href.startsWith("#") || mayOpen(role, href)
  const act = <T extends { action?: { href: string } }>(r: T): T => (ok(r.action?.href) ? r : { ...r, action: undefined })
  const bar = (i: BoardBarDto) => (ok(i.href) ? i : { ...i, href: undefined })
  switch (b.kind) {
    case "alerts":
      return { ...b, rows: b.rows.map(act) }
    case "list":
      return { ...b, rows: b.rows.map((r) => act(ok(r.href) ? r : { ...r, href: undefined })) }
    case "bars":
      return { ...b, items: b.items.map(bar), then: b.then && { ...b.then, items: b.then.items.map(bar) } }
    case "figures":
      return { ...b, items: b.items.map((f) => (ok(f.link?.href) ? f : { ...f, link: undefined })) }
    default:
      return b
  }
}

/** What the board looks like while it loads: the same three columns. */
export function BoardSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden>
      <span className="skeleton block h-44 rounded-card" />
      <span className="skeleton block h-44 rounded-card md:col-span-2" />
    </div>
  )
}

function Block({ b, size }: { b: BoardBlock; size: 1 | 2 | 3 }) {
  const narrow = size === 1
  switch (b.kind) {
    case "spot":
      return <Spot b={b} />
    case "figures":
      return <Figures b={b} wide={size === 3} />
    case "meters":
      return <Meters b={b} />
    case "steps":
      return <Steps b={b} narrow={narrow} />
    case "people":
      return <People b={b} />
    case "days":
      return <Days b={b} />
    case "bars":
      return <Bars b={b} narrow={narrow} />
    case "roster":
      return <Roster b={b} />
    case "list":
      return <List b={b} />
    case "stats":
      return <Stats b={b} />
    case "trend":
      return <Trend b={b} />
    case "alerts":
      return <Alerts b={b} />
    case "payroll":
      return <PayrollBoard b={b} />
    case "openings":
      return <OpeningsBoard b={b} />
    case "stages":
      return <Stages b={b} />
  }
}

type Of<K extends BoardBlock["kind"]> = Extract<BoardBlock, { kind: K }>

/** The one thing that matters most now: a large value, a few facts, one action. */
function Spot({ b }: { b: Of<"spot"> }) {
  return (
    <Card className="flex h-full flex-col">
      <p className="text-muted text-xs font-medium">{b.eyebrow}</p>
      <h2 className="mt-0.5 text-[16px] leading-[1.4]">{b.title}</h2>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className={cn("text-[34px] leading-[1.15] font-bold tracking-tight tabular-nums", b.tone === "danger" || b.tone === "warn" ? INK[b.tone] : "text-ink")}>{b.value}</span>
        {b.unit ? <span className="text-ink-2 text-[15px] font-medium">{b.unit}</span> : null}
      </p>
      {b.caption ? (
        <p className="text-ink-2 mt-1 flex items-center gap-2 text-[13px]">
          <span className={cn("size-2 shrink-0 rounded-full", FILL[b.tone])} aria-hidden />
          {b.caption}
        </p>
      ) : null}
      {b.facts.length ? (
        <dl className="border-line mt-4 flex flex-col divide-y divide-[var(--line)] border-t">
          {b.facts.map((f) => (
            <div key={f.label} className="flex items-baseline justify-between gap-3 py-2 text-[13px]">
              <dt className="text-muted">{f.label}</dt>
              <dd className="text-right font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {b.action ? (
        <div className="mt-auto pt-4">
          <LinkButton href={b.action.href} variant="primary" size="sm" className="w-full max-w-sm justify-center">
            {b.action.label}
          </LinkButton>
        </div>
      ) : null}
    </Card>
  )
}

const COLS = { 1: "md:grid-cols-1", 2: "md:grid-cols-2", 3: "md:grid-cols-3" } as const
const LAST_SPAN = { 1: "md:col-span-1", 2: "md:col-span-2", 3: "md:col-span-3" } as const

/**
 * Figures as tiles in one card (the references' KPI tiles); the tiles fill the card's height beside a taller block. When
 * one of them says something under its value, every tile keeps that line, so the values stand on one level.
 */
function Figures({ b, wide }: { b: Of<"figures">; wide: boolean }) {
  // one row across a wide card; in a half-width card rows of two or three, the last tile taking what its row leaves
  const n = b.items.length
  const cols = (n <= 3 ? n : n === 4 ? 2 : 3) as 1 | 2 | 3
  const last = (cols - (n % cols || cols) + 1) as 1 | 2 | 3
  const under = b.items.some((f) => f.delta || f.caption || f.link)
  return (
    <Card className="flex h-full flex-col">
      {b.title ? <h2 className="text-ink-2 mb-3 text-[14px] font-semibold">{b.title}</h2> : null}
      <div className={cn("grid flex-1 auto-rows-fr grid-cols-2 gap-3", wide ? (n === 6 ? "md:grid-cols-3 xl:grid-cols-6" : "md:[grid-template-columns:repeat(auto-fit,minmax(9rem,1fr))]") : COLS[cols])}>
        {b.items.map((f, i) => (
          <div
            key={f.label}
            className={cn("bg-surface-muted/60 flex min-w-0 flex-col justify-center rounded-control py-3", wide && n === 6 ? "px-3.5" : "px-4", i === n - 1 && n % 2 === 1 && "col-span-2", i === n - 1 && !wide && LAST_SPAN[last], i === n - 1 && wide && "md:col-span-1")}
            data-tip={f.tip}
          >
            <p className="text-muted flex items-center gap-1.5 text-[13px]">
              <span className={cn("size-1.5 shrink-0 rounded-full", FILL[f.tone ?? "neutral"])} aria-hidden />
              <span className="min-w-0 leading-[1.4]">{f.label}</span>
            </p>
            <p className="mt-1 flex items-baseline gap-1">
              <span className={cn("text-[26px] leading-[1.2] font-bold tabular-nums", f.tone === "danger" || f.tone === "warn" ? INK[f.tone] : "text-ink")}>{f.value}</span>
              {f.unit ? <span className="text-muted text-[13px]">{f.unit}</span> : null}
            </p>
            {f.delta ? (
              <Delta d={f.delta} />
            ) : f.link ? (
              <FigureLink link={f.link} />
            ) : under ? (
              <p className="text-muted mt-0.5 min-h-[1.5em] truncate text-xs">{f.caption}</p>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  )
}

/** Where a figure leads: a list of this page (a plain anchor, so the browser marks where it landed) or another page. */
function FigureLink({ link }: { link: NonNullable<BoardFigureDto["link"]> }) {
  const cls = "text-primary mt-0.5 inline-flex min-h-[1.5em] items-center gap-0.5 self-start text-xs font-semibold underline-offset-2 hover:underline"
  const body = (
    <>
      {link.label}
      <ChevronRight className="size-3.5" aria-hidden />
    </>
  )
  return link.href.startsWith("#") ? (
    <a href={link.href} className={cls}>
      {body}
    </a>
  ) : (
    <Link href={link.href} className={cls}>
      {body}
    </Link>
  )
}

/** A figure against the month before, in the colour the API gives it (the lead's reference of 22 Dec 2026). */
export function Delta({ d }: { d: NonNullable<BoardFigureDto["delta"]> }) {
  return <p className={cn("mt-0.5 truncate text-xs font-medium", d.tone === "neutral" ? "text-muted" : INK[d.tone])}>{d.text}</p>
}

const num = (x: number) => (Number.isInteger(x) ? x.toLocaleString("th-TH") : x.toLocaleString("th-TH", { maximumFractionDigits: 1 }))

function Meters({ b }: { b: Of<"meters"> }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <ul className={cn("grid flex-1 auto-rows-fr gap-3", b.items.length > 2 && "md:grid-cols-3")}>
        {b.items.map((m) => {
          const pct = Math.min(100, Math.round((m.used / Math.max(1, m.total)) * 100))
          return (
            <li key={m.label} className="bg-surface-muted/60 flex min-w-0 flex-col justify-center rounded-control px-4 py-3.5">
              <p className="flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-semibold">{m.label}</span>
                <span className="text-muted text-[13px] tabular-nums">
                  <span className="text-ink text-[18px] font-bold">{num(m.used)}</span> / {num(m.total)} {m.unit}
                </span>
              </p>
              <span className="bg-surface mt-2 block h-2.5 overflow-hidden rounded-full" role="meter" aria-valuemin={0} aria-valuemax={m.total} aria-valuenow={m.used} aria-label={m.label}>
                <span className={cn("block h-full rounded-full", FILL[m.tone])} style={{ width: `${Math.max(pct, m.used ? 3 : 0)}%` }} />
              </span>
              <p className="text-muted mt-1.5 text-xs leading-[1.5]">{m.caption}</p>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

/** A path in order: done, where it is now, what comes next. With values it reads as a funnel. */
function Steps({ b, narrow }: { b: Of<"steps">; narrow: boolean }) {
  // across the card when it is wide; down it in a narrow column and on a phone
  const across = !narrow
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={b.title} subtitle={b.subtitle} />
      {/* a path across sits in the middle of a card made taller by the block beside it; one down starts at the top */}
      <ol className={cn("flex flex-col", across ? "my-auto gap-3 md:flex-row md:gap-0" : "gap-0")}>
        {b.items.map((s, i) => (
          <li key={`${s.label}-${i}`} className={cn("relative flex min-w-0 flex-1 gap-3", across ? "md:flex-col md:items-center md:gap-2 md:px-1 md:text-center" : "pb-4 last:pb-0")}>
            {/* the line to the next step */}
            {i < b.items.length - 1 ? (
              across ? (
                <span className={cn("absolute hidden h-0.5 md:top-[15px] md:left-[calc(50%+18px)] md:block md:w-[calc(100%-36px)]", s.state === "done" ? "bg-primary" : "bg-line")} aria-hidden />
              ) : (
                <span className={cn("absolute top-9 bottom-1 left-[15px] w-0.5", s.state === "done" ? "bg-primary" : "bg-line")} aria-hidden />
              )
            ) : null}
            <span
              className={cn(
                "relative z-[1] grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold",
                s.state === "done" && "bg-primary text-primary-fg",
                s.state === "now" && "bg-surface text-primary ring-primary ring-2 ring-offset-2 ring-offset-[var(--surface)]",
                s.state === "next" && "bg-surface-muted text-muted",
              )}
              aria-hidden
            >
              {s.state === "done" ? <Check className="size-4" /> : i + 1}
            </span>
            <span className="min-w-0">
              {s.value !== undefined ? <span className={cn("block text-[22px] leading-[1.2] font-bold tabular-nums", s.state === "next" ? "text-muted" : "text-ink")}>{s.value}</span> : null}
              <span className={cn("block text-[13px] leading-[1.4] font-semibold", s.state === "next" ? "text-muted" : "text-ink")}>
                {s.label}
                {s.state === "now" ? <span className="sr-only"> (ขั้นปัจจุบัน)</span> : null}
              </span>
              {s.caption ? <span className="text-muted block text-xs leading-[1.45]">{s.caption}</span> : null}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}

/**
 * The stages of a path side by side, in order: how many are in each, what is done there, and who they are with the step
 * they wait at. A stage with someone in it has its rule in navy; on a phone the stages stand one under the other.
 */
function Stages({ b }: { b: Of<"stages"> }) {
  return (
    <Card>
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <ol className="grid gap-x-8 gap-y-7 md:grid-cols-3 md:grid-rows-[auto_1fr] md:gap-y-0">
        {b.items.map((s, i) => (
          <li key={s.label} className={cn("min-w-0 border-t-[3px] pt-3 md:row-span-2 md:grid md:grid-rows-subgrid", s.count ? "border-primary" : "border-line")}>
            <StageHead s={s} at={i + 1} unit={b.unit} />
            <div>{s.rows.length ? <StageRows rows={s.rows} unit={b.unit} /> : <p className="text-muted mt-3 text-[13px]">{s.empty}</p>}</div>
          </li>
        ))}
      </ol>
    </Card>
  )
}

function StageHead({ s, at, unit }: { s: BoardStageDto; at: number; unit: string }) {
  return (
    <header>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-[15px] leading-[1.45] font-semibold">
          {at}. {s.label}
        </h3>
        <p className="flex shrink-0 items-baseline gap-1">
          <span className={cn("text-[24px] leading-[1.2] font-bold tabular-nums", s.count ? "text-ink" : "text-muted")}>{s.count.toLocaleString("th-TH")}</span>
          <span className="text-muted text-[13px]">{unit}</span>
        </p>
      </div>
      <p className="text-muted mt-0.5 text-[13px] leading-[1.55]">{s.caption}</p>
    </header>
  )
}

/** A person's month opens beside this page, which stays where it is; any other link is a page read from its top. */
const leaves = (href: string) => !href.includes("?person=")

function People({ b }: { b: Of<"people"> }) {
  const progress = b.rows.some((r) => r.progress)
  // narrow enough for three figures and a bar beside another card on a 1280px screen
  const cols = `minmax(10rem,2fr) ${b.columns.map(() => "minmax(4.5rem,1fr)").join(" ")}${progress ? " minmax(7rem,1.3fr)" : ""}`
  return (
    <Card className="h-full">
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <div role="table" aria-label={b.title} className="-mx-2">
        <div role="row" className="text-muted grid items-center gap-3 px-2 pb-2 text-xs font-medium max-md:hidden" style={{ gridTemplateColumns: cols }}>
          <span role="columnheader">บุคลากร</span>
          {b.columns.map((c) => (
            <span key={c} role="columnheader">
              {c}
            </span>
          ))}
          {progress ? <span role="columnheader">ความคืบหน้า</span> : null}
        </div>
        <div className="divide-line flex flex-col divide-y">
          {b.rows.slice(0, b.first).map((r) => (
            <PersonRow key={r.person.id} r={r} names={b.columns} cols={cols} progress={progress} />
          ))}
          {b.first && b.rows.length > b.first ? (
            <MoreRows count={b.rows.length - b.first} unit="คน">
              {b.rows.slice(b.first).map((r) => (
                <PersonRow key={r.person.id} r={r} names={b.columns} cols={cols} progress={progress} />
              ))}
            </MoreRows>
          ) : null}
        </div>
        {b.foot ? <p className="text-muted px-2 pt-2 text-xs">{b.foot}</p> : null}
      </div>
    </Card>
  )
}

/** On a phone the row stacks, and each value says its column's name (`names`), since the head is not drawn there. */
function PersonRow({ r, names, cols, progress }: { r: Of<"people">["rows"][number]; names: string[]; cols: string; progress: boolean }) {
  return (
    <div role="row" className={cn("grid items-center gap-x-3 gap-y-1.5 rounded-control px-2 py-2.5 max-md:!grid-cols-2", r.href && "row-link")} style={{ gridTemplateColumns: cols }}>
      <span role="cell" className="flex min-w-0 items-center gap-2.5 max-md:col-span-2">
        <Avatar name={r.person.name} src={r.person.photo} className="size-8" />
        <span className="min-w-0">
          {r.href ? (
            <Link href={r.href} scroll={leaves(r.href)} className="row-target block text-[13.5px] leading-[1.5] font-semibold">
              <PersonName name={r.person.name} />
            </Link>
          ) : (
            <span className="block text-[13.5px] leading-[1.5] font-semibold">
              <PersonName name={r.person.name} />
            </span>
          )}
          <span className="text-muted block text-xs leading-[1.55]">{r.person.title}</span>
        </span>
      </span>
      {r.cells.map((c, i) => (
        <span key={i} role="cell" className="min-w-0 text-[13px] tabular-nums" data-tip={c.tip}>
          <span className="text-muted block text-xs md:hidden">{names[i]}</span>
          {c.tone ? (
            <Pill tone={c.tone} className="max-w-full">
              <span className="truncate">{c.text}</span>
            </Pill>
          ) : (
            <span className="block truncate">{c.text}</span>
          )}
        </span>
      ))}
      {progress ? (
        <span role="cell" className="flex min-w-0 items-center gap-2 max-md:col-span-2">
          {r.progress ? (
            <>
              <span className="bg-surface-muted block h-2 flex-1 overflow-hidden rounded-full">
                <span className={cn("block h-full rounded-full", FILL[r.progress.tone])} style={{ width: `${r.progress.pct}%` }} />
              </span>
              <span className="text-muted shrink-0 text-xs tabular-nums">{r.progress.label}</span>
            </>
          ) : null}
        </span>
      ) : null}
    </div>
  )
}

/**
 * One person's month as rows of a clock-in, a bar of its parts, a clock-out and the time between (`DayList`, after the
 * lead's reference of 22 Dec 2026), newest first, with a link to the whole month and the months before.
 */
function Days({ b }: { b: Of<"days"> }) {
  return (
    <Card>
      <CardHeader
        title={b.title}
        subtitle={b.subtitle}
        aside={
          b.more ? (
            <Link href={b.more.href} scroll={false} className="text-primary inline-flex items-center gap-1 text-[13px] font-semibold underline-offset-2 hover:underline">
              {b.more.label}
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : null
        }
      />
      <TimeMonth days={b.days} axis={b.axis} round={b.round} lunch={b.lunch} now={b.now} legend={b.legend} today={b.today} />
    </Card>
  )
}

/**
 * Everyone the role looks after, in the list kit of 22 Dec 2026 (search, filters, sort and pages in the browser); a
 * name opens the person's month beside the page, as the reference's list does.
 */
function Roster({ b }: { b: Of<"roster"> }) {
  const cell = (c: Of<"roster">["rows"][number]["cells"][number]) =>
    c.pill && c.tone ? (
      <Pill tone={c.tone} data-tip={c.tip}>
        {c.text}
      </Pill>
    ) : (
      <span className={cn("tabular-nums", c.tone && c.tone !== "neutral" ? cn(INK[c.tone], "font-semibold") : "text-ink-2")} data-tip={c.tip}>
        {c.text}
      </span>
    )
  return (
    <Card>
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <PillTable
        label={b.title}
        columns={[{ key: "person", label: "บุคลากร", sort: true }, ...b.columns]}
        rows={b.rows.map((r) => ({
          id: r.person.id,
          link: true,
          cells: [
            <span key="p" className="flex min-w-0 items-center gap-2.5">
              <Avatar name={r.person.name} src={r.person.photo} className="size-8" />
              <span className="min-w-0">
                <Link href={r.href} scroll={leaves(r.href)} className="row-target block text-[13.5px] leading-[1.5] font-semibold">
                  <PersonName name={r.person.name} />
                </Link>
                <span className="text-muted block max-w-[24rem] text-xs leading-[1.55]">{r.person.title}</span>
              </span>
            </span>,
            ...r.cells.map((c, i) => <span key={i}>{cell(c)}</span>),
          ],
          facets: r.facets,
          sort: { person: r.person.name, ...r.sort },
          text: `${r.person.name} ${r.person.title}`,
        }))}
        filters={b.filters}
        search={b.search}
        unit={b.unit}
        pageSize={8}
        minWidth={820}
      />
    </Card>
  )
}

function Bars({ b, narrow }: { b: Of<"bars">; narrow: boolean }) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader title={b.title} subtitle={b.subtitle} />
      <BarRows items={b.items} unit={b.unit} narrow={narrow} />
      {b.then ? (
        <div className="border-line mt-5 border-t pt-4">
          <h3 className="mb-3 text-[15px] leading-[1.45] font-semibold">{b.then.title}</h3>
          {b.then.subtitle ? <p className="text-muted -mt-2.5 mb-3 text-[13px]">{b.then.subtitle}</p> : null}
          <BarRows items={b.then.items} unit={b.unit} narrow={narrow} />
        </div>
      ) : null}
    </Card>
  )
}

/** The bars of a chart. A row with an address opens it; the rows of a card taller than they are share its height. */
function BarRows({ items, unit, narrow }: { items: BoardBarDto[]; unit: string; narrow: boolean }) {
  const max = Math.max(1, ...items.map((i) => i.value))
  // every number takes the width of the longest, so all the bars end on one line
  const digits = Math.max(1, ...items.map((i) => i.value.toLocaleString("th-TH").length))
  const links = items.some((i) => i.href)
  if (!items.length) return <p className="text-muted py-4 text-center text-[13px]">ไม่มีข้อมูล</p>
  return (
    <ul className={cn("flex flex-1 flex-col", links ? "-my-1 gap-0.5" : "gap-2.5")}>
      {items.map((i) => (
        <li
          key={i.label}
          className={cn(
            "grid items-center gap-x-3 gap-y-1 text-[13px]",
            narrow ? "grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto]" : links ? "grid-cols-[minmax(0,1fr)_auto_1rem] sm:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_auto_1rem]" : "grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto]",
            links && "min-h-11 flex-1 max-sm:py-1.5",
            i.href && "row-link group -mx-2 rounded-control px-2",
          )}
        >
          <span className={cn("text-ink-2 min-w-0", links && "leading-[1.4]")}>
            {i.href ? (
              <Link href={i.href} className="row-target text-ink block font-medium">
                {i.label}
              </Link>
            ) : (
              <span className="block leading-[1.45]"><NameOrText text={i.label} /></span>
            )}
            {links && i.caption ? <span className="text-muted block text-xs">{i.caption}</span> : null}
          </span>
          <span className={cn("bg-surface-muted block h-2.5 overflow-hidden rounded-full", links && "max-sm:order-last max-sm:col-span-3")}>
            <span className={cn("block h-full rounded-full", FILL[i.tone ?? "info"])} style={{ width: `${i.value ? Math.max(2, (i.value / max) * 100) : 0}%` }} />
          </span>
          <span className="text-right font-semibold tabular-nums">
            <span className="inline-block" style={{ minWidth: `${digits}ch` }}>
              {i.value.toLocaleString("th-TH")}
            </span>{" "}
            <span className="text-muted text-xs font-normal">{unit}</span>
          </span>
          {links ? <ChevronRight className="text-faint group-hover:text-primary size-4" aria-hidden /> : null}
        </li>
      ))}
    </ul>
  )
}

function List({ b }: { b: Of<"list"> }) {
  return (
    <Card id={b.anchor} className={cn("h-full", b.anchor && "target:border-accent scroll-mt-24")}>
      <CardHeader title={b.title} subtitle={b.subtitle} />
      {b.rows.length ? (
        <ul className="divide-line -my-1 flex flex-col divide-y">
          {b.rows.slice(0, b.first).map((r, i) => (
            <ListRow key={`${r.title}-${i}`} r={r} />
          ))}
          {b.first && b.rows.length > b.first ? (
            <li>
              <MoreRows count={b.rows.length - b.first} unit={b.unit ?? "รายการ"}>
                <ul className="divide-line divide-y">
                  {b.rows.slice(b.first).map((r, i) => (
                    <ListRow key={`${r.title}-${i}`} r={r} />
                  ))}
                </ul>
              </MoreRows>
            </li>
          ) : null}
        </ul>
      ) : (
        <p className="text-muted py-4 text-center text-[13px]">{b.empty}</p>
      )}
    </Card>
  )
}

/** A row of a list: who or what it is, then its state, or what can be done about it. */
function ListRow({ r }: { r: BoardListRowDto }) {
  const title = r.person ? <PersonName name={r.title} /> : r.title
  return (
    // in a narrow card the state goes under the name, which would run into it on one line
    <li className={cn("@container flex items-center gap-3 py-2.5", r.href && "row-link -mx-2 rounded-control px-2")}>
      {r.person ? <Avatar name={r.person.name} src={r.person.photo} className="size-8" /> : r.tag ? <span className={cn("size-2 shrink-0 rounded-full", FILL[r.tag.tone])} aria-hidden /> : null}
      <span className="min-w-0 flex-1">
        {r.href ? (
          <Link href={r.href} scroll={leaves(r.href)} className="row-target block text-[13.5px] leading-[1.5] font-semibold">
            {title}
          </Link>
        ) : (
          <span className="block text-[13.5px] leading-[1.5] font-semibold">{title}</span>
        )}
        <span className="text-muted block text-xs leading-[1.55]">{r.sub}</span>
        {r.note ? <span className="text-ink-2 block text-[13px] leading-[1.6]">{r.note}</span> : null}
        {r.tag && r.person ? (
          <Pill tone={r.tag.tone} className="mt-1 @min-[290px]:hidden">
            {r.tag.text}
          </Pill>
        ) : null}
        {r.action && !r.action.main ? (
          <Link href={r.action.href} className="text-primary mt-0.5 inline-flex min-h-7 items-center gap-0.5 text-[13px] font-semibold underline-offset-2 hover:underline">
            {r.action.label}
            <ChevronRight className="size-3.5" aria-hidden />
            <span className="sr-only"> {r.title}</span>
          </Link>
        ) : null}
      </span>
      {r.tag ? (
        <Pill tone={r.tag.tone} className={r.person ? "@max-[290px]:hidden" : undefined}>
          {r.tag.text}
        </Pill>
      ) : null}
      {r.action?.main ? (
        <LinkButton href={r.action.href} variant="outline" size="sm" className="shrink-0">
          {r.action.label}
          <span className="sr-only"> {r.title}</span>
        </LinkButton>
      ) : null}
    </li>
  )
}

// ── after the lead's reference of 22 Dec 2026 for ค่าล่วงเวลา: a workforce-cost overview ─────────────────────────────

const ICON: Record<BoardIcon, typeof Banknote> = { money: Banknote, clock: Clock, people: Users, alert: TriangleAlert, calendar: CalendarDays, check: CircleCheck }

/** Figures as cards of their own: the value with its change as a chip, the name under it, an icon in a box. */
function Stats({ b }: { b: Of<"stats"> }) {
  return (
    <div className="grid h-full grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {b.items.map((f) => (
        <StatCard key={f.label} value={f.value} unit={f.unit} label={f.label} tip={f.tip} icon={ICON[f.icon]} ink={f.tone === "danger" || f.tone === "warn" ? INK[f.tone] : undefined}>
          {f.delta ? (
            <Pill tone={f.delta.tone} dot={false} className="mt-1.5 tabular-nums">
              {f.delta.text}
              <span className="sr-only"> เทียบกับเดือนก่อน</span>
            </Pill>
          ) : f.caption ? (
            <p className="text-muted text-xs leading-[1.6]">{f.caption}</p>
          ) : null}
        </StatCard>
      ))}
    </div>
  )
}

/**
 * A year of months as bars: the month's limit a light bar, the amount a navy one inside it, what goes past the limit
 * red; this month's name in bold; a month ahead shows its limit only, faint. Every bar says its month in words.
 */
function Trend({ b }: { b: Of<"trend"> }) {
  const max = Math.max(1, ...b.months.map((m) => Math.max(m.value ?? 0, m.limit ?? 0)))
  const h = (x: number) => `${Math.max(0, (x / max) * 100)}%`
  const over = b.months.some((m) => m.value !== null && m.limit !== undefined && m.value > m.limit)
  return (
    <Card>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-ink-2 text-[14px] font-medium">{b.title}</h2>
          {b.subtitle ? <p className="text-muted text-xs">{b.subtitle}</p> : null}
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-[30px] leading-[1.15] font-bold tracking-tight tabular-nums">{b.value}</span>
            {b.limit ? <span className="text-muted text-[19px] font-semibold tabular-nums">/ {b.limit}</span> : null}
            <span className="text-muted text-[14px]">{b.unit}</span>
          </p>
          {b.caption ? <p className="text-muted mt-1 text-[13px]">{b.caption}</p> : null}
        </div>
        <ul className="text-ink-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <li className="flex items-center gap-1.5">
            <span className="bg-primary size-2.5 rounded-tag" aria-hidden />
            {b.legend.value}
          </li>
          {b.legend.limit ? (
            <li className="flex items-center gap-1.5">
              <span className="bg-lavender-300 size-2.5 rounded-tag" aria-hidden />
              {b.legend.limit}
            </li>
          ) : null}
          {over ? (
            <li className="flex items-center gap-1.5">
              <span className="bg-danger-dot size-2.5 rounded-tag" aria-hidden />
              เกินวงเงิน
            </li>
          ) : null}
        </ul>
      </header>
      <div className="relative">
        {/* the guide lines behind the bars */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between" aria-hidden>
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className="bg-line block h-px" />
          ))}
        </div>
        <ol className="relative grid grid-cols-12 gap-1.5 sm:gap-3 md:gap-5" aria-label={b.title}>
          {b.months.map((m) => {
            const ahead = m.value === null
            const inside = m.limit !== undefined && m.value !== null ? Math.min(m.value, m.limit) : (m.value ?? 0)
            return (
              <li key={m.label} className="flex min-w-0 flex-col items-center gap-2" data-tip={m.tip}>
                <span className="relative block h-56 w-full max-w-11">
                  {m.limit !== undefined ? (
                    <span className={cn("absolute inset-x-0 bottom-0 rounded-t-tag", ahead ? "bg-surface-muted" : "bg-lavender-300")} style={{ height: h(m.limit) }} />
                  ) : ahead ? (
                    <span className="bg-surface-muted absolute inset-x-0 bottom-0 h-1.5 rounded-t-tag" />
                  ) : null}
                  {!ahead && inside > 0 ? <span className="bg-primary absolute inset-x-0 bottom-0 rounded-t-tag" style={{ height: h(inside) }} /> : null}
                  {!ahead && m.limit !== undefined && m.value! > m.limit ? (
                    <span className="bg-danger-dot absolute inset-x-0 rounded-t-tag" style={{ bottom: h(m.limit), height: h(m.value! - m.limit) }} />
                  ) : null}
                  {m.now ? <span className="ring-primary/25 pointer-events-none absolute -inset-x-1 -inset-y-1 rounded-control ring-2" aria-hidden /> : null}
                </span>
                <span className={cn("truncate text-xs", m.now ? "text-ink font-bold" : "text-muted")} aria-hidden>
                  {/* the month alone on a phone, with its year from a wider screen */}
                  <span className="sm:hidden">{m.label.split(" ")[0]}</span>
                  <span className="max-sm:hidden">{m.label}</span>
                </span>
                <span className="sr-only">{m.tip}</span>
              </li>
            )
          })}
        </ol>
      </div>
    </Card>
  )
}

const HALO: Record<BoardTone, string> = { ok: "ring-ok-bg", warn: "ring-warn-bg", danger: "ring-danger-bg", info: "ring-info-bg", neutral: "ring-surface-muted" }

/** A line of `text` with its `strong` part in bold. */
function withStrong(text: string, strong?: string) {
  const at = strong ? text.indexOf(strong) : -1
  if (!strong || at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <strong className="text-ink font-semibold">{strong}</strong>
      {text.slice(at + strong.length)}
    </>
  )
}

/** What the role should look at: a line each on a light strip, a dot in its tone, a button to it at the end. */
function Alerts({ b }: { b: Of<"alerts"> }) {
  return (
    <Card className="p-0!">
      <h2 className="border-line border-b px-5 py-3.5 text-[15px] font-semibold">{b.title}</h2>
      {b.rows.length ? (
        <ul className="flex flex-col gap-2.5 p-4">
          {b.rows.map((r, i) => (
            <li key={i} className="bg-surface-muted/60 border-line flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control border px-4 py-2.5">
              <span className={cn("size-2 shrink-0 rounded-full ring-4", FILL[r.tone], HALO[r.tone])} aria-hidden />
              <p className="text-ink-2 min-w-0 flex-1 basis-60 text-[14px] leading-[1.5]">{withStrong(r.text, r.strong)}</p>
              {r.action ? (
                <LinkButton href={r.action.href} variant="outline" size="sm" className="max-sm:ml-5">
                  {r.action.label}
                  <ArrowRight className="size-3.5" aria-hidden />
                </LinkButton>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted px-5 py-6 text-center text-[13px]">{b.empty}</p>
      )}
    </Card>
  )
}
