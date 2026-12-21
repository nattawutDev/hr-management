import type { PerfRoundDto } from "@mofhr/contracts"
import { saveCriteria } from "@/features/perf/actions"
import { CriteriaFields } from "@/features/perf/criteria-fields"
import { BoxDetails, RoundNav } from "@/features/perf/round-nav"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"

/** KPI-01 of a round that exists: its criteria, changeable until the forms are made. */
export default async function CriteriaPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const edit = role === "hr" && !r.setup.forms
  const fields = <CriteriaFields fiscalYear={r.fiscalYear} round={r.round} c={r.criteria} fixedRound withDates disabled={!edit} />
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: "หลักเกณฑ์" }]}
        title={`ตั้งรอบและหลักเกณฑ์ · ${r.title}`}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="criteria" />
      <Card>
        <CardHeader title="รอบและหลักเกณฑ์การประเมิน" subtitle={edit ? "แก้ไขได้จนกว่าจะสร้างใบประเมิน" : r.setup.forms ? "สร้างใบประเมินแล้ว หลักเกณฑ์ของรอบนี้แก้ไขไม่ได้" : "ส่วนบริหารงานบุคคลเป็นผู้ตั้งหลักเกณฑ์"} />
        {edit ? (
          <ActionForm action={saveCriteria.bind(null, r.no)} className="flex flex-col gap-5">
            {fields}
            <div className="flex flex-wrap gap-2">
              <SubmitButton>บันทึกหลักเกณฑ์</SubmitButton>
              <LinkButton href={`/perf/${r.no}/kpis`}>ไปขั้นถัดไป: ตั้งตัวชี้วัด</LinkButton>
            </div>
          </ActionForm>
        ) : (
          fields
        )}
        <div className="mt-4">
          <BoxDetails boxes={r.boxes} ids={["KPI-01"]} />
        </div>
      </Card>
    </>
  )
}
