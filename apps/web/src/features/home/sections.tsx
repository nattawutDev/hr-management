import { type LaneKey, ROLES, type RoleKey, type TaskDto, laneName } from "@mofhr/contracts"
import { ArrowLeftRight, ArrowRight, CalendarClock, CalendarDays, CircleCheckBig, ClipboardList, Eye, FileClock, Hourglass, IdCard, Info, ListChecks, Lock, type LucideIcon, Replace, RotateCw, Sparkles, TriangleAlert, UserPlus } from "lucide-react"
import Link from "next/link"
import { ActivityFeed } from "@/features/recruitment/hub"
import { type NavEntry, type NavLeaf, menuFor, pagesIn } from "@/features/shell/nav-items"
import { PAGE_NAMES, ROLE_VIEWS, can } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { num, thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { MockTag } from "@/shared/ui/pill"
import { homeFacts, homeTasks } from "./data"
import { type HomeFacts, type Insight, type InsightKind, buildInsights } from "./insights"
import { SearchLauncher } from "./search-launcher"
import { shortcutsFor } from "./shortcuts"

// The home page is a portal: who you are and a search, the one thing to do next, the few things you come here to
// start, what the data says you should know today, and every part of the system you may open with its latest figure.
// The first and third need no data and are on the screen at once; the others stream in (see app/(app)/page.tsx).

const HERO = "text-primary-fg shadow-float rounded-hero relative isolate overflow-hidden bg-[linear-gradient(135deg,var(--navy-900)_0%,var(--navy-800)_55%,var(--navy-700)_100%)]"
const HERO_GRID = "relative grid gap-8 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center"

// ── 1. who and when, and the search ────────────────────────────────────────────────────────────

const WEEKDAYS: Record<string, string> = { Sun: "วันอาทิตย์", Mon: "วันจันทร์", Tue: "วันอังคาร", Wed: "วันพุธ", Thu: "วันพฤหัสบดี", Fri: "วันศุกร์", Sat: "วันเสาร์" }
const MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"]

/** The greeting for the hour and today's date in full, both by the clock in Bangkok wherever the server runs. */
function today(): { greeting: string; date: string } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Bangkok", weekday: "short", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", hourCycle: "h23" }).formatToParts(new Date())
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]))
  const hour = Number(p.hour)
  const greeting = hour >= 5 && hour < 12 ? "สวัสดีตอนเช้า" : hour >= 12 && hour < 17 ? "สวัสดีตอนบ่าย" : hour >= 17 && hour < 20 ? "สวัสดีตอนเย็น" : "สวัสดีตอนค่ำ"
  return { greeting, date: `${WEEKDAYS[p.weekday ?? ""] ?? ""}ที่ ${Number(p.day)} ${MONTHS[Number(p.month) - 1]} ${Number(p.year) + 543}` }
}

/** What the search can find for this role (it looks only through what the role may open). */
function searchHint(role: RoleKey): string {
  const finds = [can(role, "people") ? "คน" : null, can(role, "talent") ? "ทักษะ" : null, can(role, "recruitment") ? "งานสรรหา" : null].filter(Boolean)
  return finds.length ? `ค้นหา${finds.join(" ")} หรือชื่อหน้า` : "ค้นหาหน้าที่ต้องการ"
}

export function Welcome({ role }: { role: RoleKey }) {
  const info = ROLES.find((r) => r.key === role)!
  const { greeting, date } = today()
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
      <div className="min-w-0">
        <p className="text-muted flex items-center gap-1.5 text-[13px]">
          <CalendarDays className="size-4" aria-hidden />
          {date}
        </p>
        <h1 className="mt-1 text-[28px] leading-[1.3] font-bold text-balance">
          {greeting} <span className="text-primary">{info.persona}</span>
        </h1>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13.5px]">
          <span className="bg-surface border-line inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold" data-tip="บทบาทที่ใช้อยู่ตอนนี้">
            <span className="size-2 rounded-full" style={{ background: `var(--lane-${role})` }} aria-hidden />
            {info.name}
          </span>
          <span className="text-muted">{ROLE_VIEWS[role].scope}</span>
        </p>
      </div>
      <SearchLauncher hint={searchHint(role)} />
    </header>
  )
}

