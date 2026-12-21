import type { UpkeepDetailDto } from "@mofhr/contracts"
import { ArrowRight, CircleCheckBig, CircleX, FileText } from "lucide-react"
import Link from "next/link"
import { UpkeepTask } from "@/features/profile/upkeep-task"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill, Tag } from "@/shared/ui/pill"

const todayIso = (): string => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}
const DONE: Record<UpkeepDetailDto["kind"], string> = {
  movement: "บันทึกความเคลื่อนไหวลงทะเบียนประวัติ ส่วนที่ 2 แล้ว",
  edit: "แก้ไขข้อมูลในทะเบียนประวัติแล้ว เจ้าของประวัติตรวจสอบได้ในประวัติการรับราชการ",
  retire: "ส่งบัญชีให้เจ้ากระทรวงและกระทรวงการคลังแล้ว รอบนี้เสร็จสิ้น",
}

/** One item of work on a record (the SA's M1B): the step that waits as a task, what the item holds, and its history. */
export default async function UpkeepItemPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [k, role] = await Promise.all([api<UpkeepDetailDto>(`/profile/upkeep/${no}`).catch(notFoundOn404), currentRole()])
  const r = k.retire
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ปรับปรุงทะเบียนประวัติ", href: "/upkeep" }, { label: k.no }]}
        back={{ href: `/upkeep?kind=${k.kind}`, label: "ปรับปรุงทะเบียนประวัติ" }}
        eyebrow={`${k.kindLabel} · ${k.no}`}
        title={k.person ? k.person.name : `บัญชีผู้จะอายุครบ 60 ปี ปีงบประมาณ พ.ศ. ${r?.fiscalBe ?? ""}`}
        meta={
          <>
            <span>{r ? `${r.rows.length} ราย · พ้นจากราชการ ${thDate(`${r.fiscalBe - 543}-09-30`)}` : k.subject}</span>
            <span>เริ่มเมื่อ {thDate(k.createdAt)}</span>
            {k.status === "open" ? <Pill tone="warn">รอ {k.waitingFor}</Pill> : k.status === "rejected" ? <Pill tone="danger">ไม่เห็นชอบ</Pill> : <Pill tone="ok">เสร็จแล้ว</Pill>}
          </>
        }
        actions={
          <span className="flex flex-wrap items-center gap-2">
            {r ? (
              <LinkButton href={`/upkeep/${k.no}/list`} tip="บัญชีรายชื่อตามแบบท้ายคู่มือ ว 8/2567 เปิดเพื่อพิมพ์หรือบันทึกเป็นไฟล์">
                <FileText className="size-4" aria-hidden />
                เปิดบัญชีรายชื่อ
              </LinkButton>
            ) : null}
            {k.person ? (
              <LinkButton href={`/upkeep/person/${k.person.id}`} tip="ทะเบียนประวัติ ส่วนที่ 2 ของบุคคลนี้ 29 หมวด">
                <FileText className="size-4" aria-hidden />
                ประวัติการรับราชการ
              </LinkButton>
            ) : null}
          </span>
        }
      />
      <StageStepper stages={k.stages} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          {k.status === "done" ? (
            <div className="bg-ok-bg text-ok flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleCheckBig className="size-5" aria-hidden />
              {DONE[k.kind]}
              {k.person ? (
                <Link href={`/upkeep/person/${k.person.id}`} className="text-primary underline-offset-2 hover:underline">
                  ดูประวัติการรับราชการ ›
                </Link>
              ) : null}
              {r && can(role, "dashboard") ? (
                <Link href="/insight/dashboard" className="text-primary underline-offset-2 hover:underline">
                  ดูผู้จะเกษียณในภาพรวมผู้บริหาร ›
                </Link>
              ) : null}
            </div>
          ) : k.status === "rejected" ? (
            <div className="bg-danger-bg text-danger flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleX className="size-5" aria-hidden />
              อ.ก.พ. กรม ไม่เห็นชอบบัญชีนี้ รอบนี้สิ้นสุดแล้ว เมื่อแก้ไขแล้วเริ่มรอบใหม่ของปีงบประมาณเดียวกันได้
              {role === "hr" ? (
                <Link href="/upkeep/new/retire" className="text-primary underline-offset-2 hover:underline">
                  เริ่มรอบใหม่ ›
                </Link>
              ) : null}
            </div>
          ) : null}
          {k.task ? <h2 className="text-ink-2 -mb-1 text-[13px] font-semibold">สิ่งที่ต้องทำตอนนี้</h2> : null}
          <UpkeepTask k={k} today={todayIso()} />

          {k.change ? (
            <Card>
              <CardHeader title="สิ่งที่ขอแก้ไข" aside={<Tag>{k.change.item}</Tag>} />
              <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <div className="border-line rounded-control border p-3 text-[13.5px]">
                  <p className="text-muted text-xs">ข้อมูลเดิม</p>
                  <p className="font-semibold">{k.change.before || "—"}</p>
                </div>
                <ArrowRight className="text-primary mx-auto size-5 max-sm:rotate-90" aria-hidden />
                <div className="bg-info-bg border-lavender-300 rounded-control border p-3 text-[13.5px]">
                  <p className="text-muted text-xs">{k.status === "done" ? "แก้ไขเป็น" : "ขอแก้ไขเป็น"}</p>
                  <p className="font-semibold">{k.change.after || "—"}</p>
                </div>
              </div>
              <p className="text-muted mt-3 text-xs">เมื่อยืนยันแล้ว บันทึกในทะเบียนประวัติ ส่วนที่ 2 {k.change.category}</p>
            </Card>
          ) : null}

          <Card>
            <CardHeader title={k.kind === "movement" ? "คำสั่งและสิ่งที่บันทึก" : k.kind === "edit" ? "รายละเอียดคำขอ" : "รอบควบคุมเกษียณอายุ"} />
            <dl className="grid gap-x-6 gap-y-3 text-[13.5px] sm:grid-cols-2">
              {k.facts.map((f) => (
                <div key={f.label} className={f.value.length > 46 ? "sm:col-span-2" : undefined}>
                  <dt className="text-muted text-xs">{f.label}</dt>
                  <dd className="leading-[1.6] font-medium">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {r && k.task?.step !== "10" ? (
            <Card>
              <CardHeader title={`รายชื่อในบัญชี ${r.rows.length} ราย`} subtitle={`ผู้ที่จะอายุครบ 60 ปีบริบูรณ์ในปีงบประมาณ พ.ศ. ${r.fiscalBe}`} />
              <div className="border-line overflow-x-auto rounded-control border">
                <table className="w-full min-w-[640px] text-[13px]">
                  <thead className="bg-surface-muted text-muted text-left text-xs">
                    <tr>
                      <th className="w-10 px-3 py-2 font-semibold">ลำดับ</th>
                      <th className="px-3 py-2 font-semibold">ชื่อ - นามสกุล</th>
                      <th className="px-3 py-2 font-semibold">เลขประจำตัวประชาชน</th>
                      <th className="px-3 py-2 font-semibold">เกิดวันที่</th>
                      <th className="px-3 py-2 font-semibold">หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {r.rows.map((row, i) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2 tabular-nums">{i + 1}</td>
                        <td className="px-3 py-2">
                          <Link href={`/upkeep/person/${row.id}`} className="text-primary font-medium underline-offset-2 hover:underline">
                            {row.name}
                          </Link>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{row.nationalId || "—"}</td>
                        <td className="px-3 py-2 tabular-nums">{row.bornAt ? thDate(row.bornAt) : "—"}</td>
                        <td className="px-3 py-2">{row.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}
        </div>

        <Card className="xl:sticky xl:top-[88px] xl:flex xl:max-h-[calc(100dvh-112px)] xl:flex-col">
          <CardHeader title="ประวัติการดำเนินการ" subtitle={`${k.log.length} ขั้น · ใหม่สุดอยู่บน`} />
          <ol className="relative -mr-3 flex flex-col overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]">
            {k.log.map((e, i) => (
              <li key={`${e.step}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                {i < k.log.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                <span className="min-w-0 text-[13px]">
                  <span className="text-muted block text-xs">
                    {thDate(e.at)} · {e.byName}
                  </span>
                  {/* headed in the system's words; the box of the flow rides in the tooltip, as on the e-record */}
                  <span className="mt-0.5 block leading-[1.55]" data-tip={`ขั้นตอนตามผังกระบวนการ: ${e.text}`}>
                    {e.title}
                  </span>
                  {e.note ? <span className="text-ink-2 mt-0.5 block text-xs">{e.note}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      {/* [mock] which demo role plays which party: ผู้จัดทำทะเบียนประวัติใช้บทบาท สบค. · เจ้าของประวัติใช้บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก · ผู้ควบคุมทะเบียนประวัติและ อ.ก.พ. กรม ใช้บทบาท ผู้บริหาร · สำนักงาน ก.พ. ใช้บทบาท ก.พ.. Not shown on the page (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม"). */}
      <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ จึงใช้บทบาทที่มีอยู่แทนผู้เกี่ยวข้องแต่ละกลุ่ม">บทบาทจำลอง</MockTag>
    </>
  )
}
