import type { ExamApplicantDto, ExamDetailDto, ExpertDto } from "@mofhr/contracts"
import { Check, X } from "lucide-react"
import type { ReactNode } from "react"
import { thDate } from "@/shared/lib/format"
import { Card, CardHeader } from "@/shared/ui/card"
import { Pill } from "@/shared/ui/pill"

// What the applicant sees of a selection (the sheet "Side Bar", 22 Dec 2026: "ดูสถานะและผลของตัวเอง"): their own
// application and where it stands. The API gives them nobody else's.

type State = { tone: "ok" | "info" | "warn" | "neutral"; label: string; next: string }

function examState(e: ExamDetailDto, a: ExamApplicantDto): State {
  if (e.status === "cancelled") return { tone: "neutral", label: "ยกเลิกการสอบ", next: "การสอบนี้ถูกยกเลิก การสมัครของคุณสิ้นสุดลง" }
  if (a.qual === "fail") return { tone: "neutral", label: "ไม่ผ่านการตรวจคุณสมบัติ", next: a.qualNote ? `เหตุผล: ${a.qualNote}` : "ดูประกาศรับสมัคร" }
  if (a.result === "appointed") return { tone: "ok", label: "สอบได้ และได้รับการบรรจุ", next: "รอติดต่อจากส่วนบริหารงานบุคคลเพื่อรายงานตัว" }
  if (a.result === "listed") return { tone: "ok", label: `สอบได้ ลำดับที่ ${a.rank}`, next: "ขึ้นบัญชีไว้ 2 ปี ระบบจะแจ้งเมื่อถึงลำดับของคุณ" }
  if (a.result === "failed") return { tone: "neutral", label: "ไม่ผ่านการสอบ", next: "ประกาศผลแล้ว สมัครสอบตำแหน่งอื่นที่เปิดรับได้" }
  if (a.qual === "wait") return { tone: "warn", label: "รอตรวจคุณสมบัติ", next: `รับสมัครถึง ${thDate(e.schedule.applyTo)}` }
  if (e.step <= 2) return { tone: "info", label: "ผ่านการตรวจคุณสมบัติ", next: `สอบข้อเขียน ${thDate(e.schedule.writtenAt)}` }
  if (e.step === 3) return { tone: "info", label: "สอบข้อเขียนแล้ว", next: e.schedule.interviewAt ? `สอบสัมภาษณ์ ${thDate(e.schedule.interviewAt)} สำหรับผู้ที่ได้คะแนนข้อเขียนไม่ต่ำกว่าร้อยละ 60` : "รอกำหนดวันสอบสัมภาษณ์" }
  return { tone: "info", label: "สอบครบทุกภาคแล้ว", next: `ประกาศผล ${thDate(e.schedule.resultAt)}` }
}

function Status({ s }: { s: State }) {
  return (
    <div className="bg-highlight-bg flex flex-wrap items-center gap-x-3 gap-y-1 rounded-control px-4 py-3">
      <Pill tone={s.tone}>{s.label}</Pill>
      <span className="text-ink-2 text-[14px]">{s.next}</span>
    </div>
  )
}

function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3.5 lg:grid-cols-4">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-muted text-xs">{k}</dt>
          <dd className="font-semibold break-words">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export function OwnExam({ exam: e }: { exam: ExamDetailDto }) {
  const a = e.list[0]
  if (!a) {
    return (
      <Card>
        <CardHeader title="การสมัครของคุณ" />
        <p className="text-muted text-[13.5px]">ยังไม่มีการสมัครของคุณในตำแหน่งนี้</p>
      </Card>
    )
  }
  const mark = (n: number | null) => (n === null ? "ยังไม่มีคะแนน" : n)
  return (
    <Card>
      <CardHeader title="การสมัครของคุณ" subtitle={`เลขประจำตัวสอบ ${a.no}`} />
      <Status s={examState(e, a)} />
      <Facts
        rows={[
          ["ชื่อผู้สมัคร", a.name],
          ["วันที่สมัคร", thDate(a.appliedAt)],
          ["วุฒิการศึกษา", a.degree],
          ["สถานศึกษา", a.school],
          ["ผลภาค ก ของ ก.พ.", a.partA ? "ผ่านแล้ว" : "ไม่มีผล"],
          ["คะแนนข้อเขียน", mark(a.written)],
          ["คะแนนสัมภาษณ์", mark(a.interview)],
          ["วันประกาศผล", thDate(e.schedule.resultAt)],
        ]}
      />
    </Card>
  )
}

export function OwnExpert({ x }: { x: ExpertDto }) {
  const a = x.passed[0]
  const state: State | null = !a
    ? null
    : a.status === "appointed"
      ? { tone: "ok", label: "ได้รับคัดเลือก", next: "รอติดต่อจากส่วนบริหารงานบุคคลเพื่อรายงานตัว" }
      : x.status === "done"
        ? { tone: "neutral", label: "ไม่ได้รับคัดเลือก", next: "ประกาศผลการคัดเลือกแล้ว" }
        : a.status === "interview"
          ? { tone: "info", label: "สัมภาษณ์แล้ว", next: "รอคณะกรรมการพิจารณาคัดเลือก" }
          : { tone: "warn", label: "อยู่ในลำดับสำรอง", next: "ระบบจะแจ้งเมื่อถึงลำดับของคุณ" }
  return (
    <Card>
      <CardHeader title={x.position.fullTitle} subtitle={`${x.field} · ${x.position.unitName}`} />
      {state ? <Status s={state} /> : <p className="text-muted text-[13.5px]">ยังไม่มีการสมัครของคุณในตำแหน่งนี้</p>}
      {a ? (
        <Facts
          rows={[
            ["ชื่อผู้สมัคร", a.name],
            ["ประวัติโดยย่อ", a.background],
            ["ประสบการณ์", `${a.years} ปี`],
            ["ปิดรับสมัคร", thDate(x.closesAt)],
          ]}
        />
      ) : null}
      <h3 className="mt-5 mb-2 text-[15px]">เกณฑ์จำเป็นของตำแหน่งนี้</h3>
      <ul className="flex flex-col gap-2 text-[14px]">
        {x.musts.map((m, i) => (
          <li key={m} className="flex items-start gap-2.5">
            {a?.musts[i] ? <Check className="text-ok mt-0.5 size-4 shrink-0" aria-label="ผ่าน" /> : <X className="text-muted mt-0.5 size-4 shrink-0" aria-label="ยังไม่ผ่าน" />}
            {m}
          </li>
        ))}
      </ul>
    </Card>
  )
}