// ── 2. the one thing to do next ────────────────────────────────────────────────────────────────

const KIND_ICON: Record<TaskDto["kind"], LucideIcon> = { recruit: ClipboardList, record: IdCard, upkeep: FileClock, change: ArrowLeftRight, work: ListChecks }

/** The navy hero: this role's next task and a button to it; beside it what comes after, or whom the work waits on. */
export async function Focus({ role }: { role: RoleKey }) {
  const { tasks, down } = await homeTasks()
  const view = ROLE_VIEWS[role]
  const mine = tasks.filter((t) => t.mine)
  const next = mine[0]
  const load = new Map<LaneKey, number>()
  for (const t of tasks) if (!t.mine) load.set(t.step.lane, (load.get(t.step.lane) ?? 0) + 1)
  // Only roles that may see other roles' queues are told whom the work waits on (outside agencies and the applicant are not).
  const others = view.seesOthersQueue ? [...load.entries()].sort((a, b) => b[1] - a[1]) : []
  const busiest = others[0]

  return (
    <section aria-label="งานถัดไปของคุณ" className={HERO}>
      <span aria-hidden className="orb -top-28 -left-20 size-96 opacity-60" style={{ background: "var(--accent)" }} />
      <span aria-hidden className="orb top-10 right-[-6rem] size-80 opacity-40" style={{ background: `var(--lane-${role})` }} />
      <span aria-hidden className="orb bg-lavender-300 -bottom-36 left-1/3 size-96 opacity-25" />

      <div className={HERO_GRID}>
        <div className="min-w-0">
          <p className="glass-dark border-glass-dark-edge inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold">
            <span className={next ? "bg-warn-dot size-2 animate-pulse rounded-full" : down ? "bg-danger-dot size-2 rounded-full" : "bg-ok-dot size-2 rounded-full"} aria-hidden />
            {next ? `งานถัดไปของคุณ · ${mine.length} งานรออยู่` : down ? "ยังอ่านรายการงานไม่ได้" : "ตอนนี้ไม่มีงานรอคุณ"}
          </p>
          {next ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold text-balance md:text-[26px]">{next.title}</h2>
              <p className="text-lavender-300 mt-2 text-[13.5px]">
                {next.positionTitle} · ทำที่หน้าจอ {next.screen}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href={next.href} variant="inverse" size="lg" className="group" tip={`ไปที่หน้าจอ ${next.screen} เพื่อทำงานนี้`}>
                  ทำต่อ
                  <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </LinkButton>
              </div>
            </>
          ) : down ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold text-balance md:text-[26px]">ติดต่อระบบหลังบ้านไม่ได้ในขณะนี้</h2>
              <p className="text-lavender-300 mt-2 text-[13.5px]">จึงยังบอกไม่ได้ว่ามีงานรอคุณหรือไม่ ลองโหลดหน้านี้ใหม่อีกครั้ง</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href="/" variant="inverse" size="lg">
                  <RotateCw className="size-[18px]" aria-hidden />
                  โหลดหน้าใหม่
                </LinkButton>
              </div>
            </>
          ) : busiest ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold text-balance md:text-[26px]">ขั้นตอนถัดไปรอ {laneName(busiest[0])}</h2>
              <p className="text-lavender-300 mt-2 text-[13.5px]">รออยู่ {busiest[1]} งาน ระบบจะแจ้งที่ปุ่มงานของฉันมุมขวาบนเมื่อถึงขั้นของคุณ</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href="/tasks" variant="inverse" size="lg" className="group" tip="ดูว่าแต่ละขั้นรอใครอยู่">
                  ดูงานที่รออยู่
                  <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </LinkButton>
              </div>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold md:text-[26px]">{tasks.length ? "ยังไม่ถึงขั้นของคุณ" : "ไม่มีงานค้างในระบบ"}</h2>
              <p className="text-lavender-300 mt-2 text-[13.5px]">{tasks.length ? "ระบบจะแจ้งที่ปุ่มงานของฉันมุมขวาบนเมื่อถึงขั้นของคุณ" : "เริ่มงานใหม่ได้จากทางลัดด้านล่าง"}</p>
            </>
          )}
        </div>

        <div className="min-w-0">
          {mine.length > 1 ? (
            <Queue rest={mine.slice(1)} total={mine.length} />
          ) : next && others.length ? (
            <Waiting lanes={others} />
          ) : !next && others.length > 1 ? (
            <Waiting lanes={others} />
          ) : (
            <Scope role={role} />
          )}
        </div>
      </div>
    </section>
  )
}

