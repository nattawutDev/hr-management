import type { PerfRoundDto } from "@mofhr/contracts"
import { CircleAlert, CircleCheck, DatabaseZap } from "lucide-react"
import Link from "next/link"
import { generateForms } from "@/features/perf/actions"
import { BoxDetails, RoundNav } from "@/features/perf/round-nav"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

type Preview = { people: { id: string; name: string; title: string; level: string; unit: string; expected: number | null; problem: string }[] }

/**
 * Work Flow OM01, then KPI-03 and CMP-03: the people of the round's units are read from DPIS 6, checked, and given a
 * form each, which carries the indicators of their unit and the competencies at the level their post expects.
 */
export default async function FormsPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [r, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}`).catch(notFoundOn404), currentRole()])
  const preview = r.setup.competencies ? await api<Preview>(`/perf/${no}/import`) : { people: [] }
  const wrong = preview.people.filter((p) => p.problem)
  const ready = r.setup.kpis && r.setup.competencies
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: "สร้างใบประเมิน" }]}
        title={`สร้างใบประเมินรายบุคคล · ${r.title}`}
        meta={<span>{thDate(r.from)} – {thDate(r.to)}</span>}
      />
      <RoundNav r={r} at="forms" />

      {r.setup.forms ? (
        <Card>
          <CardHeader title={`สร้างใบประเมินแล้ว ${r.forms} ใบ`} subtitle="แต่ละใบเริ่มที่ผู้ประเมินมอบหมายงานและเลือกตัวชี้วัด" />
          <Link href={`/perf/${r.no}`} className="text-primary text-[13.5px] font-semibold hover:underline">
            ดูใบประเมินของทุกคน
          </Link>
        </Card>
      ) : !ready ? (
        <p className="bg-warn-bg text-warn rounded-control px-4 py-3 text-[13.5px]">{!r.setup.kpis ? "ตั้งตัวชี้วัดก่อน" : "ตั้งสมรรถนะก่อน"} แล้วจึงสร้างใบประเมิน</p>
      ) : (
        <Card>
          <CardHeader
            title="ตรวจรายชื่อก่อนสร้างใบประเมิน"
            subtitle={`นำเข้าข้าราชการของหน่วยงานที่รับการถ่ายทอดตัวชี้วัด ${preview.people.length} คน`}
            aside={
              <span className="text-muted inline-flex items-center gap-1.5 text-[13px]">
                <DatabaseZap className="size-4" aria-hidden />
                ข้อมูลจาก DPIS 6
                <MockTag tip="ระบบต้นแบบอ่านรายชื่อจากผังองค์กรของระบบนี้ ระบบจริงนำเข้าจาก DPIS 6" />
              </span>
            }
          />
          {wrong.length ? (
            <p className="bg-danger-bg text-danger mb-3 flex items-center gap-2 rounded-control px-3 py-2 text-[13.5px]">
              <CircleAlert className="size-4 shrink-0" aria-hidden />
              พบข้อผิดพลาด {wrong.length} รายการ แก้ระดับที่คาดหวังในขั้น &quot;ตั้งสมรรถนะ&quot; แล้วกลับมาที่หน้านี้
            </p>
          ) : (
            <p className="bg-ok-bg text-ok mb-3 flex items-center gap-2 rounded-control px-3 py-2 text-[13.5px]">
              <CircleCheck className="size-4 shrink-0" aria-hidden />
              ไม่พบข้อผิดพลาด สร้างใบประเมินได้
            </p>
          )}
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13.5px]">
              <thead>
                <tr className="text-muted border-line border-b text-left text-xs">
                  <th className="px-1 py-2 font-medium">ชื่อ</th>
                  <th className="px-1 py-2 font-medium">ตำแหน่ง</th>
                  <th className="px-1 py-2 font-medium">หน่วยงาน</th>
                  <th className="px-1 py-2 font-medium">สมรรถนะที่คาดหวัง</th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {preview.people.map((p) => (
                  <tr key={p.id}>
                    <td className="px-1 py-2 font-medium">{p.name}</td>
                    <td className="text-ink-2 px-1 py-2">{p.title}</td>
                    <td className="text-ink-2 px-1 py-2">{p.unit}</td>
                    <td className={p.problem ? "text-danger px-1 py-2" : "px-1 py-2"}>{p.problem || `ระดับ ${p.expected}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {role === "hr" ? (
            <ActionForm action={generateForms.bind(null, r.no)} className="mt-4 flex flex-col gap-2">
              <p className="text-muted text-[13px]">เมื่อยืนยัน ระบบสร้างใบประเมินให้ทุกคนในรายชื่อ พร้อมตัวชี้วัดของหน่วยงานและสมรรถนะตามระดับตำแหน่ง หลังจากนี้แก้ไขหลักเกณฑ์ ตัวชี้วัด และสมรรถนะของรอบไม่ได้</p>
              <div>
                <SubmitButton>ยืนยันการนำเข้าและสร้างใบประเมิน {preview.people.length} ใบ</SubmitButton>
              </div>
            </ActionForm>
          ) : (
            <p className="text-muted mt-4 text-[13.5px]">ส่วนบริหารงานบุคคลเป็นผู้สร้างใบประเมิน</p>
          )}
          <div className="mt-4">
            <BoxDetails boxes={r.boxes} ids={["OM01-02", "OM01-03", "OM01-04", "OM01-07", "KPI-03", "CMP-03"]} />
          </div>
        </Card>
      )}
    </>
  )
}
