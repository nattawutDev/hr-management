"use client"

import type { BoardBlock, BoardOpeningDto } from "@mofhr/contracts"
import { CircleCheck, CircleDashed, Search } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Pager, usePaged } from "@/shared/ui/pager"
import { Pill } from "@/shared/ui/pill"

type Openings = Extract<BoardBlock, { kind: "openings" }>

const n = (x: number) => x.toLocaleString("th-TH")
const PAGE = 6

/**
 * After the lead's reference of 22 Dec 2026 for เส้นทางความก้าวหน้าทางอาชีพ, a careers page of open positions: a small card
 * at the left that stays while the list is read, and the list with no boxes, a thin rule between rows; each row a large
 * name, one line of facts, what is asked with a tick on what is met, and one button at its end. The levels in the card
 * and the tabs narrow the list in the browser; they change nothing.
 */
export function OpeningsBoard({ b }: { b: Openings }) {
  const [group, setGroup] = useState("")
  const [tab, setTab] = useState(b.tabs?.[0]?.key ?? "")
  const [q, setQ] = useState("")

  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const found = b.rows.filter((r) => words.every((w) => [r.title, ...r.meta].join(" ").toLowerCase().includes(w)))
  const inGroup = found.filter((r) => !group || r.group === group)
  const inTab = (key: string) => inGroup.filter((r) => r.tab === key)
  // a search or a level with nobody in the tab picked shows the first tab that has someone, not an empty list
  const at = !b.tabs || inTab(tab).length ? tab : (b.tabs.find((t) => inTab(t.key).length)?.key ?? tab)
  const rows = b.tabs ? inTab(at) : inGroup
  const paged = usePaged(rows, PAGE)
  // one filled button on the list: the first request that waits for the role, or the civil servant's own next step
  const lead = b.rows.find((r) => r.action?.main && (!r.person || r.tag))?.id
  const narrow = (fn: () => void) => () => {
    fn()
    paged.setPage(1)
  }

  return (
    <section aria-label={b.title} className="grid items-start gap-x-10 gap-y-5 lg:grid-cols-[280px_minmax(0,1fr)]">
      <About a={b.about} group={group} count={(key) => found.filter((r) => (!key || r.group === key) && (!b.tabs || r.tab === at)).length} pick={(key) => narrow(() => setGroup(key))()} />

      <div className="min-w-0">
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h2 className="text-[20px] leading-[1.4]">{b.title}</h2>
            {b.subtitle ? <p className="text-muted text-[13px]">{b.subtitle}</p> : null}
          </div>
          {b.search ? (
            <label className="relative w-full sm:w-72">
              <span className="sr-only">{b.search}</span>
              <Search className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2" aria-hidden />
              <input type="search" value={q} onChange={(e) => narrow(() => setQ(e.target.value))()} placeholder={b.search} className="pill-control w-full pr-4 pl-10" />
            </label>
          ) : null}
        </header>

        {b.tabs ? (
          <div role="group" aria-label="กลุ่มของรายชื่อ" className="mt-4 flex flex-wrap gap-2">
            {b.tabs.map((t) => (
              <button key={t.key} type="button" aria-pressed={at === t.key} onClick={narrow(() => setTab(t.key))} className={cn("pill-control inline-flex cursor-pointer items-center gap-2 px-4", at === t.key && "border-primary! bg-selected! text-primary! font-semibold")}>
                {t.label}
                <span className="font-semibold tabular-nums">{n(inTab(t.key).length)}</span>
              </button>
            ))}
          </div>
        ) : null}

        {rows.length ? (
          <ul className="divide-line-strong border-line-strong mt-4 divide-y border-y">
            {paged.shown.map((r) => (
              <Row key={r.id} r={r} lead={r.id === lead} />
            ))}
          </ul>
        ) : (
          <p className="text-muted border-line-strong mt-4 border-y py-10 text-center text-[14px]" aria-live="polite">
            {b.empty}
          </p>
        )}
        <Pager {...paged} total={rows.length} unit={b.unit} />
      </div>
    </section>
  )
}

