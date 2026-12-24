import type { CaseSummaryDto, DashboardDto, PerfRoundDto, TaskDto } from "@mofhr/contracts"
import { ArrowLeftRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, CircleCheck, ClipboardList, FileClock, IdCard, ListChecks, type LucideIcon, Sparkles } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import type { Insight } from "@/features/home/insights"
import { cn } from "@/shared/lib/cn"
import { num, thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkPending } from "@/shared/ui/link-pending"

// The executive dashboard's cards, after the lead's reference of 21 Dec 2026 (a Dribbble shot of an HR overview,
// "เอาแนวนี้มาปรับใช้กับงานเรา"): a grid of cards of mixed sizes, a big figure with a chip beside it, bars on a
// hatched ground with the one that matters solid, a segmented ring with dotted leaders, people in rows with a
// state on the right, one dark card to act on. Our colours, type and data; the reference's orange is our navy.

/** A card of the dashboard: a title, something small on its right, the body. It fills the cells its size takes (`dash-layout.ts`). */
export function DashCard({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="bg-surface border-line shadow-soft rounded-card @container flex h-full min-w-0 flex-col border p-5">
      <header className="mb-3 flex min-h-9 shrink-0 items-center justify-between gap-3">
        <h2 className="truncate text-[16px] font-semibold">{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  )
}

/** The part of a card that may be longer than its size allows: it scrolls inside the card. `fade` its foot in a low card, where a row cut in two would look like a fault. */
export function DashScroll({ fade, children }: { fade?: boolean; children: ReactNode }) {
  return <div className={cn("-mx-2 min-h-0 flex-1 overflow-y-auto overscroll-contain px-2", fade && "[mask-image:linear-gradient(to_bottom,#000_calc(100%-22px),transparent)]")}>{children}</div>
}

/** A quiet chip that names what the card counts (where the reference has its period picker). */
export function Scope({ children }: { children: ReactNode }) {
  return <span className="border-line text-ink-2 rounded-control border px-2.5 py-1 text-[12px] whitespace-nowrap">{children}</span>
}

/** The round button at a card's corner that opens the page behind it; `solid` for the one a card is about. */
export function CornerLink({ href, label, solid }: { href: string; label: string; solid?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={label}
      data-tip={label}
      className={cn(
        "relative grid size-9 shrink-0 place-items-center rounded-full transition-colors",
        solid ? "bg-primary text-primary-fg hover:bg-primary-hover" : "border-line text-ink-2 hover:border-primary hover:text-primary border",
      )}
    >
      <ArrowUpRight className="size-4" aria-hidden />
      <LinkPending className="inset-1" />
    </Link>
  )
}

/** A rise or a plain fact beside a big figure. */
export function Chip({ tone = "ok", children }: { tone?: "ok" | "warn" | "info"; children: ReactNode }) {
  const box = tone === "ok" ? "bg-ok-bg text-ok" : tone === "warn" ? "bg-warn-bg text-warn" : "bg-info-bg text-primary"
  return <span className={cn("inline-flex items-center gap-1 rounded-[6px] px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap", box)}>{children}</span>
}

// ── ผลการประเมิน ───────────────────────────────────────────────────────────────────────────────

/** The scores of a round every form of which is through: its mean, how many reached each level, who is below the mean. */
export function scoresOf(r: PerfRoundDto) {
  const scored = r.formsList.filter((f) => f.total !== null)
  const mean = scored.length ? scored.reduce((s, f) => s + (f.total ?? 0), 0) / scored.length : 0
  const names = Object.keys(r.results?.byUnit[0]?.levels ?? {})
  const levels = names.map((name) => ({ name, count: (r.results?.byUnit ?? []).reduce((s, u) => s + (u.levels[name] ?? 0), 0) }))
  const below = scored.filter((f) => (f.total ?? 0) < mean).sort((a, b) => (a.total ?? 0) - (b.total ?? 0))
  return { scored: scored.length, mean, levels, below }
}

export function ScoreCard({ round, size }: { round: PerfRoundDto | null; size: "s" | "m" }) {
  if (!round) {
    return (
      <DashCard title="ผลการประเมินเฉลี่ย">
        <p className="text-muted text-[13px]">ยังไม่มีรอบที่ประเมินครบทุกคน</p>
      </DashCard>
    )
  }
  const s = scoresOf(round)
  const top = Math.max(...s.levels.map((l) => l.count), 1)
  const most = s.levels.findIndex((l) => l.count === top)
  if (size === "s")
    return (
      <DashCard title="ผลการประเมินเฉลี่ย" aside={<CornerLink href={`/perf/${round.no}`} label={`ดูผล${round.title}`} />}>
        <p className="flex items-baseline gap-2">
          <span className="text-[38px] leading-none font-semibold tabular-nums">{s.mean.toFixed(2)}</span>
          <span className="text-muted text-[15px]">/100</span>
        </p>
        <div className="mt-4 flex h-3 gap-1" aria-hidden>
          {s.levels.map((l, i) => (l.count ? <span key={l.name} className={cn("rounded-full", i === most ? "bg-primary" : "bg-lavender-300")} style={{ flexGrow: l.count }} data-tip={`${l.name} ${num(l.count)} คน`} /> : null))}
        </div>
        <p className="text-muted mt-auto truncate text-[12.5px]">
          <b className="text-ink font-semibold">
            {s.levels[most]?.name} {s.scored ? Math.round((top / s.scored) * 100) : 0}%
          </b>{" "}
          มากที่สุด · {round.title}
        </p>
      </DashCard>
    )
  return (
    <DashCard title="ผลการประเมินเฉลี่ย" aside={<Scope>{round.title}</Scope>}>
      <p className="flex items-baseline gap-2">
        <span className="text-[38px] leading-none font-semibold tabular-nums">{s.mean.toFixed(2)}</span>
        <span className="text-muted text-[15px]">/100</span>
        <Chip>
          <CircleCheck className="size-3.5" aria-hidden />
          ประเมินครบ {num(s.scored)} คน
        </Chip>
      </p>
      <div className="mt-5 grid h-[150px] items-end gap-1.5" style={{ gridTemplateColumns: `repeat(${s.levels.length}, minmax(0, 1fr))` }}>
        {s.levels.map((l, i) => {
          const pct = s.scored ? (l.count / s.scored) * 100 : 0
          return (
            <div key={l.name} className="hatch relative h-full overflow-hidden rounded-[10px]" data-tip={`${l.name} ${num(l.count)} คน`}>
              <div className={cn("grow-y absolute inset-x-0 bottom-0 rounded-[10px]", i === most ? "bg-primary text-primary-fg" : "bg-selected text-ink")} style={{ height: `${Math.max(pct, 4)}%` }}>
                {pct >= 18 ? <span className="absolute top-1.5 left-2 text-[12.5px] font-semibold tabular-nums">{Math.round(pct)}%</span> : null}
              </div>
              {pct < 18 ? (
                <span className="text-ink-2 absolute left-2 text-[12.5px] font-semibold tabular-nums" style={{ bottom: `calc(${Math.max(pct, 4)}% + 4px)` }}>
                  {Math.round(pct)}%
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
      <div className="mt-1.5 grid gap-1.5 text-center text-[12px]" style={{ gridTemplateColumns: `repeat(${s.levels.length}, minmax(0, 1fr))` }}>
        {s.levels.map((l, i) => (
          <span key={l.name} className={cn("leading-tight", i === most ? "text-ink font-semibold" : "text-muted")}>
            {l.name}
          </span>
        ))}
      </div>
      <Link href={`/perf/${round.no}`} className="group bg-surface-muted hover:bg-selected relative mt-4 flex min-h-0 flex-1 flex-col gap-3 rounded-[12px] p-4 transition-colors">
        <span className="flex items-start justify-between gap-3">
          <span>
            <span className="block text-[14px] font-semibold">ต่ำกว่าค่าเฉลี่ยของรอบ</span>
            <span className="text-muted block text-[12.5px]">{num(s.below.length)} คน · ดูรายหน่วยงานและรายคน</span>
          </span>
          <span className="border-line bg-surface text-ink-2 group-hover:text-primary grid size-9 shrink-0 place-items-center rounded-full border transition-colors">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </span>
        <span className="mt-auto flex items-center">
          {s.below.slice(0, 6).map((f) => (
            <Avatar key={f.no} name={f.person.name} src={f.person.photo} className="ring-surface-muted -mr-2 size-9 ring-2" />
          ))}
          {s.below.length > 6 ? <span className="bg-surface text-ink-2 ring-surface-muted grid size-9 place-items-center rounded-full text-[12px] font-semibold ring-2">+{s.below.length - 6}</span> : null}
        </span>
        <LinkPending className="inset-x-4" />
      </Link>
    </DashCard>
  )
}

// ── งานสรรหาที่เปิดอยู่ ──────────────────────────────────────────────────────────────────────────

export function CasesCard({ cases, vacant, vacancy, canOpenList, size }: { cases: CaseSummaryDto[]; vacant: number; vacancy: DashboardDto["vacancy"]; canOpenList: boolean; size: "s" | "m" }) {
  return (
    <DashCard title="งานสรรหาที่เปิดอยู่" aside={canOpenList ? <CornerLink href="/recruitment/cases" label="ดูงานสรรหาทั้งหมด" solid /> : null}>
      {size === "s" ? (
        <p className="flex items-baseline gap-2">
          <span className="text-[38px] leading-none font-semibold tabular-nums">{num(cases.length)}</span>
          <span className="text-muted text-[15px]">งาน</span>
        </p>
      ) : cases.length ? (
        <DashScroll>
          <ul className="-mx-2 flex flex-col">
            {cases.map((c) => (
              <li key={c.no}>
                <Link href={`/recruitment/${c.no}`} className="hover:bg-selected relative flex items-start gap-3 rounded-[10px] px-2 py-2.5 transition-colors">
                  <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-full">
                    <BriefcaseBusiness className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="line-clamp-2 text-[13.5px] leading-snug font-medium">{c.position.fullTitle}</span>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums">
                        {c.stageAt}/{c.stageCount}
                      </span>
                    </span>
                    <span className="text-muted mt-0.5 block truncate text-[12px]" data-tip={c.stageName}>
                      {c.no} · {c.stageName}
                    </span>
                    <span className="bg-surface-muted mt-1.5 block h-1.5 overflow-hidden rounded-full">
                      <span className="bg-primary grow-x block h-full rounded-full" style={{ width: `${(c.stageAt / Math.max(c.stageCount, 1)) * 100}%` }} />
                    </span>
                    <span className="text-warn mt-1 block truncate text-[12px]">รอ {c.waitingFor.join(" · ")}</span>
                  </span>
                  <LinkPending className="inset-x-2" />
                </Link>
              </li>
            ))}
          </ul>
        </DashScroll>
      ) : (
        <p className="text-muted text-[13px]">ไม่มีงานสรรหาที่เปิดอยู่</p>
      )}
      <dl className="border-line mt-auto grid shrink-0 grid-cols-3 gap-2 border-t pt-3 text-center">
        {[
          ["ตำแหน่งว่าง", vacant, "text-ink"],
          ["พร้อมสรรหา", vacancy.ready, "text-ok"],
          ["ยังสรรหาไม่ได้", vacancy.blocked, "text-warn"],
        ].map(([label, n, tone]) => (
          <div key={label as string}>
            <dd className={cn("text-[20px] leading-tight font-semibold tabular-nums", tone as string)}>{num(n as number)}</dd>
            <dt className="text-muted text-[12px]">{label}</dt>
          </div>
        ))}
      </dl>
    </DashCard>
  )
}

// ── อัตราการครองตำแหน่ง ─────────────────────────────────────────────────────────────────────────

export function FillCard({ d, size }: { d: DashboardDto; size: "s" | "m" | "w" }) {
  const rate = d.posts ? (d.people / d.posts) * 100 : 0
  const top = Math.max(...d.byType.map((t) => t.posts), 1)
  const most = d.byType.reduce((m, t, i, all) => (t.vacant > (all[m]?.vacant ?? -1) ? i : m), 0)
  if (size === "s")
    return (
      <DashCard title="อัตราการครองตำแหน่ง">
        <p className="text-[38px] leading-none font-semibold tabular-nums">{rate.toFixed(1)}%</p>
        <div className="bg-selected mt-4 h-3 overflow-hidden rounded-full" aria-hidden>
          <div className="bg-primary grow-x h-full rounded-full" style={{ width: `${rate}%` }} />
        </div>
        <p className="text-muted mt-auto truncate text-[12.5px]">
          ครอง {num(d.people)} จาก {num(d.posts)} ตำแหน่ง · <b className="text-warn font-semibold">ว่าง {num(d.vacant)}</b>
        </p>
      </DashCard>
    )
  return (
    <DashCard title="อัตราการครองตำแหน่ง" aside={<Scope>ตามประเภทตำแหน่ง</Scope>}>
      <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="text-[38px] leading-none font-semibold tabular-nums">{rate.toFixed(1)}%</span>
        <Chip tone="info">
          ครอง {num(d.people)} จาก {num(d.posts)} ตำแหน่ง
        </Chip>
      </p>
      <div className="mt-5 grid flex-1 gap-3" style={{ gridTemplateColumns: `repeat(${d.byType.length}, minmax(0, 1fr))` }}>
        {d.byType.map((t, i) => {
          const on = i === most
          const bar = (n: number) => ({ height: `${n ? Math.max((n / top) * 100, 3) : 0}%` })
          return (
            <div key={t.type} className="flex min-h-[170px] flex-col">
              <div className="flex flex-1 items-end justify-center gap-1.5" data-tip={`${t.type}: กรอบ ${num(t.posts)} · ครอง ${num(t.filled)} · ว่าง ${num(t.vacant)}`}>
                <span className={cn("grow-y w-4 rounded-t-[6px] sm:w-5", on ? "bg-info-bg" : "bg-selected")} style={bar(t.posts)} />
                <span className={cn("grow-y w-4 rounded-t-[6px] sm:w-5", on ? "bg-primary" : "bg-lavender-300")} style={bar(t.filled)} />
                <span className={cn("grow-y w-4 rounded-t-[6px] sm:w-5", on ? "bg-warn-dot" : "bg-warn-bg")} style={bar(t.vacant)} />
              </div>
              <span className={cn("mt-2 text-center text-[12px]", on ? "text-ink font-semibold" : "text-muted")}>
                {t.type}
                <span className="text-muted block text-[12px] font-normal tabular-nums">ว่าง {num(t.vacant)}</span>
              </span>
            </div>
          )
        })}
      </div>
      <p className="text-muted border-line mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-[12px]">
        <span className="flex items-center gap-1.5">
          <span className="bg-info-bg size-2.5 rounded-[3px]" />
          กรอบอัตรา
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-primary size-2.5 rounded-[3px]" />
          มีผู้ครอง
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-warn-dot size-2.5 rounded-[3px]" />
          ว่าง {num(d.vacant)} ตำแหน่ง
        </span>
      </p>
    </DashCard>
  )
}

// ── บุคลากรทั้งหมด ──────────────────────────────────────────────────────────────────────────────

/** One colour per band of age, the last (nearest to leaving at 60) in amber. */
const AGE_TONES = ["var(--series-5)", "var(--accent)", "var(--primary)", "var(--warn-dot)"]

export function PeopleCard({ d, size }: { d: DashboardDto; size: "s" | "m" }) {
  const total = d.ages.reduce((s, a) => s + a.count, 0) || 1
  const r = 80
  const len = 2 * Math.PI * r
  const gap = 18 // room for the round ends of two neighbours, and the white between them
  let at = 0
  const arcs = d.ages.map((a, i) => {
    const share = (a.count / total) * len
    const arc = { key: a.label, tone: AGE_TONES[i % AGE_TONES.length]!, dash: Math.max(share - gap, 0.1), offset: -at }
    at += share
    return arc
  })
  const small = size === "s"
  return (
    <DashCard title="บุคลากรทั้งหมด" aside={<Scope>ตามช่วงอายุ</Scope>}>
      <div className={cn("flex min-h-0 flex-1", small ? "items-center gap-3" : "flex-col")}>
        <div className={cn("relative grid shrink-0 place-items-center", small ? "size-[132px]" : "m-auto size-[230px]")}>
          <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="100" cy="100" r="64" fill="none" stroke="var(--line)" strokeWidth="1.5" />
            {arcs.map((a) => (
              <circle key={a.key} className="ring-draw" cx="100" cy="100" r={r} fill="none" stroke={a.tone} strokeWidth="14" strokeLinecap="round" strokeDasharray={`${a.dash} ${len}`} strokeDashoffset={a.offset} />
            ))}
          </svg>
          <span className="relative text-center">
            <span className={cn("block leading-none font-semibold tabular-nums", small ? "text-[26px]" : "text-[36px]")}>{num(d.people)}</span>
            <span className={cn("text-muted block", small ? "text-[12px]" : "mt-1 text-[13px]")}>คน</span>
          </span>
        </div>
        <ul className={cn("flex flex-col text-[13px]", small ? "min-w-0 flex-1 gap-1.5" : "mt-4 gap-2")}>
          {d.ages.map((a, i) => (
            <li key={a.label} className="flex items-center gap-2">
              <span className="size-2 shrink-0 rounded-full" style={{ background: AGE_TONES[i % AGE_TONES.length] }} aria-hidden />
              <span className="whitespace-nowrap">{a.label}</span>
              <span className={cn("flex-1", !small && "border-line-strong mx-1 border-b border-dashed")} aria-hidden />
              {small ? null : <span className="text-muted tabular-nums">{num(a.count)} คน</span>}
              <span className="w-10 text-right font-semibold tabular-nums">{Math.round((a.count / total) * 100)}%</span>
            </li>
          ))}
        </ul>
      </div>
    </DashCard>
  )
}

// ── งานที่รอคุณ ────────────────────────────────────────────────────────────────────────────────

/** How many tasks each size has room for. */
const TASKS_SHOWN = { s: 1, m: 4, l: 8 }

// the icons of the rows of งานของฉัน (`recruitment/task-row.tsx`): a task is a piece of work, not a person
const TASK_ICON: Record<TaskDto["kind"], LucideIcon> = { recruit: ClipboardList, record: IdCard, upkeep: FileClock, change: ArrowLeftRight, work: ListChecks }

export function TasksCard({ tasks, size }: { tasks: TaskDto[]; size: "s" | "m" | "l" }) {
  const shown = tasks.slice(0, TASKS_SHOWN[size])
  return (
    <DashCard title="งานที่รอคุณ" aside={tasks.length ? <span className="bg-danger-dot text-primary-fg rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums">{num(tasks.length)}</span> : null}>
      {shown.length ? (
        <DashScroll>
          <ul className="divide-line flex flex-col divide-y">
            {shown.map((t) => {
              const Icon = TASK_ICON[t.kind]
              return (
                <li key={`${t.caseNo}-${t.step.id}`} className="flex items-center gap-3 py-2.5">
                  <span className="bg-info-bg text-primary rounded-control grid size-9 shrink-0 place-items-center">
                    <Icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-[13.5px] leading-snug font-medium">{t.title}</span>
                    <span className="text-muted line-clamp-1 text-[12px]">
                      {t.positionTitle} · {t.screen}
                    </span>
                  </span>
                  <Link href={t.href} aria-label={`ทำต่อ: ${t.title}`} className="bg-primary text-primary-fg hover:bg-primary-hover relative grid size-9 shrink-0 place-items-center rounded-[10px] transition-colors">
                    <ArrowRight className="size-4" aria-hidden />
                    <LinkPending className="inset-1" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </DashScroll>
      ) : (
        <p className="text-ok flex items-center gap-2 text-[13px] font-medium">
          <CircleCheck className="size-4" aria-hidden />
          ไม่มีงานที่รอคุณ
        </p>
      )}
      {tasks.length > shown.length ? (
        <Link href="/tasks" className="text-primary relative before:absolute before:inset-x-0 before:-inset-y-3 before:content-[''] mt-2 shrink-0 self-start text-[13px] font-semibold hover:underline">
          ดูทั้งหมด {num(tasks.length)} งาน
        </Link>
      ) : null}
    </DashCard>
  )
}

// ── สิ่งที่ควรรู้วันนี้ ─────────────────────────────────────────────────────────────────────────

/** The one dark card: the most pressing sentence of "สิ่งที่ควรรู้วันนี้", and the place to act on it. */
export function InsightCard({ insight }: { insight: Insight | null }) {
  return (
    <section className="text-primary-fg shadow-raised rounded-card relative isolate flex h-full flex-col overflow-hidden bg-[linear-gradient(140deg,var(--navy-900)_0%,var(--navy-800)_60%,var(--navy-700)_100%)] p-5">
      <span className="bg-accent/50 absolute -top-10 -right-8 -z-10 size-40 rounded-full blur-2xl" aria-hidden />
      <span className="bg-sky/30 absolute top-10 -left-10 -z-10 size-32 rounded-full blur-2xl" aria-hidden />
      <span className="border-primary-fg/15 absolute -top-16 right-6 -z-10 size-44 rounded-full border-[18px]" aria-hidden />
      <span className="bg-primary-fg/10 grid size-11 place-items-center rounded-[12px]" aria-hidden>
        <Sparkles className="size-5" />
      </span>
      <span className="mt-auto pt-3 text-[12px] font-medium opacity-80">สิ่งที่ควรรู้วันนี้</span>
      <div className="mt-1.5 flex items-end gap-3">
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[17px] leading-snug font-semibold">{insight ? insight.title : "ไม่มีเรื่องที่ต้องจับตาในตอนนี้"}</span>
          {insight ? <span className="mt-1 line-clamp-2 text-[12.5px] opacity-75">{insight.note}</span> : null}
        </span>
        {insight ? (
          <Link href={insight.action.href} aria-label={insight.action.label} data-tip={insight.action.label} className="bg-surface text-primary hover:bg-selected relative grid size-10 shrink-0 place-items-center rounded-full transition-colors">
            <ArrowUpRight className="size-[18px]" aria-hidden />
            <LinkPending className="inset-1" />
          </Link>
        ) : null}
      </div>
    </section>
  )
}
