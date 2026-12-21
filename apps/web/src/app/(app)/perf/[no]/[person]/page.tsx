import type { PerfFormDto } from "@mofhr/contracts"
import { CircleCheck } from "lucide-react"
import { FormStep } from "@/features/perf/form-step"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

const STAGES = [
  { name: "จัดทำข้อตกลง", note: "มอบหมายงาน ข้อตกลง และตรวจแบบสมรรถนะ" },
  { name: "ระหว่างรอบ", note: "รายงานความก้าวหน้า และติดตามผล" },
  { name: "ประเมินสิ้นรอบ", note: "รายงานผลงาน ประเมินตนเอง และให้คะแนน" },
  { name: "แจ้งผลและรับทราบ", note: "แจ้งผลเป็นรายบุคคล และลงชื่อรับทราบ" },
  { name: "เห็นชอบ", note: "ผู้บังคับบัญชาเหนือขึ้นไปเห็นชอบ" },
]

/**
 * One person's evaluation form (ใบประเมิน) of a round: the step waiting now with its inputs, then the form itself, part by
 * part (the result of work, the competencies, the development plan, the summary, the acknowledgement) and its history.
 */
export default async function FormPage({ params }: { params: Promise<{ no: string; person: string }> }) {
  const { no, person } = await params
  const f = await api<PerfFormDto>(`/perf/forms/${no}-${person}`).catch(notFoundOn404)
  const c = f.round.criteria
  const Th = ({ children, className }: { children?: React.ReactNode; className?: string }) => <th className={`text-muted px-2 py-2 text-left text-xs font-medium ${className ?? ""}`}>{children}</th>
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: f.round.title, href: `/perf/${f.round.no}` }, { label: f.person.name }]}
        back={{ href: `/perf/${f.round.no}`, label: f.round.title, history: true }}
        eyebrow={`ใบประเมิน · ${f.round.title}`}
        title={
          <span className="flex items-center gap-3">
            <Avatar name={f.person.name} src={f.person.photo} className="size-11" />
            {f.person.name}
          </span>
        }
        meta={
          <span className="flex flex-wrap items-center gap-x-2">
            {f.person.title} · {f.person.unit} · ระดับ{f.person.level}
            {f.level ? <Pill tone="ok">{f.level}</Pill> : null}
          </span>
        }
      />
      <StageStepper stages={STAGES.map((s, i) => ({ ...s, state: f.stage > i ? "done" : f.stage === i ? "now" : "todo" }))} />

      {f.waiting.length ? (
        <div className={f.waiting.length > 1 ? "grid gap-4 lg:grid-cols-2" : "grid gap-4"}>
          {f.waiting.map((w) => (
            <FormStep key={w.key} f={f} w={w} />
          ))}
        </div>
      ) : f.status === "done" ? (
        <p className="bg-ok-bg text-ok rounded-card flex items-center gap-2 px-4 py-3 text-[14px] font-medium">
          <CircleCheck className="size-5" aria-hidden />
          ใบประเมินนี้ผ่านความเห็นชอบแล้ว รอคณะกรรมการกลั่นกรองและประกาศผลของทั้งรอบ
        </p>
      ) : f.waitEnd ? (
        <p className="bg-info-bg text-primary rounded-card px-4 py-3 text-[14px]">ติดตามผลแล้ว รอเปิดแบบประเมินสิ้นรอบ ({thDate(f.round.criteria.evalFrom)})</p>
      ) : null}

      <Card>
        <CardHeader title="ส่วนที่ 1 ผลสัมฤทธิ์ของงาน" subtitle={f.assigned ? `งานที่มอบหมาย: ${f.assigned}` : "ยังไม่ได้มอบหมายงาน"} aside={<span className="text-muted text-xs">สัดส่วน {c.kpiShare} คะแนน</span>} />
        {f.rows.length ? (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[760px] text-[13.5px]">
              <thead className="border-line border-b">
                <tr>
                  <Th>ตัวชี้วัด</Th>
                  <Th className="w-28">ค่าเป้าหมาย</Th>
                  <Th className="w-16">น้ำหนัก</Th>
                  <Th>ความก้าวหน้า / ผลงาน</Th>
                  <Th className="w-36">ร้อยละของเป้าหมาย</Th>
                  <Th className="w-16">คะแนน</Th>
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {f.rows.map((x, i) => (
                  <tr key={i} className="align-top">
                    <td className="px-2 py-2.5 font-medium">{x.name}</td>
                    <td className="px-2 py-2.5">{x.target}</td>
                    <td className="px-2 py-2.5">{x.weight}</td>
                    <td className="text-ink-2 px-2 py-2.5 text-[13px]">
                      {x.result || x.progress || "–"}
                      {x.evidence ? <span className="text-muted block text-xs">หลักฐาน: {x.evidence}</span> : null}
                    </td>
                    <td className="px-2 py-2.5">
                      {x.pct === null ? (
                        <span className="text-muted">–</span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <span className="bg-line h-1.5 flex-1 overflow-hidden rounded-full">
                            <span className="bg-primary block h-full rounded-full" style={{ width: `${Math.min(100, x.pct)}%` }} />
                          </span>
                          <span className="text-xs font-semibold">{x.pct}%</span>
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 font-semibold">{x.score ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-[13.5px]">ผู้ประเมินยังไม่ได้เลือกตัวชี้วัด</p>
        )}
      </Card>

      <Card>
        <CardHeader title="ส่วนที่ 2 สมรรถนะ" subtitle={`ระดับที่คาดหวังตามระดับตำแหน่ง${f.person.level}`} aside={<span className="text-muted text-xs">สัดส่วน {100 - c.kpiShare} คะแนน</span>} />
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13.5px]">
            <thead className="border-line border-b">
              <tr>
                <Th>สมรรถนะ</Th>
                <Th className="w-20">คาดหวัง</Th>
                <Th className="w-24">ประเมินตนเอง</Th>
                <Th className="w-24">ผู้ประเมินให้</Th>
                <Th className="w-20">ช่องว่าง</Th>
                <Th>พฤติกรรมที่พบ</Th>
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {f.comps.map((x) => (
                <tr key={x.id} className="align-top">
                  <td className="px-2 py-2.5">
                    <span className="font-medium">{x.name}</span>
                    <span className="text-muted block text-xs">{x.kind}</span>
                  </td>
                  <td className="px-2 py-2.5">{x.expected}</td>
                  <td className="px-2 py-2.5">{x.self ?? "–"}</td>
                  <td className="px-2 py-2.5 font-semibold">{x.level ?? "–"}</td>
                  <td className="px-2 py-2.5">{x.gap ? <Pill tone="warn">{x.gap}</Pill> : x.level !== null ? <Pill tone="ok">ไม่มี</Pill> : "–"}</td>
                  <td className="text-ink-2 px-2 py-2.5 text-[13px]">{x.note || x.selfNote || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {f.idp ? <p className="bg-surface-muted rounded-control mt-3 px-3 py-2 text-[13.5px]">แผนพัฒนารายบุคคล: {f.idp}</p> : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="สรุปผลการประเมิน" subtitle="ระบบรวมคะแนนให้เมื่อประเมินครบทั้งสองส่วน" />
          {f.total !== null ? (
            <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
              <div>
                <dt className="text-muted text-xs">ผลสัมฤทธิ์ของงาน</dt>
                <dd className="text-[18px] font-bold">{f.kpiPct}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">สมรรถนะ</dt>
                <dd className="text-[18px] font-bold">{f.cmpPct}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">คะแนนรวม ({c.kpiShare}:{100 - c.kpiShare})</dt>
                <dd className="text-[22px] font-bold">{f.total}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">ระดับผลการประเมิน</dt>
                <dd className="mt-1">
                  <Pill tone="ok">{f.level}</Pill>
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-muted text-[13.5px]">ยังไม่ถึงขั้นสรุปผล</p>
          )}
        </Card>
        <Card>
          <CardHeader title="การรับทราบผล" />
          {f.ack ? (
            <ul className="flex flex-col gap-1.5 text-[13.5px]">
              <li>{f.ack.signed ? "ลงชื่อรับทราบแล้ว" : "ไม่ลงชื่อรับทราบ"}</li>
              {f.ack.comment ? <li className="text-ink-2">ความเห็น: {f.ack.comment}</li> : null}
              {f.ack.review ? <li className="text-warn">ขอให้ทบทวน: {f.ack.review}</li> : null}
              {f.ack.witness ? <li className="text-ink-2">พยาน: {f.ack.witness}</li> : null}
              {f.confirmNote ? <li className="text-ink-2">ความเห็นของผู้บังคับบัญชาเหนือขึ้นไป: {f.confirmNote}</li> : null}
            </ul>
          ) : (
            <p className="text-muted text-[13.5px]">ยังไม่ได้แจ้งผล</p>
          )}
        </Card>
      </div>

      <Card>
        <details>
          <summary className="text-ink-2 cursor-pointer text-[14px] font-semibold">ประวัติของใบประเมิน ({f.log.length})</summary>
          <ol className="mt-3 flex flex-col gap-2">
            {[...f.log].reverse().map((l, i) => (
              <li key={`${l.box}-${i}`} className="text-[13px]" data-tip={f.boxes[l.box] ?? l.box}>
                <span className="font-medium">{l.title}</span>
                <span className="text-muted"> · {l.by} · {thDate(l.at)}</span>
                {l.note ? <span className="text-ink-2 block text-xs">{l.note}</span> : null}
              </li>
            ))}
          </ol>
        </details>
      </Card>
    </>
  )
}