/** The card at the left: the person as they stand today, the levels to aim at, or the criteria in full. */
function About({ a, group, count, pick }: { a: Openings["about"]; group: string; count: (key: string) => number; pick: (key: string) => void }) {
  return (
    <aside className="bg-surface border-line shadow-soft rounded-card min-w-0 border p-4 lg:sticky lg:top-[88px]">
      <p className="flex items-center gap-2.5 text-[15px] font-semibold">
        <span className="bg-ink h-0.5 w-5 shrink-0" aria-hidden />
        {a.label}
      </p>
      {a.text ? <p className="text-ink-2 mt-1 text-[13px] leading-[1.55]">{a.text}</p> : null}

      {a.person ? (
        <div className="mt-3 flex items-center gap-4 lg:block">
          <Avatar name={a.person.name} src={a.person.photo} className="rounded-card! size-24 text-[28px] lg:aspect-[4/3] lg:h-auto lg:w-full lg:object-[50%_22%]" />
          <div className="min-w-0 lg:mt-3">
            <p className="text-[17px] leading-[1.4] font-semibold">{a.person.post}</p>
            <p className="text-ink-2 text-[13px]">{a.person.unit}</p>
          </div>
        </div>
      ) : null}
      {a.facts?.length ? (
        <dl className="mt-3 flex flex-col gap-1.5 text-[13px]">
          {a.facts.map((f) => (
            <div key={f.label} className="flex items-baseline justify-between gap-3">
              <dt className="text-muted">{f.label}</dt>
              <dd className="font-semibold tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {a.lists?.map((l) => (
        <section key={l.label} className="mt-3.5">
          <h3 className="text-muted text-xs font-medium">{l.label}</h3>
          <ul className="mt-1.5 flex flex-col gap-1.5">
            {l.items.map((t) => (
              <li key={t} className="flex items-start gap-2 text-[13px] leading-[1.55]">
                {l.done ? <CircleCheck className="text-ok mt-0.5 size-4 shrink-0" aria-hidden /> : <CircleDashed className="text-faint mt-0.5 size-4 shrink-0" aria-hidden />}
                {t}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {a.groups ? (
        <ul className="-mx-1.5 mt-3 flex gap-1 max-lg:overflow-x-auto max-lg:pb-1 lg:flex-col">
          {[{ key: "", label: "ทุกระดับ", hint: "" }, ...a.groups].map((g) => (
            <li key={g.key || "all"} className="max-lg:shrink-0">
              <button type="button" aria-pressed={group === g.key} onClick={() => pick(g.key)} className={cn("rounded-control flex w-full cursor-pointer items-center justify-between gap-3 px-2.5 py-2 text-left transition-colors", group === g.key ? "bg-selected text-primary" : "hover:bg-surface-muted")}>
                <span className="min-w-0">
                  <span className={cn("block text-[14px]", group === g.key ? "font-semibold" : "font-medium")}>{g.label}</span>
                  {g.hint ? <span className="text-muted block text-xs whitespace-nowrap">{g.hint}</span> : null}
                </span>
                <span className="text-[14px] font-semibold tabular-nums">{n(count(g.key))}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {a.action ? (
        <LinkButton href={a.action.href} variant="outline" size="sm" className="mt-4">
          {a.action.label}
        </LinkButton>
      ) : null}
    </aside>
  )
}

function Row({ r, lead }: { r: BoardOpeningDto; lead: boolean }) {
  return (
    <li className={cn("flex flex-wrap items-center gap-x-8 gap-y-4", r.person ? "py-5" : "py-6")}>
      <div className="flex min-w-0 flex-1 basis-80 items-start gap-4">
        {r.person ? <Avatar name={r.person.name} src={r.person.photo} className="size-12" /> : null}
        <div className="min-w-0">
          <h3 className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 leading-[1.4] font-semibold", r.person ? "text-[17px]" : "text-[20px]")}>
            {r.title}
            {r.tag ? <Pill tone={r.tag.tone}>{r.tag.text}</Pill> : null}
          </h3>
          {/* the dot stands before each fact in a margin that is cut off, so a line that wraps never begins or ends with one */}
          <div className="mt-0.5 overflow-hidden">
            <p className="text-ink-2 -ml-5 flex flex-wrap text-[14px]">
              {r.meta.map((m) => (
                <span key={m} className="relative pl-5">
                  <span className="bg-faint absolute top-1/2 left-2 size-1 -translate-y-1/2 rounded-full" aria-hidden />
                  {m}
                </span>
              ))}
            </p>
          </div>
          <ul className={cn("flex", r.person ? "mt-1.5 flex-wrap gap-x-5 gap-y-1" : "mt-3 flex-col gap-1.5")}>
            {r.asks.map((a) => (
              <li key={a.text} className="flex items-start gap-2 text-[14px] leading-[1.5]">
                {a.ok ? <CircleCheck className="text-ok mt-0.5 size-[18px] shrink-0" aria-hidden /> : <CircleDashed className="text-faint mt-0.5 size-[18px] shrink-0" aria-hidden />}
                <span className="min-w-0">
                  <span className="sr-only">{a.ok ? "ครบ: " : "ยังไม่ครบ: "}</span>
                  <span className="mr-2 font-medium">{a.text}</span>
                  {a.has ? <span className="text-muted inline-block">{a.has}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {r.action ? (
        <LinkButton href={r.action.href} variant={lead ? "primary" : "outline"} className="max-sm:w-full">
          {r.action.label}
          <span className="sr-only"> {r.title}</span>
        </LinkButton>
      ) : r.note ? (
        <span className="text-muted text-[13px] tabular-nums">{r.note}</span>
      ) : null}
    </li>
  )
}
