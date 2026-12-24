import type { SkillGapDto, WorkFormDto } from "@mofhr/contracts"
import { createWork } from "@/features/work/actions"
import { FieldInput } from "@/features/work/field-input"
import { PERSON_FIELD } from "@/features/work/person-field"
import { PersonPick } from "@/features/work/person-pick"
import { PlanForm } from "@/features/work/plan-form"
import { GapMore } from "@/features/work/skill-gap"
import { StepInputs } from "@/features/work/work-task"
import { mayOpen } from "@/shared/lib/access"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"
import { PEOPLE_SEARCH, peopleOptions } from "@/shared/ui/options"
import { Select } from "@/shared/ui/select"

/**
 * Start a piece of work: whom it is about, and the first step when it is the starter's own. `?person=` chooses whom
 * (the panel of a person's month opens "ยื่นแก้ไขเวลาแทน" for that person; the profile's "+ เพิ่มแผนพัฒนา" an IDP). A complaint
 * asks whom and what about, both searched, and names nobody beforehand (the meeting of 22 Dec 2026). A new IDP
 * is chosen from the person's skill gap and the courses for it (M4A A07–A10, `PlanForm`), and its select moves the address
 * so the gap follows the person picked. From its owner the plan goes straight to their superior; สบค. picks one for them
 * to look over.
 */
export default async function NewWorkPage({ params, searchParams }: { params: Promise<{ system: string; kind: string }>; searchParams: Promise<{ person?: string }> }) {
  const [{ system, kind }, { person }] = await Promise.all([params, searchParams])
  const [f, role] = await Promise.all([api<WorkFormDto>(`/work/${system}/form/${kind}`).catch(notFoundOn404), currentRole()])
  const start = createWork.bind(null, system, kind)
  // where the work asks what it is about, whom it is about is picked too, never offered
  const chosen = f.people.some((p) => p.id === person) ? person : f.about ? undefined : f.people[0]?.id
  const whom = f.whom ?? "บุคลากรที่เกี่ยวข้อง"
  const idp = system === "develop" && kind === "idp" && f.kind.canStart
  const gap = idp && chosen ? await api<SkillGapDto>(`/perf/gap/${chosen}`).catch(() => null) : null
  return (
    <>
      <PageHeader crumbs={[{ label: f.module }, ...(system === "probation" ? [{ label: "ประเมินการปฏิบัติราชการ", href: "/perf" }] : []), { label: f.systemName, href: `/work/${system}` }, { label: f.kind.verb }]} back={{ href: `/work/${system}`, label: f.systemName }} title={f.kind.verb} meta={<span>{f.kind.hint}</span>} />
      {gap ? (
        <Card>
          <ActionForm action={start} className="flex flex-col gap-6">
            {f.people.length > 1 ? (
              <label className="flex max-w-2xl flex-col gap-1.5 text-[13.5px]">
                <span className="text-ink-2 font-medium">{whom}</span>
                <PersonPick people={f.people} value={chosen} />
              </label>
            ) : (
              <input type="hidden" name="personId" value={chosen} />
            )}
            <PlanForm
              key={chosen}
              plan={gap.plan}
              send={role === "emp" ? "ส่งผู้บังคับบัญชาพิจารณา" : "ส่งให้เจ้าของแผนตรวจ"}
              more={gap.source ? <GapMore g={gap} graph={mayOpen(role, `/people/${chosen}`) ? `/people/${chosen}?from=idp#graph` : undefined} /> : null}
            />
          </ActionForm>
        </Card>
      ) : f.kind.canStart ? (
        <Card className="max-w-3xl">
          <CardHeader title={f.first ? f.first.title : "ข้อมูลเริ่มต้น"} subtitle={f.first?.purpose || "เมื่อกดส่งแล้ว ระบบแจ้งผู้รับผิดชอบขั้นแรกให้ทันที"} />
          <ActionForm action={start} className="flex flex-col gap-4">
            {f.kind.subject === "person" ? (
              <label className="flex flex-col gap-1.5 text-[13.5px]">
                <span className="text-ink-2 font-medium">{whom}</span>
                <Select name="personId" required defaultValue={chosen} options={peopleOptions(f.people)} label={whom} placeholder={chosen ? undefined : PEOPLE_SEARCH} search={PEOPLE_SEARCH} className={PERSON_FIELD} />
              </label>
            ) : null}
            {f.about ? <FieldInput f={f.about} /> : null}
            {f.first ? <StepInputs t={f.first} /> : <SubmitButton>{f.kind.verb}</SubmitButton>}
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
