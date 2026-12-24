import type { CaseDetailDto, StepViewDto } from "@mofhr/contracts"
import { CircleAlert, CircleCheckBig, X } from "lucide-react"
import Link from "next/link"
import { LinkButton, buttonClass } from "@/shared/ui/button"
import { Dock } from "@/shared/ui/dock"

/** Who has a waiting step now, as this page's reader would say it. */
const holder = (s: StepViewDto): string => (s.system ? "ระบบ" : s.canAct ? "คุณ" : s.laneName)

/**
 * What the press on a step did, at the foot of the page (`Dock`): what was recorded, what comes next and who has it now
 * (the review of 16 Dec 2569; the other systems have said it since 24 Dec 2026, `features/work/sent-dock.tsx`). `sent`
 * is the box just done, or "start" for a case just opened; `late` when someone else had done it before the press. Put it
 * last on the page.
 */
export function SentDock({ k, sent, late = false }: { k: CaseDetailDto; sent: string; late?: boolean }) {
  const done = k.log.find((e) => e.box === sent)
  if (sent !== "start" && !done) return null
  const opened = sent === "start" || sent === "A01"
  // the answer given, or the one thing the step recorded (the list chosen, the day set); a long text, a number still
  // blank and anything more than one are read in the history
  const one = done?.data.length === 1 ? done.data[0]! : null
  const said = done?.said ?? (one && one.value.length <= 60 && !one.value.includes("...") ? `${one.label} ${one.value}` : null)
  const [next, ...more] = k.active
  const Mark = late ? CircleAlert : CircleCheckBig
  return (
    <Dock
      key={k.log.length}
      visual={<Mark className="size-6 shrink-0" aria-hidden />}
      title={late ? `มีผู้ทำขั้นนี้ไปก่อนแล้ว${said ? `: ${said}` : ""}` : opened ? `${sent === "A01" ? "แจ้งตำแหน่งว่างแล้ว " : ""}เปิดงานสรรหา ${k.no} แล้ว` : `บันทึกแล้ว${said ? `: ${said}` : ""}`}
      note={
        <>
          {late ? <span className="block">ที่คุณกดเมื่อครู่ไม่ได้บันทึก</span> : null}
          {!next ? (
            "งานสรรหานี้สิ้นสุดแล้ว"
          ) : more.length ? (
            <>
              <span className="block">งานที่รออยู่ {k.active.length} งาน</span>
              {k.active.map((s) => (
                <span key={s.id} className="block">
                  {holder(s)}: {s.task.title}
                </span>
              ))}
            </>
          ) : (
            `${holder(next) === "คุณ" ? "ขั้นต่อไปเป็นของคุณ" : `ขั้นต่อไปอยู่ที่ ${holder(next)}`}: ${next.task.title}`
          )}
        </>
      }
    >
      <LinkButton href="/tasks" variant="inverse-outline">
        งานของฉัน
      </LinkButton>
      <Link href={`/recruitment/${k.no}`} replace scroll={false} aria-label="ปิดข้อความนี้" data-tip="ปิดข้อความนี้" className={buttonClass("inverse-quiet", "md", "px-2.5!")}>
        <X className="size-4" aria-hidden />
      </Link>
    </Dock>
  )
}
