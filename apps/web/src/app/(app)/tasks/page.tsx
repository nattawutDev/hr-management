import { ROLES, type TaskDto } from "@mofhr/contracts"
import { Repeat2 } from "lucide-react"
import { switchRoleTo } from "@/features/recruitment/actions"
import { ROLE_VIEWS } from "@/features/shell/role-views"
import { TaskList } from "@/features/recruitment/task-row"
import { api, currentRole } from "@/shared/lib/api"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

export default async function TasksPage() {
  const [role, tasks] = await Promise.all([currentRole(), api<TaskDto[]>("/recruitment/tasks")])
  const info = ROLES.find((r) => r.key === role)!
  const mine = tasks.filter((t) => t.mine)
  const others = tasks.filter((t) => !t.mine)
  // The other roles' waiting steps, one group per role, each with a way to become that role. [mock]
  const groups = [...Map.groupBy(others, (t) => t.step.lane)].map(([lane, list]) => ({ lane, name: list[0]!.step.laneName, list }))
  return (
    <>
      <PageHeader crumbs={[{ label: "งานของฉัน" }]} title="งานของฉัน" meta={<span>{info.name}</span>} />
      <Card className="border-lavender-300">
        <CardHeader title={`รอคุณ ${mine.length} รายการ`} subtitle="คลิกแถวเพื่อเปิดงานและดำเนินการ" />
        <TaskList tasks={mine} empty={ROLE_VIEWS[role].seesOthersQueue ? "ไม่มีขั้นตอนที่รอบทบาทนี้ ดูด้านล่างว่างานรอใครอยู่" : "ไม่มีขั้นตอนที่รอคุณ ระบบจะแสดงที่นี่และที่กระดิ่งเมื่อถึงขั้นของคุณ"} />
      </Card>
      {ROLE_VIEWS[role].seesOthersQueue ? (
      <Card>
        <CardHeader title={`รอผู้รับผิดชอบอื่น ${others.length} รายการ`} subtitle="เปิดดูได้ แต่ดำเนินการแทนไม่ได้ สลับบทบาทเพื่อเดินงานต่อ" aside={<MockTag>สลับบทบาทเพื่อสาธิต</MockTag>} />
        {groups.length ? (
          <div className="flex flex-col gap-5">
            {groups.map((g) => (
              <section key={g.lane} aria-label={g.name}>
                <div className="bg-surface-muted/70 mb-1 flex flex-wrap items-center justify-between gap-2 rounded-control px-3 py-2">
                  <span className="flex items-center gap-2 text-[13px]">
                    <LaneTag lane={g.list[0]!.step.lane} name={g.name} />
                    <span className="text-muted">· {g.list.length} งาน</span>
                  </span>
                  <form action={switchRoleTo.bind(null, g.lane)}>
                    <SubmitButton variant="outline" size="sm" pendingLabel="กำลังสลับ…">
                      <Repeat2 className="size-4" aria-hidden />
                      สลับเป็นบทบาทนี้
                    </SubmitButton>
                  </form>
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
