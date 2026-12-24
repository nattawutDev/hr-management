import type { PerfRoundDto } from "@mofhr/contracts"
import { CircleAlert, CircleCheck, DatabaseZap } from "lucide-react"
import Link from "next/link"
import { generateForms } from "@/features/perf/actions"
import { BoxDetails, RoundNav } from "@/features/perf/round-nav"
import { SETUP, setupLeft } from "@/features/perf/setup"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { PersonName } from "@/shared/ui/person-name"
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
  // the people come from the units the indicators are passed down to, their levels from the competencies: both first
  const left = setupLeft(r)
  const preview = left.length ? { people: [] } : await api<Preview>(`/perf/${no}/import`)
  const wrong = preview.people.filter((p) => p.problem)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title, href: `/perf/${r.no}` }, { label: SETUP.forms.entry }]}
        eyebrow={r.title}
        title={SETUP.forms.entry}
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
      ) : left.length ? (
        <Card>
          <CardHeader title="ยังสร้างใบประเมินไม่ได้" subtitle={`เหลือ${left.map((k) => SETUP[k].name).join("และ")}ของรอบนี้`} />
          <div className="flex flex-wrap gap-2">
            {left.map((k) => (
              <LinkButton key={k} href={`/perf/${r.no}/${k}`}>
                ไป{SETUP[k].name}
              </LinkButton>
            ))}
          </div>
        </Card>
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
              <span>
                พบข้อผิดพลาด {wrong.length} รายการ แก้ระดับที่คาดหวังที่{" "}
                <Link href={`/perf/${r.no}/competencies`} className="font-semibold underline">
                  {SETUP.competencies.name}
                </Link>{" "}
                แล้วกลับมาที่หน้านี้
              </span>
            </p>
          ) : (
            <p className="bg-ok-bg text-ok mb-3 flex items-center gap-2 rounded-control px-3 py-2 text-[13.5px]">
              <CircleCheck className="size-4 shrink-0" aria-hidden />
              ไม่พบข้อผิดพลาด สร้างใบประเมินได้
            </p>
          )}
          <div className="pill-sheet overflow-x-auto">
            <table className="pill-table min-w-[720px] text-[13.5px]!">
              <thead>
                <tr>
                  <th>ชื่อ</th>
                  <th>ตำแหน่ง</th>
                  <th>หน่วยงาน</th>
                  <th>สมรรถนะที่คาดหวัง</th>
                </tr>
              </thead>
              <tbody>
                {preview.people.map((p) => (
                  <tr key={p.id}>
                    <td className="px-1 py-2 font-medium"><PersonName name={p.name} /></td>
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
