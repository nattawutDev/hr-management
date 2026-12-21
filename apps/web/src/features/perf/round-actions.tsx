import type { PerfRoundDto, RoleKey } from "@mofhr/contracts"
import { ArrowRight, Award } from "lucide-react"
import { roundAct } from "@/features/perf/actions"
import { thDate } from "@/shared/lib/format"
import { ActionForm } from "@/shared/ui/action-form"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { LaneTag } from "@/shared/ui/lane"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { BoxDetails, INPUT } from "./round-nav"

const SETUP_HREF: Record<string, string> = { kpis: "kpis", competencies: "competencies", forms: "forms" }

/**
 * What the round as a whole waits for now: its set-up, KPI-09 (the forms of the end of the round), the head's approval of
 * the forms that wait for it, then KPI-17 to KPI-20. The steps of each person's form are on that form.
 */
export function RoundActions({ r, role }: { r: PerfRoundDto; role: RoleKey }) {
  const confirmable = r.formsList.filter((f) => f.waiting.some((w) => w.key === "confirm" && w.mine)).length
  const canClose = r.stage === "running" && !r.closingOpen
  const best = r.results?.best ?? []
  if (!r.waiting.length && !canClose && !confirmable && !best.length) return null
  return (
    <div id="round-end" className="scroll-mt-24">
    <Card>
      <CardHeader title="งานของรอบการประเมิน" subtitle="ขั้นที่ทำครั้งเดียวทั้งรอบ ส่วนขั้นของแต่ละคนอยู่ในใบประเมินของคนนั้น" />
      <div className="flex flex-col gap-4">
        {r.waiting.map((w) => (
          <section key={w.key} className={w.mine ? "border-lavender-300 ring-selected rounded-control flex flex-col gap-3 border p-4 ring-4" : "border-line rounded-control flex flex-col gap-3 border p-4"}>
            <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-[15px]">{w.title}</h3>
              <LaneTag lane={w.lane} name={w.laneName} />
              {w.mine ? <Pill tone="info">รอคุณ</Pill> : null}
            </header>
            <p className="text-ink-2 text-[13.5px] leading-[1.6]">{w.purpose}</p>
            {w.key === "announce" && best.length ? <BestList best={best} /> : null}
            {!w.mine ? (
              <p className="text-muted text-[13px]">ขั้นนี้รอ{w.laneName}</p>
            ) : SETUP_HREF[w.key] ? (
              <div>
                <LinkButton href={`/perf/${r.no}/${SETUP_HREF[w.key]}`} variant="primary">
                  ไปที่หน้า{w.title}
                  <ArrowRight className="size-4" aria-hidden />
                </LinkButton>
              </div>
            ) : (
              <ActionForm action={roundAct.bind(null, r.no)} className="flex flex-col gap-3">
                <label className="flex flex-col gap-1.5 text-[13.5px]">
                  <span className="text-ink-2 font-medium">{w.key === "screen" ? "ความเห็นของคณะกรรมการ" : "หมายเหตุ (ถ้ามี)"}</span>
                  <textarea name="note" rows={2} className={INPUT} defaultValue={w.key === "screen" ? "การกระจายผลของแต่ละหน่วยงานเป็นไปตามหลักเกณฑ์ เสนอปลัดกระทรวงพิจารณา" : ""} />
                </label>
                <div>
                  <SubmitButton name="step" value={w.key}>
                    {w.key === "screen" ? "บันทึกผลการกลั่นกรองและเสนอปลัดกระทรวง" : w.key === "approve" ? "เห็นชอบผลการประเมิน" : w.key === "file" ? "จัดเก็บผลและส่งผลไปใช้" : "ประกาศรายชื่อ"}
                  </SubmitButton>
                </div>
              </ActionForm>
            )}
            <BoxDetails boxes={r.boxes} ids={w.boxes} />
          </section>
        ))}

        {canClose ? (
          <section className="border-line rounded-control flex flex-col gap-2 border p-4">
            <h3 className="text-[15px]">เปิดแบบประเมินสิ้นรอบ</h3>
            <p className="text-ink-2 text-[13.5px] leading-[1.6]">ระบบเปิดแบบประเมินสิ้นรอบและแจ้งเตือนทุกคนเมื่อถึงวันที่ {thDate(r.criteria.evalFrom)} ใบประเมินที่ติดตามผลแล้วจะไปที่ขั้นรายงานผลงานและประเมินตนเอง</p>
            {role === "hr" ? (
              <ActionForm action={roundAct.bind(null, r.no)} className="flex flex-col gap-2">
                <MockTag tip="ระบบจริงเปิดตามวันที่ที่ตั้งไว้ ระบบต้นแบบให้ส่วนบริหารงานบุคคลเปิดก่อนได้ เพื่อทดสอบขั้นต่อไป" />
                <div>
                  <SubmitButton name="step" value="close" variant="outline">
                    เปิดแบบประเมินสิ้นรอบตอนนี้
                  </SubmitButton>
                </div>
              </ActionForm>
            ) : null}
            <BoxDetails boxes={r.boxes} ids={["KPI-09"]} />
          </section>
        ) : null}

        {confirmable ? (
          <section className="border-lavender-300 ring-selected rounded-control flex flex-col gap-2 border p-4 ring-4">
            <h3 className="text-[15px]">ให้ความเห็นชอบผลการประเมิน {confirmable} ใบ</h3>
            <p className="text-ink-2 text-[13.5px] leading-[1.6]">ใบที่ไม่มีคำขอทบทวนเห็นชอบพร้อมกันได้ ใบที่ขอให้ทบทวนต้องเปิดดูทีละใบ</p>
            <ActionForm action={roundAct.bind(null, r.no)}>
              <SubmitButton name="step" value="confirmAll">
                เห็นชอบทุกใบที่ไม่มีคำขอทบทวน
              </SubmitButton>
            </ActionForm>
          </section>
        ) : null}

        {best.length && !r.waiting.some((w) => w.key === "announce") ? (
          <section className="flex flex-col gap-2">
            <h3 className="text-[15px]">ผู้มีผลการประเมินระดับดีเด่นและดีมาก</h3>
            <BestList best={best} />
          </section>
        ) : null}
      </div>
    </Card>
    </div>
  )
}

function BestList({ best }: { best: NonNullable<PerfRoundDto["results"]>["best"] }) {
  return (
    <ul className="divide-line border-line rounded-control max-h-64 divide-y overflow-auto border">
      {best.map((b) => (
        <li key={`${b.name}-${b.unit}`} className="flex items-center gap-3 px-3 py-2 text-[13.5px]">
          <Award className={b.level === "ดีเด่น" ? "text-warn-dot size-4 shrink-0" : "text-primary size-4 shrink-0"} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="font-medium">{b.name}</span>
            <span className="text-muted block text-xs">{b.unit}</span>
          </span>
          <Pill tone={b.level === "ดีเด่น" ? "ok" : "info"}>{b.level}</Pill>
          <span className="text-ink-2 w-12 text-right text-xs">{b.total}</span>
        </li>
      ))}
    </ul>
  )
}
