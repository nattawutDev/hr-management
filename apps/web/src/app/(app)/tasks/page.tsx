import { ROLES, type TaskDto } from "@mofhr/contracts"
import Link from "next/link"
import { api, currentRole } from "@/shared/lib/api"
import { Card, CardHeader } from "@/shared/ui/card"
import { BoxChip, LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"

function TaskList({ tasks, empty }: { tasks: TaskDto[]; empty: string }) {
  if (!tasks.length) return <p className="text-muted text-[13px]">{empty}</p>
  return (
    <ul className="divide-line divide-y">
      {tasks.map((t) => (
        <li key={`${t.caseNo}-${t.step.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
          <BoxChip id={t.step.id} />
          <span className="flow-text min-w-[240px] flex-1 font-medium" dangerouslySetInnerHTML={{ __html: t.step.text }} />
          <span className="text-muted text-[13px]">{t.positionTitle}</span>
          <LaneTag lane={t.step.lane} name={t.step.laneName} />
          <Link href={`/recruitment/${t.caseNo}`} className="text-primary font-semibold underline-offset-2 hover:underline">เปิดงาน {t.caseNo} ›</Link>
        </li>
      ))}
    </ul>
  )
}

export default async function TasksPage() {
  const [role, tasks] = await Promise.all([currentRole(), api<TaskDto[]>("/recruitment/tasks")])
  const info = ROLES.find((r) => r.key === role)!
  return (
    <>
      <PageHeader crumbs={[{ label: "งานของฉัน" }]} title="งานของฉัน" meta={<span>{info.name}</span>} />
      <Card>
        <CardHeader title={`รอคุณ ${tasks.filter((t) => t.mine).length} รายการ`} />
        <TaskList tasks={tasks.filter((t) => t.mine)} empty="ไม่มีขั้นตอนที่รอ role นี้" />
      </Card>
      <Card>
        <CardHeader title={`รอผู้รับผิดชอบอื่น ${tasks.filter((t) => !t.mine).length} รายการ`} subtitle="เปิดดูได้ แต่ดำเนินการแทนไม่ได้" />
        <TaskList tasks={tasks.filter((t) => !t.mine)} empty="ไม่มี" />
      </Card>
    </>
  )
}