/** What comes after the next task: up to three more, each a link to its screen. */
function Queue({ rest, total }: { rest: TaskDto[]; total: number }) {
  return (
    <>
      <p className="text-lavender-300 mb-2.5 flex items-center justify-between gap-3 text-xs font-semibold">
        ถัดจากนี้
        <Link href="/tasks" className="hover:text-primary-fg rounded px-1 underline-offset-2 transition-colors hover:underline">
          ดูงานทั้งหมด {total} งาน ›
        </Link>
      </p>
      <ol className="flex flex-col gap-2">
        {rest.slice(0, 3).map((t) => {
          const Icon = KIND_ICON[t.kind]
          return (
            <li key={`${t.kind}-${t.caseNo}-${t.step.id}`}>
              <Link href={t.href} className="glass-dark border-glass-dark-edge hover:bg-glass-dark-hover group relative flex items-center gap-3 overflow-hidden rounded-card border px-3.5 py-2.5 transition-[background-color,translate] duration-300 ease-fluid hover:-translate-y-0.5">
                <span className="bg-glass-dark-edge grid size-9 shrink-0 place-items-center rounded-control">
                  <Icon className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[14px] leading-snug font-semibold">{t.title}</span>
                  <span className="text-lavender-300 block truncate text-xs">
                    {t.positionTitle} · {t.screen}
                  </span>
                </span>
                <ArrowRight className="text-lavender-300 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                <LinkPending className="[&>span]:bg-surface" />
              </Link>
            </li>
          )
        })}
      </ol>
    </>
  )
}

/** Whom the rest of the work waits on, the longest queue first. */
function Waiting({ lanes }: { lanes: [LaneKey, number][] }) {
  return (
    <Link href="/tasks" data-tip="เปิดหน้างานของฉัน เพื่อดูว่าแต่ละขั้นรอใคร" className="glass-dark border-glass-dark-edge hover:bg-glass-dark-hover group relative block overflow-hidden rounded-card border p-4 transition-colors">
      <p className="text-lavender-300 flex items-center gap-2 text-xs font-semibold">
        <Hourglass className="size-4" aria-hidden />
        งานที่รอผู้อื่นดำเนินการ
      </p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {lanes.slice(0, 4).map(([lane, n]) => (
          <li key={lane} className="flex items-center gap-2.5 text-[14px]">
            <span className="bg-surface grid size-4 shrink-0 place-items-center rounded-full" aria-hidden>
              <span className="size-2 rounded-full" style={{ background: `var(--lane-${lane})` }} />
            </span>
            <span className="min-w-0 flex-1 truncate">{laneName(lane)}</span>
            <span className="font-semibold tabular-nums">{n} งาน</span>
          </li>
        ))}
      </ul>
      <p className="text-lavender-300 mt-3 flex items-center gap-1 text-xs font-semibold">
        ดูว่าแต่ละขั้นรอใคร
        <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </p>
      <LinkPending className="[&>span]:bg-surface" />
    </Link>
  )
}

