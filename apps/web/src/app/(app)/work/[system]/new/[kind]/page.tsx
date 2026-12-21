import type { WorkFormDto } from "@mofhr/contracts"
import { createWork } from "@/features/work/actions"
import { StepInputs } from "@/features/work/work-task"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"

/**
 * Start a piece of work: whom it is about, and the first step when it is the starter's own. `?person=` chooses whom
 * (the panel of a person's month opens "ยื่นแก้ไขเวลาแทน" for that person).
 */
export default async function NewWorkPage({ params, searchParams }: { params: Promise<{ system: string; kind: string }>; searchParams: Promise<{ person?: string }> }) {
  const [{ system, kind }, { person }] = await Promise.all([params, searchParams])
  const f = await api<WorkFormDto>(`/work/${system}/form/${kind}`).catch(notFoundOn404)
  const start = createWork.bind(null, system, kind)
  return (
    <>
      <PageHeader crumbs={[{ label: f.systemName, href: `/work/${system}` }, { label: `เริ่ม${f.kind.name}` }]} back={{ href: `/work/${system}`, label: f.systemName }} title={`เริ่ม${f.kind.name}`} meta={<span>{f.kind.hint}</span>} />
      {f.kind.canStart ? (
        <Card className="max-w-3xl">
          <CardHeader title={f.first ? f.first.title : "ข้อมูลเริ่มต้น"} subtitle={f.first?.purpose || "เมื่อเริ่มแล้ว ระบบส่งงานไปยังผู้รับผิดชอบขั้นแรก"} />
          <ActionForm action={start} className="flex flex-col gap-4">
            {f.kind.subject === "person" ? (
              <label className="flex flex-col gap-1.5 text-[13.5px]">
                <span className="text-ink-2 font-medium">บุคลากรที่เกี่ยวข้อง</span>
                <select name="personId" required defaultValue={f.people.some((p) => p.id === person) ? person : f.people[0]?.id} className="border-line bg-surface rounded-control w-full border px-3 py-2 text-[14px]">
                  {f.people.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.title} {p.unit}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {f.first ? <StepInputs t={f.first} /> : <SubmitButton>เริ่มงาน</SubmitButton>}
          </ActionForm>
        </Card>
      ) : (
        <Card>
          {/* says who starts it, never how to become them (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม") */}
          <p className="text-ink-2 text-[14px]">งานประเภทนี้เริ่มโดย {f.kind.startedBy}</p>
        </Card>
      )}
    </>
  )
}
