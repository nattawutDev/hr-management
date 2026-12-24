import type { PerfRoundDto } from "@mofhr/contracts"
import { Check } from "lucide-react"
import Link from "next/link"
import { mayOpen } from "@/shared/lib/access"
import { currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { SETUP, setupLeft } from "./setup"

export const INPUT = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-3 py-2 text-[14px] outline-none focus:ring-4 disabled:bg-surface-muted disabled:text-ink-2"
export const CELL_INPUT = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-2 py-1.5 text-[13.5px] outline-none focus:ring-4"

export type RoundPage = "criteria" | "kpis" | "competencies" | "forms" | "overview"

/**
 * The order of a round, as the lead put it (21 Dec 2026: "ต้องตั้งรอบการประเมินก่อน ตั้งตัวชี้วัด ตั้งสมรรถนะ และจะมี
 * ใบประเมินเพื่อประเมินแต่ละคน"), then the round's own end: each step a link to the page it is done on, ticked when done; a step
 * whose page the role may not open is read only. The indicators and the competencies may be set in either order, so while
 * either waits it is lit as the one to do now, both of them at first, and a line under the steps says so.
 */
export async function RoundNav({ r, at }: { r: PerfRoundDto; at: RoundPage }) {
  const through = r.forms > 0 && r.formsDone === r.forms
  const steps: { key: RoundPage | "end"; name: string; note: string; href: string; done: boolean }[] = [
    { key: "criteria", name: "ตั้งรอบและหลักเกณฑ์", note: `สัดส่วน ${r.criteria.kpiShare}:${100 - r.criteria.kpiShare}`, href: `/perf/${r.no}/criteria`, done: r.setup.criteria },
    { key: "kpis", name: SETUP.kpis.name, note: r.setup.kpis ? `${r.kpis.length} ตัวชี้วัด` : "คลังและการถ่ายทอด", href: `/perf/${r.no}/kpis`, done: r.setup.kpis },
    { key: "competencies", name: SETUP.competencies.name, note: r.setup.competencies ? `${r.competencies.length} สมรรถนะ` : "มาตรวัดและระดับ", href: `/perf/${r.no}/competencies`, done: r.setup.competencies },
    { key: "forms", name: SETUP.forms.name, note: r.setup.forms ? `${r.forms} ใบ` : "รายชื่อจาก DPIS 6", href: `/perf/${r.no}/forms`, done: r.setup.forms },
    { key: "overview", name: "ประเมินรายบุคคล", note: r.setup.forms ? `เสร็จ ${r.formsDone}/${r.forms} ใบ` : "ข้อตกลงถึงเห็นชอบ", href: `/perf/${r.no}`, done: through },
    { key: "end", name: "กลั่นกรองและประกาศผล", note: r.stage === "done" ? "ปิดรอบแล้ว" : through ? r.stageName : "หลังเห็นชอบครบทุกใบ", href: `/perf/${r.no}?view=overview#round-end`, done: r.stage === "done" },
  ]
  const role = await currentRole()
  const next = steps.find((s) => !s.done)
  const free: string[] = r.setup.criteria ? setupLeft(r) : []
  return (
    <nav aria-label="ขั้นตอนของรอบการประเมิน">
      <ol className="glass border-glass-edge shadow-soft rounded-card grid grid-cols-2 gap-2 border p-2 sm:grid-cols-3 xl:grid-cols-6">
        {steps.map((s, i) => {
          const state = s.done ? "done" : s === next || free.includes(s.key) ? "now" : "todo"
          const here = s.key === at
          const box = cn("flex h-full items-start gap-2.5 rounded-control px-2.5 py-2", here && "bg-highlight-bg ring-highlight/30 ring-1")
          const body = (
            <>
                <span className={cn("mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold", state === "done" ? "bg-ok-dot text-primary-fg" : state === "now" ? "bg-primary text-primary-fg" : "border-line-strong text-muted border")}>
                  {state === "done" ? <Check className="size-3.5" aria-label="เสร็จแล้ว" /> : i + 1}
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-[13px] leading-[1.4] text-balance", state === "todo" ? "text-muted" : "font-semibold", here && "text-highlight")}>{s.name}</span>
                  <span className="text-muted block text-xs leading-[1.5] text-balance">{s.note}</span>
                </span>
            </>
          )
          return (
            <li key={s.key} className="min-w-0">
              {mayOpen(role, s.href) ? (
                <Link href={s.href} aria-current={here ? "page" : undefined} className={cn(box, "hover:bg-surface-muted transition-colors")}>
                  {body}
                </Link>
              ) : (
                <span className={box}>{body}</span>
              )}
            </li>
          )
        })}
      </ol>
      {free.length > 1 ? <p className="text-ink-2 mt-2 px-1 text-[13px]">{SETUP.kpis.name}หรือสมรรถนะก่อนก็ได้ ครบทั้งสองอย่างแล้วสร้างใบประเมินให้ทุกคนได้ในครั้งเดียว</p> : null}
    </nav>
  )
}

/** The SA's boxes a page carries out, folded away: a screen says what to do, the box's own words sit here. */
export function BoxDetails({ boxes, ids }: { boxes: Record<string, string>; ids: string[] }) {
  const shown = ids.filter((id) => boxes[id])
  if (!shown.length) return null
  return (
    <details className="text-[13px]">
      <summary className="text-muted hover:text-ink inline-flex cursor-pointer items-center gap-1.5">รายละเอียดขั้นตอน</summary>
      <ul className="text-ink-2 mt-2 flex flex-col gap-1">
        {shown.map((id) => (
          <li key={id}>
            <span className="text-muted font-mono text-xs">{id}</span> {boxes[id]}
          </li>
        ))}
      </ul>
    </details>
  )
}