/** What this role's screen is for and which pages it has: for the roles that see only their own part. */
function Scope({ role }: { role: RoleKey }) {
  const info = ROLES.find((r) => r.key === role)!
  const view = ROLE_VIEWS[role]
  return (
    <div className="glass-dark border-glass-dark-edge rounded-card border p-4">
      <p className="text-lavender-300 flex items-center gap-2 text-xs font-semibold">
        <Eye className="size-4" aria-hidden />
        หน้าจอของ {info.name}
      </p>
      <p className="mt-2 text-[15px] font-semibold">{info.hint}</p>
      <p className="text-lavender-300 mt-3 text-xs">หน้าที่บทบาทนี้เปิดได้</p>
      <ul className="mt-1.5 flex flex-wrap gap-1.5">
        {view.pages
          .filter((p) => p !== "home")
          .map((p) => (
            <li key={p} className="bg-glass-dark-edge rounded-full px-2.5 py-0.5 text-xs">
              {PAGE_NAMES[p]}
            </li>
          ))}
      </ul>
    </div>
  )
}

const Glow = ({ className }: { className?: string }) => <span aria-hidden className={cn("bg-glass-dark-edge block animate-pulse rounded-control", className)} />

/** The hero's place and size while the tasks are on their way. */
export function FocusSkeleton() {
  return (
    <section role="status" aria-label="กำลังโหลดงานของคุณ" className={HERO}>
      <div className={HERO_GRID}>
        <div className="flex min-w-0 flex-col gap-4">
          <Glow className="h-7 w-52 rounded-full" />
          <Glow className="h-9 w-4/5" />
          <Glow className="h-4 w-1/2" />
          <Glow className="mt-2 h-11 w-32" />
        </div>
        <div className="hidden flex-col gap-2 lg:flex">
          <Glow className="h-[58px] rounded-card" />
          <Glow className="h-[58px] rounded-card" />
          <Glow className="h-[58px] rounded-card" />
        </div>
      </div>
    </section>
  )
}

// ── 3. the few things this role comes to start ─────────────────────────────────────────────────

