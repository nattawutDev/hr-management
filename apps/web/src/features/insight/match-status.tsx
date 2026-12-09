import type { MatchPersonDto } from "@mofhr/contracts"
import { Check, Flag, X } from "lucide-react"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Card } from "@/shared/ui/card"
import { MockTag } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { importNomination, replyNomination, withdrawNomination } from "./actions"
import { ImportButton } from "./match-import"
import { consentFrom, importBlock } from "./match-ui"

type State = "done" | "now" | "todo" | "stop"

/**
 * Where the person stands for this post (SANHA 01c ⑧): system screening → added to the list → consent from the home
 * agency → into the post. Each step that waits on someone carries its action here, so nobody has to look for it.
 */
export function StatusCard({ p }: { p: MatchPersonDto }) {
  const c = p.candidate
  const n = c.nomination
  const from = consentFrom(c)
  const steps: { title: string; note: string; state: State }[] = [
    { title: "คัดกรองโดยระบบ", note: `ความเหมาะสม ${c.score}% · ผ่านเงื่อนไขพื้นฐานของตำแหน่ง`, state: "done" },
    { title: "เพิ่มในรายชื่อคัดสรร", note: n ? `${thDate(n.createdAt)} · โดย ${n.byName}` : "ยังไม่ได้เสนอชื่อ", state: n ? "done" : "now" },
    {
      title: "ขอความยินยอมจากต้นสังกัด",
      note: !n ? from : n.status === "consent" ? `${from} · รอตอบกลับ` : n.status === "declined" ? `${from} ไม่ยินยอม · ${thDate(n.decidedAt!)}` : `${from} ยินยอม · ${thDate(n.decidedAt!)}`,
      state: !n ? "todo" : n.status === "consent" ? "now" : n.status === "declined" ? "stop" : "done",
    },
    { title: "นำเข้าตำแหน่งว่าง", note: `${p.position.fullTitle} · ${p.position.unitName}`, state: n?.status === "approved" ? "now" : n?.status === "imported" ? "done" : "todo" },
  ]
  const block = importBlock(p, c)
  return (
    <Card>
      <div id="status" className="scroll-mt-24" />
      <h2 className="mb-4 flex items-center gap-2 text-[16px]">
        <Flag className="text-primary size-4" aria-hidden />
        สถานะในกระบวนการ
      </h2>
      <ol className="flex flex-col">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-3 pb-4 last:pb-0">
            {i < steps.length - 1 ? <span className={cn("absolute top-7 bottom-0 left-[13px] w-0.5", s.state === "done" ? "bg-ok-dot" : "bg-line")} aria-hidden /> : null}
            <span
              className={cn(
                "relative grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-bold",
                s.state === "done" ? "bg-ok text-primary-fg" : s.state === "now" ? "bg-primary text-primary-fg ring-selected ring-4" : s.state === "stop" ? "bg-danger text-primary-fg" : "border-line-strong bg-surface text-muted border-2",
              )}
            >
              {s.state === "done" ? <Check className="size-4" aria-hidden /> : s.state === "stop" ? <X className="size-4" aria-hidden /> : i + 1}
            </span>
            <span className="min-w-0 pt-0.5">
              <span className={cn("block text-[14px] font-semibold", s.state === "todo" && "text-muted")}>{s.title}</span>
              <span className="text-muted block text-xs">{s.note}</span>
            </span>
          </li>
        ))}
      </ol>

      <div className="border-line mt-4 border-t pt-4">
        {!p.canNominate ? (
          <p className="text-muted text-[13px]">ขั้นตอนนี้ดำเนินการโดย ส่วนบริหารงานบุคคล (สบค.)</p>
        ) : !n || n.status === "declined" ? (
          <div className="flex flex-col gap-2">
            <p className="text-[13px]">{n ? "ต้นสังกัดไม่ยินยอม เสนอชื่อใหม่ได้ หรือเลือกคนอื่นจากรายชื่อ" : "ขั้นต่อไป: นำเข้าตำแหน่งว่าง ระบบจะส่งคำขอความยินยอมถึงต้นสังกัด"}</p>
            <ImportButton position={p.position} c={c} block={block} className="w-full" />
            {block ? <p className="text-muted text-xs">{block}</p> : null}
          </div>
        ) : n.status === "consent" ? (
          <div className="flex flex-col gap-2">
            <p className="flex flex-wrap items-center gap-2 text-[13px]">
              ระบบจริงจะรับคำตอบจาก{from}ผ่าน Integration Hub
              <MockTag tip="ต้นแบบยังไม่เชื่อมระบบของต้นสังกัด ใช้ปุ่มนี้ตอบแทนเพื่อสาธิต">ตอบแทนต้นสังกัด (จำลอง)</MockTag>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <form action={replyNomination.bind(null, n.id, true)}>
                <SubmitButton size="sm" className="w-full" pendingLabel="กำลังบันทึก…">
                  ต้นสังกัดยินยอม
                </SubmitButton>
              </form>
              <form action={replyNomination.bind(null, n.id, false)}>
                <SubmitButton size="sm" variant="outline" className="w-full" pendingLabel="กำลังบันทึก…">
                  ไม่ยินยอม
                </SubmitButton>
              </form>
            </div>
            <form action={withdrawNomination.bind(null, n.id)}>
              <SubmitButton size="sm" variant="quiet" className="w-full" pendingLabel="กำลังยกเลิก…">
                ยกเลิกคำขอ
              </SubmitButton>
            </form>
          </div>
        ) : n.status === "approved" ? (
          <div className="flex flex-col gap-2">
            <p className="text-[13px]">
              ต้นสังกัดยินยอมแล้ว กดนำเข้าเพื่อให้ {c.name} ดำรงตำแหน่งนี้
              <span className="text-muted block text-xs">{c.inOrg ? `ตำแหน่งเดิมที่${c.unitName}จะกลายเป็นตำแหน่งว่าง และบันทึกการย้ายในทะเบียนประวัติ` : `ระบบสร้างทะเบียนประวัติรับโอนจาก${c.deptName} (ข้อมูลจำลอง)`}</span>
            </p>
            <form action={importNomination.bind(null, n.id)}>
              <SubmitButton className="w-full" pendingLabel="กำลังนำเข้า…">
                นำเข้าตำแหน่งว่าง
              </SubmitButton>
            </form>
            <form action={withdrawNomination.bind(null, n.id)}>
              <SubmitButton size="sm" variant="quiet" className="w-full" pendingLabel="กำลังยกเลิก…">
                ยกเลิกคำขอ
              </SubmitButton>
            </form>
          </div>
        ) : null}
      </div>
    </Card>
  )
}
