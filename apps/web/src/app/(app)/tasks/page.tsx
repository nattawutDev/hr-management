import { type PositionDto, ROLES, type TaskDto } from "@mofhr/contracts"
import { ChevronRight, FileUp, MonitorSmartphone } from "lucide-react"
import Link from "next/link"
import { ROLE_VIEWS } from "@/features/shell/role-views"
import { TaskList } from "@/features/recruitment/task-row"
import { api, currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"

export default async function TasksPage() {
  const [role, tasks]: [Awaited<ReturnType<typeof currentRole>>, TaskDto[]] = await Promise.all([currentRole(), allTasks()])
  // The unit's work begins before any case exists: it reports a vacant post and attaches the two papers (box A01).
  // The reviewers asked to see that step among the unit's work (10 Dec 2569), so it stands here beside what waits.
  const mayStart = role === "div" || role === "hr"
  const ready = mayStart ? (await api<PositionDto[]>("/org/positions").catch(() => [] as PositionDto[])).filter((p) => p.vacancy === "ready").length : 0
  const info = ROLES.find((r) => r.key === role)!
  const mine = tasks.filter((t) => t.mine)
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
      {mayStart ? (
        <Card>
          <CardHeader title="งานที่คุณเริ่มได้" subtitle="งานที่ยังไม่มีในรายการข้างบน เพราะเริ่มจากคุณ" />
          <ul className="divide-line flex flex-col divide-y">
            <li>
              <Link href="/recruitment/cases/new" className="group hover:bg-selected relative -mx-3 flex items-start gap-3 rounded-control px-3 py-3 transition-colors">
                <span className="bg-info-bg text-primary mt-0.5 grid size-9 shrink-0 place-items-center rounded-control">
                  <FileUp className="size-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14.5px] leading-[1.5] font-semibold">แจ้งตำแหน่งว่าง และแนบหนังสือแจ้งตำแหน่งว่างกับรายงานตำแหน่งว่าง</span>
                  <span className="text-muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px]">
                    <span>{ready ? `ตำแหน่งว่างที่พร้อมสรรหา ${ready} ตำแหน่ง` : "ตอนนี้ไม่มีตำแหน่งว่างที่พร้อมสรรหา"}</span>
                    <span className="inline-flex items-center gap-1" data-tip="หน้าจอที่ใช้ทำงานนี้">
                      <MonitorSmartphone className="size-3.5" aria-hidden />
                      ทำที่หน้าจอ แจ้งตำแหน่งว่างและเริ่มสรรหา
                    </span>
                  </span>
                </span>
                <span className="text-primary mt-1 flex shrink-0 items-center gap-0.5 text-[13px] font-semibold whitespace-nowrap">
                  ไปทำงานนี้
                  <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </Link>
            </li>
          </ul>
        </Card>
      ) : null}
      {ROLE_VIEWS[role].seesOthersQueue ? (
      <Card>
        <CardHeader title={`รอผู้รับผิดชอบอื่น ${others.length} งาน`} subtitle="เปิดดูได้ แต่ดำเนินการแทนไม่ได้ ระบบแจ้งผู้รับผิดชอบแต่ละงานให้แล้ว" />
        {groups.length ? (
          <div className="flex flex-col gap-5">
            {groups.map((g) => (
              <section key={g.name} aria-label={g.name}>
                <div className="bg-surface-muted/70 mb-1 flex flex-wrap items-center gap-2 rounded-control px-3 py-2 text-[13px]">
                  <LaneTag lane={g.list[0]!.step.lane} name={g.name} />
                  <span className="text-muted">· {g.list.length} งาน</span>
                </div>
                <TaskList tasks={g.list} muted empty="ไม่มี" />
              </section>
            ))}
          </div>
        ) : (
          <p className="text-muted text-[13px]">ไม่มี</p>
        )}
      </Card>
      ) : (
        <p className="text-muted text-xs">{ROLE_VIEWS[role].scope}</p>
      )}
    </>
  )
}
