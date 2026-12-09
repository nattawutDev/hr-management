import { type CaseSummaryDto, type DashboardDto, type OrgChartDto, ROLES, type RoleKey, type TaskDto, laneName } from "@mofhr/contracts"
import { ArrowRight, BriefcaseBusiness, CalendarClock, ChartPie, ClipboardList, Eye, IdCard, ListTodo, Network, UserCheck, Users } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { TaskList } from "@/features/recruitment/task-row"
import { PAGE_NAMES, ROLE_VIEWS, can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

/**
 * Home differs by role. Every role gets one clear next step first (the hero). Beside it: the office's staff
 * see the path of the work, the head of the agency sees the numbers, outside agencies and the applicant see
 * what this screen is for and what they can see. Only the office's staff get the row of figures.
 */
export default async function HomePage() {
  const role = await currentRole()
  const view = ROLE_VIEWS[role]
  const info = ROLES.find((r) => r.key === role)!
  const staff = view.space === "staff"
  const exec = view.space === "exec"
  const [tasks, chart, cases, dash] = await Promise.all([
    api<TaskDto[]>("/recruitment/tasks"),
    staff ? api<OrgChartDto>("/org/chart") : null,
    staff ? api<CaseSummaryDto[]>("/recruitment/cases") : null,
    exec ? api<DashboardDto>("/insight/dashboard") : null,
  ])
  const mine = tasks.filter((t) => t.mine)

  const load = new Map<string, number>()
  for (const t of tasks) if (!t.mine) load.set(t.step.lane, (load.get(t.step.lane) ?? 0) + 1)
  const busiest = [...load.entries()].sort((a, b) => b[1] - a[1])[0]

  let aside: ReactNode
  if (staff && chart && cases) {
    const open = cases.filter((c) => c.status === "open")
    aside = (
      <Tiles
        caption="เส้นทางของงาน ตั้งแต่ตำแหน่งว่างจนมีทะเบียนประวัติ"
        tiles={[
          { href: "/org", title: "เห็นตำแหน่งว่าง", note: `ผังองค์กร · ว่าง ${chart.totals.vacant} ตำแหน่ง`, icon: <Network />, ok: can(role, "org") },
          { href: "/recruitment", title: "เลือกช่องทางสรรหา", note: "คัดสรร · บัญชี · แข่งขัน · คัดเลือกพิเศษ · รับโอน", icon: <BriefcaseBusiness />, ok: can(role, "recruitment") },
          { href: open[0] ? `/recruitment/${open[0].no}` : "/recruitment", title: "สั่งบรรจุ", note: "ตำแหน่งเปลี่ยนเป็นมีผู้ครอง", icon: <UserCheck />, ok: can(role, "case") },
          { href: "/people", title: "ทะเบียนประวัติ", note: "โปรไฟล์ของคนที่บรรจุ", icon: <IdCard />, ok: can(role, "people") },
        ]}
        numbered
      />
    )
  } else if (exec && dash) {
    aside = (
      <Tiles
        caption="ภาพรวมวันนี้"
        tiles={[
          { href: "/insight/dashboard", title: `${dash.people} คน`, note: "อัตรากำลังที่ครองอยู่", icon: <Users />, ok: true },
          { href: "/org", title: `${dash.vacant} ตำแหน่ง`, note: "ตำแหน่งว่าง", icon: <Network />, ok: true },
          { href: "/recruitment/cases", title: `${dash.openCases} งาน`, note: "งานสรรหาที่เปิดอยู่", icon: <ClipboardList />, ok: true },
          { href: "/insight/dashboard", title: `${dash.retiring.length} คน`, note: `ครบเกษียณภายใน พ.ศ. ${dash.retiringWithinBe}`, icon: <CalendarClock />, ok: true },
        ]}
      />
    )
  } else {
    aside = (
      <div className="glass-dark border-glass-dark-edge rounded-card border p-4">
        <p className="text-lavender-300 flex items-center gap-2 text-xs font-semibold">
          <Eye className="size-4" aria-hidden />
          หน้าจอของ {info.name}
        </p>
        <p className="mt-2 font-semibold">{info.hint}</p>
        <p className="text-lavender-300 mt-1 text-[13px]">{view.scope}</p>
        <ul className="mt-3 flex flex-wrap gap-1.5">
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

  return (
    <>
      <PageHeader crumbs={[{ label: "หน้าหลัก" }]} title={`สวัสดี ${info.persona}`} meta={<><span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: `var(--lane-${role})` }} aria-hidden />{info.name}</span><span className="text-muted">{view.scope}</span></>} />

      <Hero role={role} mine={mine} busiest={busiest} aside={aside} />

      {staff && chart && cases ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="งานที่รอคุณ" value={mine.length} icon={<ListTodo />} href="/tasks" tip="ขั้นตอนที่ถึงคิวบทบาทของคุณ · คลิกเพื่อดูทั้งหมด">
            {mine.length ? <Pill tone="warn">ต้องดำเนินการ</Pill> : <Pill tone="ok">ไม่มีงานค้าง</Pill>}
          </StatCard>
          <StatCard label="งานสรรหาที่เปิดอยู่" value={cases.filter((c) => c.status === "open").length} icon={<ClipboardList />} href={can(role, "recruitment") ? "/recruitment/cases" : undefined} caption={`ทั้งหมด ${cases.length} งาน`} tip="งานสรรหาที่ยังเดินอยู่ตาม flow ของ SA" />
          <StatCard label="ตำแหน่งว่าง" value={chart.totals.vacant} icon={<Network />} href={can(role, "org") ? "/org" : undefined} caption={`จาก ${chart.totals.total} ตำแหน่ง`} tip="ตำแหน่งตามกรอบอัตรากำลังที่ยังไม่มีผู้ครอง · คลิกเพื่อดูในผังองค์กร" />
          <StatCard label="บุคลากร" value={chart.totals.filled} icon={<Users />} href={can(role, "people") ? "/people" : undefined} caption="คนครองตำแหน่ง" tip="บุคลากรที่ครองตำแหน่งอยู่ · คลิกเพื่อเปิดทะเบียนประวัติ" />
        </div>
      ) : null}

      <Card>
        <CardHeader title="งานที่รอคุณ" subtitle={`ขั้นตอนที่ผู้รับผิดชอบคือ ${info.name} · คลิกแถวเพื่อเปิดงาน`} aside={<Link href="/tasks" className="text-primary hover:bg-selected rounded-full px-2 py-1 text-[13px] font-semibold transition-colors">ดูงานทั้งหมด ›</Link>} />
        <TaskList tasks={mine} empty="ตอนนี้ไม่มีขั้นตอนที่รอบทบาทนี้ ระบบจะแสดงที่นี่และที่กระดิ่งเมื่อถึงขั้นของคุณ" />
      </Card>

      {exec ? (
        <LinkButton href="/insight/dashboard" variant="outline" className="self-start">
          <ChartPie className="size-4" aria-hidden />
          เปิดภาพรวมผู้บริหาร
        </LinkButton>
      ) : null}
    </>
  )
}

