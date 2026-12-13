// The SA's flow as data. Box text, lanes and routes are parsed from the SA's files by
// scripts/build-flow.py into sa-flow.json; this file only gives that data a shape and reads routes.
import type { LaneKey } from "@mofhr/contracts"
import raw from "./sa-flow.json"

export type StepKind = "start" | "step" | "dec" | "end" | "sys" | "pend" | "alt" | "prop"
export interface FlowIssue {
  ph: string
  no: string
  title: string
  ask: string
}
export interface Link {
  to: string
  /** Text before the first arrow of a decision branch ("พบ", "ไม่พบ"). */
  label: string
  note: string
  /** A dashed line in the diagram: a side record, not the next task. */
  dashed: boolean
}
export interface Step {
  id: string
  ph: string
  spk: number | null
  text: string
  lane: string
  lk: Exclude<LaneKey, "auto">
  sym: string
  next: string
  tag: string
  kind: StepKind
  pend: boolean
  /** A box the SA marks "Flow เดิม": the earlier flow of the competitive exam, followed until the new one comes. */
  legacy?: boolean
  t1: { orig: string; rule: string; cond: string } | null
  issues: FlowIssue[]
  main: Link[]
  side: Link[]
}
export interface Flow {
  byId: Map<string, Step>
  steps: Step[]
  channels: { name: string; rule: string }[]
  source: string[]
}

/** "มี → A05 · ไม่มี → A04" → two labelled links · "A22 · A24 (เส้นประ)" → one main, one dashed. */
export function parseNext(next: string): Link[] {
  if (!next || next === "—") return []
  const links: Link[] = []
  for (const part of next.split(" · ")) {
    const found = part.match(/\b[AB]\d{2}\b/g)
    if (!found) continue
    const to = found[found.length - 1]!
    const arrow = part.indexOf("→")
    const note = part.slice(part.lastIndexOf(to) + to.length).replace("(เส้นประ)", "").trim().replace(/^\(|\)$/g, "")
    links.push({ to, label: arrow > 0 ? part.slice(0, arrow).trim() : "", note, dashed: part.includes("เส้นประ") })
  }
  return links
}

export function buildFlow(data: { source: string[]; steps: unknown[]; channels: { name: string; rule: string }[] }): Flow {
  const steps = (data.steps as Omit<Step, "main" | "side">[]).map((s) => {
    const links = parseNext(s.next)
    // an end box that says in its own text where the flow goes on ("→ M3B B38"), with nothing in its route column:
    // the text is followed (A34, the end of Phase A of the competitive exam)
    const on = s.kind === "end" && !links.length ? /→ M3B (B\d{2})/.exec(s.text)?.[1] : undefined
    if (on) links.push({ to: on, label: "", note: "", dashed: false })
    return { ...s, main: links.filter((l) => !l.dashed), side: links.filter((l) => l.dashed) }
  })
  return { byId: new Map(steps.map((s) => [s.id, s])), steps, channels: data.channels, source: data.source }
}

export const FLOW: Flow = buildFlow(raw)

/** The channels a case can run through in this engine: (ก) a list of another agency, (ข) the competitive exam. */
export type CaseChannel = "list" | "exam"
/** Boxes of the competitive exam before the appointment: A25–A34 and B38–B42. */
export const isExamBox = (box: string): boolean => {
  const n = Number(box.slice(1))
  return box.startsWith("A") ? n >= 25 && n <= 34 : n >= 38
}
/** The six stages of a case that runs the competitive exam: the same bar, with the middle two in that channel's words. */
export const EXAM_STAGES: { name: string; note: string }[] = [
  { name: "ตำแหน่งว่าง", note: "ขั้นตอนที่ 1" },
  { name: "เลือกช่องทางสรรหา", note: "ผู้บริหารเลือก" },
  { name: "ตั้งกรรมการ รับสมัคร สอบแข่งขัน", note: "ภาค ข และภาค ค" },
  { name: "ขึ้นบัญชี เรียกรายงานตัว", note: "รายงานผลต่อ ก.พ." },
  { name: "สั่งบรรจุ", note: "ขั้นตอนที่ 17" },
  { name: "หลังสั่งบรรจุ 3 แขนง", note: "ขั้นตอนที่ 18 · ทะเบียนประวัติ · ทดลองงาน" },
]

/** Six stages the boxes of channel (ก) fall into, for the progress bar at the top of a case. */
export const STAGES: { name: string; note: string }[] = [
  { name: "ตำแหน่งว่าง", note: "ขั้นตอนที่ 1" },
  { name: "เลือกช่องทางสรรหา", note: "ผู้บริหารเลือก" },
  { name: "ขอใช้บัญชี ตั้งคณะกรรมการ", note: "ขั้นตอนที่ 2–6" },
  { name: "รับสมัคร ประเมิน เรียกรายงานตัว", note: "ขั้นตอนที่ 7–16" },
  { name: "สั่งบรรจุ", note: "ขั้นตอนที่ 17" },
  { name: "หลังสั่งบรรจุ 3 แขนง", note: "ขั้นตอนที่ 18 · ทะเบียนประวัติ · ทดลองงาน" },
]
export function stageOf(box: string): number {
  const n = Number(box.slice(1))
  // the competitive exam: committee, applications and the exam, then the list and the call to report. A31, the end
  // for those who are not listed, belongs to the exam: a case that ends there never reached the stage of the list
  if (isExamBox(box)) return box.startsWith("A") && (n <= 29 || n === 31) ? 2 : 3
  if (box.startsWith("A")) return n <= 4 ? 0 : n <= 6 ? 1 : 2
  if (n === 21) return 4
  return n <= 20 || n === 34 || n === 35 ? 3 : 5
}
