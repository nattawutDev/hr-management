import { type PositionDto, ROLES, type RoleKey, type TaskDto, type WorkSystemDto } from "@mofhr/contracts"
import { ChevronDown, ChevronRight, FilePlus2, FileUp, type LucideIcon, MonitorSmartphone } from "lucide-react"
import Link from "next/link"
import { ROLE_VIEWS, mayOpen } from "@/features/shell/role-views"
import { TaskList } from "@/features/recruitment/task-row"
import { api, currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"

/**
 * Work a role starts in a system its menu does not list (the sheet "Side Bar" of 22 Dec 2026 against the flows' own
 * starters): it begins here, so the flow can start; a system in the role's menu starts from its own page.
 */
const STARTS: Partial<Record<RoleKey, [system: string, kind: string][]>> = {
  div: [["discipline", "case"], ["exit", "perf"]],
  emp: [["pay", "claim"], ["pay", "defer"], ["hipps", "leave"]],
}

interface Start {
  href: string
  title: string
  note: string
  screen: string
  icon: LucideIcon
}

async function startsOf(role: RoleKey): Promise<Start[]> {
  const out: Start[] = []
  if (mayOpen(role, "/recruitment/cases/new")) {
    const ready = (await api<PositionDto[]>("/org/positions").catch(() => [] as PositionDto[])).filter((p) => p.vacancy === "ready").length
    out.push({
      href: "/recruitment/cases/new", title: "แจ้งตำแหน่งว่าง และแนบหนังสือแจ้งตำแหน่งว่างกับรายงานตำแหน่งว่าง",
      note: ready ? `ตำแหน่งว่างที่พร้อมสรรหา ${ready} ตำแหน่ง` : "ตอนนี้ไม่มีตำแหน่งว่างที่พร้อมสรรหา", screen: "แจ้งตำแหน่งว่างและเริ่มสรรหา", icon: FileUp,
    })
  }
  // the owner of a record asks for a change to it (M1B box 03)
  if (role === "cand") out.push({ href: "/upkeep/new/edit", title: "ขอแก้ไขข้อมูลส่วนตัวในทะเบียนประวัติ", note: "แจ้งรายการที่เปลี่ยน พร้อมแนบหลักฐาน", screen: "ปรับปรุงทะเบียนประวัติ", icon: FilePlus2 })
  const mine = STARTS[role] ?? []
  const systems = await Promise.all([...new Set(mine.map(([s]) => s))].map((s) => api<WorkSystemDto>(`/work/${s}`).catch(() => null)))
  for (const [system, kind] of mine) {
    const s = systems.find((x) => x?.key === system)
    const k = s?.kinds.find((x) => x.key === kind)
    if (s && k?.canStart) out.push({ href: `/work/${system}/new/${kind}`, title: k.verb, note: k.hint, screen: s.name, icon: FilePlus2 })
  }
  return out
}

export default async function TasksPage() {
  const [role, tasks]: [Awaited<ReturnType<typeof currentRole>>, TaskDto[]] = await Promise.all([currentRole(), allTasks()])
  // The unit's work begins before any case exists: it reports a vacant post and attaches the two papers (box A01).
  // The reviewers asked to see that step among the unit's work (10 Dec 2569), so it stands here beside what waits.
  const starts = await startsOf(role)
  const info = ROLES.find((r) => r.key === role)!
  // the role's own steps: past their limit first, then close to it, the rest in the order they came
  const urgency = (t: TaskDto) => (t.due?.state === "late" ? 0 : t.due && t.due.state !== "ok" ? 1 : 2)
  const mine = tasks.filter((t) => t.mine).toSorted((a, b) => urgency(a) - urgency(b))
  const others = tasks.filter((t) => !t.mine)
  // a step past its time limit is said in the heading, so it is seen before the list is read
  const late = mine.filter((t) => t.due?.state === "late").length
  // The other roles' waiting steps, one group per role: who the work waits on, readable but not actionable here.
  const groups = [...Map.groupBy(others, (t) => t.step.laneName)].map(([name, list]) => ({ lane: list[0]!.step.lane, name, list }))
  return (
    <>
      <PageHeader crumbs={[{ label: "งานของฉัน" }]} title="งานของฉัน" meta={<span>{info.name}</span>} />
      <Card className="border-lavender-300">
        <CardHeader title={`รอคุณ ${mine.length} งาน${late ? ` · เกินกำหนด ${late} งาน` : ""}`} subtitle="แต่ละแถวบอกงานที่ต้องทำ และหน้าจอที่ใช้ทำ คลิกแถวเพื่อไปที่หน้าจอนั้น" />
        <TaskList tasks={mine} empty={ROLE_VIEWS[role].seesOthersQueue ? "ไม่มีขั้นตอนที่รอบทบาทนี้ ดูด้านล่างว่างานรอใครอยู่" : "ไม่มีขั้นตอนที่รอคุณ ระบบจะแสดงที่นี่และที่ปุ่มงานของฉันมุมขวาบนเมื่อถึงขั้นของคุณ"} />
      </Card>
      {starts.length ? (
        <Card>
          <CardHeader title="งานที่คุณเริ่มได้" subtitle="งานที่ยังไม่มีในรายการข้างบน เพราะเริ่มจากคุณ" />
          <ul className="divide-line flex flex-col divide-y">
            {starts.map((x) => (
              <li key={x.href}>
                <Link href={x.href} className="group hover:bg-selected relative -mx-3 flex items-start gap-3 rounded-control px-3 py-3 transition-colors">
                  <span className="bg-info-bg text-primary mt-0.5 grid size-9 shrink-0 place-items-center rounded-control">
                    <x.icon className="size-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] leading-[1.5] font-semibold">{x.title}</span>
                    <span className="text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">
                      <span>{x.note}</span>
                      <span className="inline-flex items-center gap-1" data-tip="หน้าจอที่ใช้ทำงานนี้">
                        <MonitorSmartphone className="size-3.5" aria-hidden />
                        ทำที่หน้าจอ {x.screen}
                      </span>
                    </span>
                  </span>
                  <span className="text-primary mt-1 flex shrink-0 items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap">
                    ไปทำงานนี้
                    <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {ROLE_VIEWS[role].seesOthersQueue ? (
      <Card>
        {groups.length ? (
          // folded: the viewer cannot act on these; the heading keeps the total and each role's count in sight
          <details className="group">
            <summary className="flex cursor-pointer list-none items-start gap-3 rounded-control [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <h2 className="text-[17px]">รอผู้รับผิดชอบอื่น {others.length} งาน</h2>
                <span className="text-muted mt-0.5 block text-[13px]">เปิดดูได้ แต่ดำเนินการแทนไม่ได้ ระบบแจ้งผู้รับผิดชอบแต่ละงานให้แล้ว</span>
                <span className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
                  {groups.map((g) => (
                    <span key={g.name} className="inline-flex items-center gap-1.5 text-[13px]">
                      <LaneTag lane={g.lane} name={g.name} />
                      <span className="text-muted tabular-nums">{g.list.length}</span>
                    </span>
                  ))}
                </span>
              </span>
              <span className="text-primary flex shrink-0 items-center gap-1 text-[13px] font-semibold">
                <span className="group-open:hidden">ดูรายการ</span>
                <span className="hidden group-open:inline">ซ่อนรายการ</span>
                <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
              </span>
            </summary>
            <div className="mt-4 flex flex-col gap-5">
              {groups.map((g) => (
                <section key={g.name} aria-label={g.name}>
                  <div className="bg-surface-muted/70 mb-1 flex flex-wrap items-center gap-2 rounded-control px-3 py-2 text-[13px]">
                    <LaneTag lane={g.lane} name={g.name} />
                    <span className="text-muted">· {g.list.length} งาน</span>
                  </div>
                  <TaskList tasks={g.list} muted empty="ไม่มี" />
                </section>
              ))}
            </div>
          </details>
        ) : (
          <CardHeader title="รอผู้รับผิดชอบอื่น 0 งาน" subtitle="ไม่มี" />
        )}
      </Card>
      ) : (
        <p className="text-muted text-xs">{ROLE_VIEWS[role].scope}</p>
      )}
    </>
  )
}
