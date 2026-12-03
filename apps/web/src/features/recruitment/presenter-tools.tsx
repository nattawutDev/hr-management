import { FastForward } from "lucide-react"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { autoRun } from "./actions"

/** [mock] Shortcuts for whoever presents: the flow has 61 boxes, too many to click through live. */
export function PresenterTools({ caseNo }: { caseNo: string }) {
  return (
    <details className="bg-sand border-warn-dot/40 rounded-control border px-3 py-2">
      <summary className="text-warn flex items-center gap-2 text-[13px] font-semibold" data-tip="ทางลัดสำหรับผู้นำเสนอ: เดินงานข้ามหลายขั้นในคลิกเดียว (flow มี 61 กล่อง)">
        <FastForward className="size-4" aria-hidden />
        เครื่องมือผู้นำเสนอ
        <MockTag />
      </summary>
      <div className="mt-2 flex flex-wrap gap-2">
        {(
          [
            ["one", "เดินต่อ 1 ขั้น"],
            ["appoint", "เดินถึงขั้นสั่งบรรจุ"],
            ["end", "เดินจนจบ"],
          ] as const
        ).map(([until, label]) => (
          <form key={until} action={autoRun.bind(null, caseNo, until)}>
            <SubmitButton variant="outline" size="sm" pendingLabel="กำลังเดิน…">
              {label}
            </SubmitButton>
          </form>
        ))}
      </div>
    </details>
  )
}