/** The navy hero: the next step for this role, or which role the flow waits on. `aside` differs by role. */
function Hero({ role, mine, busiest, aside }: { role: RoleKey; mine: TaskDto[]; busiest: [string, number] | undefined; aside: ReactNode }) {
  const next = mine[0]
  // Only roles that may see other roles' queues are told whom the work waits on (outside agencies and the applicant are not).
  const other = busiest && ROLE_VIEWS[role].seesOthersQueue ? laneName(busiest[0] as TaskDto["step"]["lane"]) : null
  return (
    <section className="text-primary-fg shadow-float rounded-hero relative isolate overflow-hidden bg-[linear-gradient(135deg,var(--navy-900)_0%,var(--navy-800)_55%,var(--navy-700)_100%)]">
      <span aria-hidden className="orb -top-28 -left-20 size-96 opacity-60" style={{ background: "var(--accent)" }} />
      <span aria-hidden className="orb top-10 right-[-6rem] size-80 opacity-40" style={{ background: `var(--lane-${role})` }} />
      <span aria-hidden className="orb bg-lavender-300 -bottom-36 left-1/3 size-96 opacity-25" />

      <div className="relative grid gap-8 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] lg:items-center">
        <div className="min-w-0">
          <p className="glass-dark border-glass-dark-edge inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold">
            <span className={next ? "bg-warn-dot size-2 animate-pulse rounded-full" : "bg-ok-dot size-2 rounded-full"} aria-hidden />
            {next ? `งานถัดไปของคุณ · ${mine.length} งานรออยู่` : "ตอนนี้ไม่มีงานรอคุณ"}
          </p>
          {next ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold text-balance md:text-[26px]">
                <span className="flow-text" dangerouslySetInnerHTML={{ __html: next.step.text }} />
              </h2>
              <p className="text-lavender-300 mt-2 text-[13px]">
                <span className="font-mono font-semibold">{next.step.id}</span> · งานสรรหา {next.caseNo} · {next.positionTitle}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href={`/recruitment/${next.caseNo}`} variant="inverse" size="lg" className="group" tip={`เปิดงานสรรหา ${next.caseNo} ที่ขั้น ${next.step.id} เพื่อดำเนินการ`}>
                  ทำต่อ
                  <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </LinkButton>
                {mine.length > 1 ? (
                  <Link href="/tasks" className="glass-dark border-glass-dark-edge hover:bg-glass-dark-hover inline-flex h-11 items-center rounded-control border px-4 text-[14px] font-semibold transition-colors">
                    ดูอีก {mine.length - 1} งาน
                  </Link>
                ) : null}
              </div>
            </>
          ) : busiest && other ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold text-balance md:text-[26px]">ขั้นตอนถัดไปรอ {other}</h2>
              <p className="text-lavender-300 mt-2 text-[13px]">รออยู่ {busiest[1]} งาน ระบบจะแจ้งเมื่อถึงขั้นของคุณ</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <LinkButton href="/tasks" variant="inverse" size="lg" className="group" tip="ดูว่าแต่ละขั้นรอใครอยู่">
                  ดูงานที่รออยู่
                  <ArrowRight className="size-[18px] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </LinkButton>
              </div>
            </>
          ) : busiest ? (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold md:text-[26px]">ยังไม่ถึงขั้นของคุณ</h2>
              <p className="text-lavender-300 mt-2 text-[13px]">ระบบจะแจ้งที่กระดิ่งและหน้างานของฉันเมื่อถึงขั้นของคุณ</p>
            </>
          ) : (
            <>
              <h2 className="mt-4 text-[22px] leading-[1.45] font-bold md:text-[26px]">ไม่มีงานสรรหาค้างอยู่</h2>
              <p className="text-lavender-300 mt-2 text-[13px]">เริ่มงานสรรหาใหม่ได้จากตำแหน่งว่างในผังองค์กร</p>
            </>
          )}
        </div>
        <div className="min-w-0">{aside}</div>
      </div>
    </section>
  )
}

