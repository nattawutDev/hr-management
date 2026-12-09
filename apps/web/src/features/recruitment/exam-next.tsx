import type { ExamDetailDto, ExamNextDto } from "@mofhr/contracts"
import { ArrowRight } from "lucide-react"
import { num, thDate } from "@/shared/lib/format"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { cancelExam, examAct } from "./actions"

/**
 * "What to do now" on an exam: the step's own action first, said in a sentence, then anything else that is allowed.
 * The meeting of 8 Dec 2026 asked for screens that show what the user does here, not only the process.
 */
export function ExamNext({ exam }: { exam: ExamDetailDto }) {
  const [main, ...rest] = exam.next
  if (exam.status !== "open") return null
  if (!exam.canManage || !main)
    return (
      <section className="bg-surface border-line shadow-soft rounded-card border px-5 py-4 text-[13px]">
        ขั้นนี้เป็นงานของ <b className="font-semibold">ส่วนบริหารงานบุคคล (สบค.)</b>
        <span className="text-muted block text-xs">คุณเปิดดูผู้สมัครและผลได้ แต่ดำเนินการแทนไม่ได้</span>
      </section>
    )
  return (
    <section className="bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-3 border p-5 ring-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="bg-primary text-primary-fg inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold">
          <span className="bg-ok-dot size-1.5 animate-pulse rounded-full" aria-hidden />
          สิ่งที่ต้องทำตอนนี้
        </span>
        {main.mock ? <MockTag tip="วันสอบยังมาไม่ถึงและยังไม่มีระบบบันทึกคะแนน ระบบจะสร้างคะแนนสมมติให้เพื่อสาธิตขั้นถัดไป">คะแนนสมมติ</MockTag> : null}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="text-[17px]">{main.label}</h2>
          <p className="text-ink-2 mt-0.5 text-[13.5px]">{main.blocked ?? main.hint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {rest.map((n) => (
            <Act key={n.action} exam={exam} n={n} primary={false} />
          ))}
          <Act key={main.action} exam={exam} n={main} primary />
        </div>
      </div>
      <div className="border-line text-muted flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs">
        <span>ทุกขั้นบันทึกในเหตุการณ์ของการสอบ แก้ย้อนหลังไม่ได้</span>
        <ConfirmButton action={cancelExam.bind(null, exam.no)} label="ยกเลิกการสอบ" title="ยกเลิกการสอบ" confirm="ยกเลิกการสอบ" danger variant="quiet" size="sm" className="text-danger!">
          <p>
            ยกเลิกการสอบแข่งขัน <b>{exam.position.fullTitle}</b> ({exam.no}) ผู้สมัคร {num(exam.applicants)} คนจะไม่ได้เข้าสอบ
          </p>
          <p className="text-muted text-xs">ตำแหน่งเลขที่ {exam.position.no} จะกลับมาว่างและเลือกช่องทางสรรหาใหม่ได้ ยกเลิกแล้วกู้คืนไม่ได้</p>
        </ConfirmButton>
      </div>
    </section>
  )
}

/** Steps that others will see or that cannot be taken back confirm first; a check or a score entry just runs. */
function Act({ exam, n, primary }: { exam: ExamDetailDto; n: ExamNextDto; primary: boolean }) {
  const action = examAct.bind(null, exam.no, n.action)
  const variant = primary ? "primary" : "outline"
  const label = (
    <>
      {n.label}
      {primary ? <ArrowRight className="size-4" aria-hidden /> : null}
    </>
  )
  if (n.action === "check" || n.action === "written" || n.action === "interview")
    return (
      <form action={action} data-tip={n.blocked ?? n.hint}>
        <SubmitButton variant={variant} disabled={Boolean(n.blocked)} pendingLabel={n.action === "check" ? "กำลังตรวจ…" : "กำลังบันทึก…"}>
          {label}
        </SubmitButton>
      </form>
    )
  const s = exam.schedule
  return (
    <ConfirmButton action={action} label={label} title={n.label} confirm={n.action === "appoint" ? "ประกาศผลและบรรจุ" : "ยืนยัน"} variant={variant} blocked={n.blocked} tip={n.hint}>
      <p>{n.hint}</p>
      {n.action === "close" ? <p className="text-muted text-xs">หลังปิดแล้วเปิดรับเพิ่มไม่ได้ ผู้ที่ยังรอตรวจคุณสมบัติจะถูกตรวจในขั้นถัดไป</p> : null}
      {n.action === "announce" ? <p className="text-muted text-xs">กำหนดสอบข้อเขียน {thDate(s.writtenAt)} ผู้ไม่ผ่านคุณสมบัติจะไม่มีชื่อในประกาศ</p> : null}
      {n.action === "appoint" ? <p className="text-muted text-xs">ระบบจะสร้างทะเบียนประวัติของผู้ได้รับการบรรจุ (สถานะทดลองปฏิบัติหน้าที่ราชการ) และตำแหน่งเลขที่ {exam.position.no} จะมีผู้ครอง ในระบบจริงขั้นนี้ต้องมีคำสั่งของผู้มีอำนาจตามมาตรา 57</p> : null}
    </ConfirmButton>
  )
}
