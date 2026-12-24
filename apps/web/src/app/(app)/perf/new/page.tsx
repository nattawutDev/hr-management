import type { PerfCriteriaDto } from "@mofhr/contracts"
import { createRound } from "@/features/perf/actions"
import { CriteriaFields } from "@/features/perf/criteria-fields"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { SubmitButton } from "@/shared/ui/submit-button"

/** KPI-01: ส่วนบริหารงานบุคคล opens a round and announces its criteria. The indicators and competencies come next. */
export default async function NewRoundPage() {
  const [d, role] = await Promise.all([api<{ fiscalYear: number; round: 1 | 2; from: string; to: string; criteria: PerfCriteriaDto }>("/perf/new"), currentRole()])
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: "ตั้งรอบการประเมินใหม่" }]}
        back={{ href: "/perf", label: "กลับไปที่รอบการประเมิน" }}
        title="ตั้งรอบการประเมินใหม่"
        meta={<span>ตั้งรอบและหลักเกณฑ์ก่อน แล้วตั้งค่าตัวชี้วัดกับสมรรถนะ อย่างใดก่อนก็ได้ จากนั้นจึงสร้างใบประเมิน</span>}
      />
      <Card>
        <CardHeader title="รอบและหลักเกณฑ์การประเมิน" subtitle={`ค่าตั้งต้นคือรอบถัดไป (${thDate(d.from)} – ${thDate(d.to)}) แก้ไขได้ก่อนบันทึก`} />
        {role === "hr" ? (
          <ActionForm action={createRound} className="flex flex-col gap-5">
            <CriteriaFields fiscalYear={d.fiscalYear} round={d.round} c={d.criteria} fixedRound={false} withDates={false} />
            <p className="text-muted text-[13px]">เมื่อบันทึก ระบบประกาศหลักเกณฑ์ให้ข้าราชการทราบ และคัดลอกคลังตัวชี้วัดกับคลังสมรรถนะของรอบก่อนมาให้ตรวจในขั้นถัดไป</p>
            <div>
              <SubmitButton>บันทึกและประกาศหลักเกณฑ์</SubmitButton>
            </div>
          </ActionForm>
        ) : (
          <p className="text-muted text-[13.5px]">ส่วนบริหารงานบุคคลเป็นผู้ตั้งรอบการประเมิน</p>
        )}
      </Card>
    </>
  )
}