export function Shortcuts({ role }: { role: RoleKey }) {
  const items = shortcutsFor(role)
  if (!items.length) return null
  return (
    <section aria-labelledby="home-shortcuts" className="flex flex-col gap-2.5">
      <h2 id="home-shortcuts" className="text-ink-2 text-[13px] font-semibold">
        ทางลัดของคุณ
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {items.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="glass border-glass-edge shadow-soft hover:shadow-raised hover:border-lavender-300 group relative flex h-full items-center gap-3.5 overflow-hidden rounded-card border p-3.5 transition-[translate,box-shadow,border-color] duration-300 ease-fluid hover:-translate-y-0.5 active:translate-y-0"
            >
              <span className="from-primary to-navy-700 text-primary-fg shadow-soft grid size-11 shrink-0 place-items-center rounded-control bg-linear-to-br">
                <s.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{s.title}</span>
                <span className="text-muted block truncate text-[12.5px]">{s.note}</span>
              </span>
              <span className="bg-info-bg text-primary group-hover:bg-primary group-hover:text-primary-fg grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-300">
                <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
              </span>
              <LinkPending />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

// ── 4. what the data says today, and what just happened ────────────────────────────────────────

const INSIGHT: Record<InsightKind, LucideIcon> = { idle: UserPlus, change: Replace, match: Sparkles, retire: CalendarClock, blocked: Lock }
const TONE: Record<Insight["tone"], string> = { warn: "bg-warn-bg text-warn", info: "bg-info-bg text-primary", neutral: "bg-surface-muted text-ink-2" }

/** "สิ่งที่ควรรู้วันนี้" beside the latest activity. The first sentence carries the page's one filled button. */
export async function Briefing({ role }: { role: RoleKey }) {
  const facts = await homeFacts(role)
  const insights = buildInsights(role, facts)
  const asOf = facts.recruiting?.asOf ?? facts.chart?.asOf ?? null
  // An event is a little taller than a sentence: one fewer of them keeps the two cards about the same height.
  const events = facts.recruiting?.activity.slice(0, Math.min(5, Math.max(3, insights.length - 1))) ?? []
  return (
    <div className={cn("grid items-stretch gap-4", facts.recruiting && "xl:grid-cols-[minmax(0,1fr)_390px]")}>
      <Card className="flex flex-col">
        <CardHeader
          title={
            <span className="flex items-center gap-2 text-[19px]">
              <Sparkles className="text-accent size-5" aria-hidden />
              สิ่งที่ควรรู้วันนี้
            </span>
          }
          subtitle="ระบบสรุปจากข้อมูลล่าสุดของส่วนที่คุณดูแล เรื่องที่ควรทำก่อนอยู่บนสุด"
          aside={asOf ? <span className="text-muted text-xs">ข้อมูล ณ {thDate(asOf)}</span> : null}
        />
        {insights.length ? (
          <ul className="divide-line mb-2 flex flex-col divide-y">
            {insights.map((i, at) => {
              const Icon = INSIGHT[i.kind]
              return (
                <li key={i.kind} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 py-3.5 first:pt-1">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-full", TONE[i.tone])}>
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1 basis-72">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] leading-[1.5] font-semibold">
                      {i.title}
                      {i.mock ? <MockTag tip={i.mock}>ข้อมูลสาธิต</MockTag> : null}
                    </span>
                    <span className="text-muted mt-0.5 block text-[13px] leading-[1.55]">{i.note}</span>
                  </span>
                  <LinkButton href={i.action.href} variant={at === 0 ? "primary" : "outline"} size="sm" className="group shrink-0">
                    {i.action.label}
                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </LinkButton>
                </li>
              )
            })}
          </ul>
        ) : facts.missing ? null : (
          <p className="text-ok mb-4 flex items-center gap-2 text-[14px] font-semibold">
            <CircleCheckBig className="size-5" aria-hidden />
            ไม่มีเรื่องที่ต้องจับตาในตอนนี้
          </p>
        )}
        {facts.missing ? (
          <p role="status" className="bg-sand text-warn mb-4 flex items-start gap-2 rounded-control px-3.5 py-2.5 text-[13px] font-medium">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {facts.missing === facts.asked ? "อ่านข้อมูลสำหรับสรุปไม่ได้ในขณะนี้ จึงยังไม่มีเรื่องที่แสดง ลองโหลดหน้านี้ใหม่อีกครั้ง" : "ข้อมูลบางส่วนอ่านไม่ได้ในขณะนี้ สรุปด้านบนจึงอาจยังไม่ครบ"}
          </p>
        ) : null}
        <p className="border-line text-muted mt-auto flex items-start gap-2 border-t pt-3.5 text-xs leading-[1.6]">
          <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          สรุปจากข้อมูลในระบบโดยตรงตามกติกาที่ตรวจสอบได้ กดปุ่มท้ายแต่ละเรื่องเพื่อเปิดดูข้อมูลที่มา
        </p>
      </Card>
      {facts.recruiting ? <ActivityFeed items={events} role={role} asOf={facts.recruiting.asOf} /> : null}
    </div>
  )
}

const Bone = ({ className }: { className?: string }) => <span aria-hidden className={cn("skeleton block", className)} />

export function BriefingSkeleton() {
  return (
    <div role="status" aria-label="กำลังสรุปข้อมูลของวันนี้" className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_390px]">
      <Card className="flex flex-col gap-5">
        <Bone className="h-6 w-52" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex items-center gap-4">
            <Bone className="size-10 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-4 w-3/5" />
              <Bone className="h-3 w-4/5" />
            </div>
            <Bone className="hidden h-8 w-28 rounded-control sm:block" />
          </div>
        ))}
      </Card>
      <Card className="hidden flex-col gap-5 xl:flex">
        <Bone className="h-6 w-36" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex gap-3">
            <Bone className="size-8 shrink-0 rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Bone className="h-3 w-24" />
              <Bone className="h-4 w-full" />
            </div>
          </div>
        ))}
      </Card>
    </div>
  )
}

// ── 5. every part of the system this role may open, with its latest figure ─────────────────────

