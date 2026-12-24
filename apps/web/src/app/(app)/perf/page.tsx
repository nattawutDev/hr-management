import type { PerfRoundSummaryDto } from "@mofhr/contracts"
import { Plus } from "lucide-react"
import { redirect } from "next/navigation"
import { PerfTabs } from "@/features/perf/perf-tabs"
import { api } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"

/**
 * ประเมินการปฏิบัติราชการ opens straight on its display (the lead's meeting of 21 Dec 2026: "เหมือนเป็น display เลย"): the
 * round under way, else the newest. With no round yet, the way to set one up.
 */
export default async function PerfPage() {
  const { rounds, canCreate } = await api<{ rounds: PerfRoundSummaryDto[]; canCreate: boolean }>("/perf")
  const current = rounds.find((r) => r.forms > 0 && r.stage !== "done") ?? rounds[0]
  if (current) redirect(`/perf/${current.no}`)
  return (
    <>
      <PageHeader crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ" }]} title="ประเมินการปฏิบัติราชการ" meta={<span>ผลสัมฤทธิ์ของงาน (ตัวชี้วัด) และสมรรถนะ ปีละ 2 รอบ</span>} />
      <PerfTabs at="rounds" />
      <Card>
        <CardHeader title="ยังไม่มีรอบการประเมิน" subtitle="เริ่มจากตั้งรอบและหลักเกณฑ์ แล้วตั้งค่าตัวชี้วัดกับสมรรถนะ อย่างใดก่อนก็ได้ จากนั้นสร้างใบประเมินให้ทุกคน" />
        {canCreate ? (
          <LinkButton href="/perf/new" variant="primary">
            <Plus className="size-4" aria-hidden />
            ตั้งรอบการประเมินใหม่
          </LinkButton>
        ) : (
          <p className="text-muted text-[13.5px]">ส่วนบริหารงานบุคคลเป็นผู้ตั้งรอบการประเมิน</p>
        )}
      </Card>
    </>
  )
}
