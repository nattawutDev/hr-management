import { ROLES, type TaskDto } from "@mofhr/contracts"
import { ROLE_VIEWS } from "@/features/shell/role-views"
import { TaskList } from "@/features/recruitment/task-row"
import { currentRole } from "@/shared/lib/api"
import { allTasks } from "@/shared/lib/tasks"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"

export default async function TasksPage() {
  const [role, tasks]: [Awaited<ReturnType<typeof currentRole>>, TaskDto[]] = await Promise.all([currentRole(), allTasks()])
  const info = ROLES.find((r) => r.key === role)!
  const mine = tasks.filter((t) => t.mine)
  const others = tasks.filter((t) => !t.mine)
  // The other roles' waiting steps, one group per role: who the work waits on, readable but not actionable here.
  const groups = [...Map.groupBy(others, (t) => t.step.laneName)].map(([name, list]) => ({ lane: list[0]!.step.lane, name, list }))
  return (
    <>
      <PageHeader crumbs={[{ label: "งานของฉัน" }]} title="งานของฉัน" meta={<span>{info.name}</span>} />
      <Card className="border-lavender-300">
        <CardHeader title={`รอคุณ ${mine.length} งาน`} subtitle="แต่ละแถวบอกงานที่ต้องทำ และหน้าจอที่ใช้ทำ คลิกแถวเพื่อไปที่หน้าจอนั้น" />
        <TaskList tasks={mine} empty={ROLE_VIEWS[role].seesOthersQueue ? "ไม่มีขั้นตอนที่รอบทบาทนี้ ดูด้านล่างว่างานรอใครอยู่" : "ไม่มีขั้นตอนที่รอคุณ ระบบจะแสดงที่นี่และที่กระดิ่งเมื่อถึงขั้นของคุณ"} />
      </Card>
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