interface Figure {
  value: string
  unit: string
  caption: string
  /** The figure split into its parts, drawn as one bar with its legend. */
  bar?: { n: number; tone: string; label: string }[]
}

const FILLED = "bg-lavender-300"
const RECRUITING = "bg-primary"
const READY = "bg-warn-dot"
const BLOCKED = "bg-faint"

/** The one number that says how a part of the system stands, from what the role's own pages show. */
function figureOf(key: string, f: HomeFacts): Figure | null {
  const t = f.chart?.totals
  if (key === "people" && t) return { value: num(t.filled), unit: "คน", caption: "ข้าราชการที่ครองตำแหน่งอยู่" }
  // the chart's figure, on its own card or on that of โครงสร้างและอัตรากำลัง (the SA's sheet, 21 Dec 2026)
  if ((key === "org" || key === "structure") && t)
    return {
      value: num(t.total),
      unit: "ตำแหน่ง",
      caption: "ตามกรอบอัตรากำลังข้าราชการ",
      bar: [
        { n: t.filled, tone: FILLED, label: "ครองอยู่" },
        { n: t.recruiting, tone: RECRUITING, label: "กำลังสรรหา" },
        { n: t.ready, tone: READY, label: "พร้อมสรรหา" },
        { n: t.blocked, tone: BLOCKED, label: "ยังสรรหาไม่ได้" },
      ],
    }
  if (key === "recruit" || key === "recruitment") {
    const r = f.recruiting?.totals
    if (r)
      return {
        value: num(r.recruiting),
        unit: "ตำแหน่ง",
        caption: `กำลังสรรหา จากอัตราว่าง ${r.vacant}`,
        bar: [
          { n: r.recruiting, tone: RECRUITING, label: "กำลังสรรหา" },
          { n: r.idle, tone: READY, label: "พร้อม ยังไม่เริ่ม" },
          { n: r.blocked, tone: BLOCKED, label: "ยังสรรหาไม่ได้" },
        ],
      }
    if (t) return { value: num(t.recruiting), unit: "ตำแหน่ง", caption: `กำลังสรรหา จากอัตราว่าง ${t.vacant}` }
  }
  if (key === "dashboard" && f.dash) return { value: num(f.dash.retiring.length), unit: "คน", caption: `ครบเกษียณภายใน พ.ศ. ${f.dash.retiringWithinBe}` }
  return null
}

/** The parts of a figure as one bar, and under it what each colour is and how many. */
function SplitBar({ bar }: { bar: NonNullable<Figure["bar"]> }) {
  const shown = bar.filter((p) => p.n > 0)
  if (!shown.length) return null
  return (
    <span className="relative flex flex-col gap-2">
      <span className="flex h-2 gap-0.5" aria-hidden>
        {shown.map((p) => (
          <span key={p.label} className={cn("grow-x min-w-1.5 basis-0 rounded-full", p.tone)} style={{ flexGrow: p.n }} />
        ))}
      </span>
      <span className="text-muted flex flex-wrap gap-x-3 gap-y-1 text-xs">
        {shown.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", p.tone)} aria-hidden />
            {p.label} <b className="text-ink-2 font-semibold tabular-nums">{num(p.n)}</b>
          </span>
        ))}
      </span>
    </span>
  )
}

const CARD = "bg-surface border-line shadow-soft rounded-card relative flex h-full flex-col gap-3.5 overflow-hidden border p-5"
const CHIP = "border-line text-ink-2 hover:border-accent hover:bg-selected/60 hover:text-primary relative inline-flex h-8 items-center overflow-hidden rounded-full border px-3 text-[13px] font-medium transition-colors"