/** Frosted tiles on the hero: links, each with an icon, a title and a line under it. */
function Tiles({ caption, tiles, numbered }: { caption: string; tiles: { href: string; title: string; note: string; icon: ReactNode; ok: boolean }[]; numbered?: boolean }) {
  return (
    <>
      <p className="text-lavender-300 mb-2.5 text-xs font-semibold">{caption}</p>
      <ol className="grid gap-2.5 sm:grid-cols-2">
        {tiles.map((s, i) => {
          const face = (
            <>
              <span className="bg-glass-dark-edge relative grid size-10 shrink-0 place-items-center rounded-control [&>svg]:size-5">
                {s.icon}
                {numbered ? <span className="bg-surface text-primary absolute -top-1.5 -left-1.5 grid size-5 place-items-center rounded-full text-[11px] font-bold">{i + 1}</span> : null}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{s.title}</span>
                <span className="text-lavender-300 block truncate text-xs">{s.note}</span>
              </span>
            </>
          )
          return (
            <li key={s.note}>
              {s.ok ? (
                <Link href={s.href} className="glass-dark border-glass-dark-edge hover:bg-glass-dark-hover group relative flex h-full items-center gap-3 overflow-hidden rounded-card border p-3.5 transition-[background-color,translate] duration-300 ease-fluid hover:-translate-y-0.5">
                  {face}
                  <ArrowRight className="text-lavender-300 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  <LinkPending className="[&>span]:bg-surface" />
                </Link>
              ) : (
                <div className="glass-dark border-glass-dark-edge flex h-full items-center gap-3 rounded-card border p-3.5 opacity-70">{face}</div>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