/** Head of a module card: its icon, its name, and its figure (or, without one, the line that says what it is for). */
function ModuleFace({ entry, figure }: { entry: NavEntry; figure: Figure | null }) {
  return (
    <>
      <entry.icon className="text-primary/[0.04] pointer-events-none absolute -top-3 -right-5 size-28" aria-hidden />
      <span className="relative flex items-center gap-3">
        <span className="from-primary to-navy-700 text-primary-fg shadow-soft grid size-11 shrink-0 place-items-center rounded-control bg-linear-to-br">
          <entry.icon className="size-5" aria-hidden />
        </span>
        <span className="text-[17px] leading-tight font-bold">{entry.label}</span>
      </span>
      {figure ? (
        <span className="relative flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-primary text-[30px] leading-none font-bold tabular-nums">{figure.value}</span>
          <span className="text-[14px] font-semibold">{figure.unit}</span>
          <span className="text-muted ml-1 text-[13px]">{figure.caption}</span>
        </span>
      ) : (
        <span className="text-ink-2 relative text-[13.5px] leading-relaxed">{entry.hint}</span>
      )}
      {figure?.bar ? <SplitBar bar={figure.bar} /> : null}
    </>
  )
}

/**
 * The directory: one card per menu of this role, with the figure that says how that part stands and a link to
 * every page under it. It is read from the same list as the top bar's menus, so the two never disagree.
 */
export async function Modules({ role }: { role: RoleKey }) {
  const facts = await homeFacts(role)
  // a module none of whose systems is built yet has no card here; the side menu lists it, greyed out. "งานของฉัน" and
  // System are in the top bar, not in the menus, so they have no card either.
  const entries = menuFor(role).filter((e) => (e.kind === "group" ? pagesIn(e).length > 0 : e.page !== "home"))
  if (!entries.length) return null
  return (
    <section aria-labelledby="home-modules" className="flex flex-col gap-3.5">
      <div>
        <h2 id="home-modules" className="text-[19px]">
          ระบบงานของคุณ
        </h2>
        <p className="text-muted mt-0.5 text-[13.5px]">ทุกหน้าที่บทบาทนี้เปิดได้ พร้อมตัวเลขล่าสุดของแต่ละส่วน</p>
      </div>
      <ul className={cn("grid gap-4 md:grid-cols-2", entries.length === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4")}>
        {entries.map((e) => {
          const figure = figureOf(e.kind === "group" ? e.id : e.page, facts)
          return (
            <li key={e.kind === "group" ? e.id : e.href}>
              {e.kind === "group" ? (
                <div className={CARD}>
                  <ModuleFace entry={e} figure={figure} />
                  <ul className="relative flex flex-wrap gap-1.5">
                    {pagesIn(e).map((c: NavLeaf) => (
                      <li key={c.href}>
                        <Link href={c.href} data-tip={c.hint} className={CHIP}>
                          {c.label}
                          <LinkPending className="inset-x-2" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <Link href={e.href} className={cn(CARD, "group hover:shadow-raised hover:border-lavender-300 transition-[translate,box-shadow,border-color] duration-300 ease-fluid hover:-translate-y-0.5 active:translate-y-0")}>
                  <ModuleFace entry={e} figure={figure} />
                  {figure ? <span className="text-ink-2 relative text-[13px] leading-relaxed">{e.hint}</span> : null}
                  <span className="text-primary relative mt-auto flex items-center justify-between gap-2 pt-1 text-[13.5px] font-semibold">
                    เปิด{e.label}
                    <span className="bg-info-bg group-hover:bg-primary group-hover:text-primary-fg grid size-7 place-items-center rounded-full transition-colors duration-300">
                      <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  </span>
                  <LinkPending />
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function ModulesSkeleton() {
  return (
    <div role="status" aria-label="กำลังโหลดตัวเลขของแต่ละส่วน" className="flex flex-col gap-3.5">
      <Bone className="h-6 w-40" />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <Bone className="size-11 shrink-0 rounded-control" />
              <Bone className="h-5 w-32" />
            </div>
            <Bone className="h-8 w-24" />
            <Bone className="h-2 w-full rounded-full" />
            <div className="flex gap-1.5">
              <Bone className="h-8 w-24 rounded-full" />
              <Bone className="h-8 w-28 rounded-full" />
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
