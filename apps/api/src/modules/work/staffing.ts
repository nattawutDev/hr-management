import type { PositionDto, WorkFieldDto } from "@mofhr/contracts"
import { fiscalOf } from "./boards/board.data"
import { OFFICE } from "./papers/paper"

/**
 * บริหารกำลังคน: what a plan covers. Its first step (W01) has the staff "เลือกปีงบประมาณ สังกัด และประเภทบุคลากรที่จะ
 * ตรวจสอบ", so the year and the division are picked from lists, the divisions as the chart has them today, and the plan's
 * name says what was picked: two plans of one year used to read the same in every list. Pure: `staffing.spec.ts`.
 */
const YEAR = "ปีงบประมาณ"
const UNIT = "สังกัด"
const TYPE = "ประเภทบุคลากร (ข้าราชการ / พนักงานราชการ / ลูกจ้างประจำ / ลูกจ้างชั่วคราว)"
export const WHOLE = "ทั้งสำนักงาน"
const USUAL = "ข้าราชการ"

type Post = Pick<PositionDto, "unitId" | "unitName"> & { occupant: unknown }

/** The divisions of the office with their vacant posts, by the letters their units' codes begin with, in the chart's order. */
export function divisionsOf(posts: Post[]): { name: string; vacant: number }[] {
  const by = new Map<string, { name: string; vacant: number }>()
  for (const p of posts) {
    const id = /^[a-z]+/.exec(p.unitId)?.[0] ?? p.unitId
    const d = by.get(id) ?? { name: p.unitName, vacant: 0 }
    // the division's own name, where its first post in the list belongs to a unit under it
    if (p.unitId === id) d.name = p.unitName
    d.vacant += p.occupant ? 0 : 1
    by.set(id, d)
  }
  return [...by.values()].filter((d) => d.name !== OFFICE)
}

/** W01's fields: this fiscal year or the next, the whole office or one division, and the kind of staff as the file asks it. */
export function staffingFields(asks: WorkFieldDto[], posts: Post[], day: string): WorkFieldDto[] {
  const { year } = fiscalOf(day)
  const pick: Record<string, string[]> = { [YEAR]: [String(year), String(year + 1)], [UNIT]: [WHOLE, ...divisionsOf(posts).map((d) => d.name)] }
  return asks.map((f) => (pick[f.key] ? { ...f, kind: "select" as const, options: pick[f.key]!, value: f.value || pick[f.key]![0]! } : f))
}

/** "ปีงบประมาณ 2570 · สำนักบริหารกลาง": the year, then whatever is not the usual, the whole office's civil servants. */
export function staffingTitle(values: Record<string, string>, day: string): string {
  const year = /\d{4}/.exec(values[YEAR] ?? "")?.[0] ?? String(fiscalOf(day).year)
  const unit = values[UNIT]?.trim()
  const type = values[TYPE]?.trim()
  return [`ปีงบประมาณ ${year}`, unit && unit !== WHOLE ? unit : "", type && type !== USUAL ? type : ""].filter(Boolean).join(" · ")
}

/** [mock] What the demo's plans recorded: the office's, and one of the division with the most vacant posts. */
export function staffingSample(box: string, whole: boolean, posts: Post[], day: string): Record<string, string> {
  const unit = whole ? WHOLE : (divisionsOf(posts).toSorted((a, b) => b.vacant - a.vacant)[0]?.name ?? WHOLE)
  switch (box) {
    case "W01":
      return { [YEAR]: String(fiscalOf(day).year), [UNIT]: unit, [TYPE]: USUAL }
    case "W03":
      return { ข้อสังเกตจากการวิเคราะห์: whole ? "ตำแหน่งว่างส่วนใหญ่เป็นระดับปฏิบัติการและปฏิบัติงาน" : "มีตำแหน่งว่างมากกว่าหน่วยงานอื่นในสำนักงาน" }
    case "W04":
      return { "สาเหตุความต้องการ (เกษียณ / โอน / ลาออก / กำหนดใหม่)": "เกษียณ", แผนความต้องการกำลังคน: "บรรจุตำแหน่งว่างที่พร้อมสรรหาก่อน แล้วเตรียมคนทดแทนผู้ที่จะเกษียณในปีงบประมาณหน้า" }
  }
  return {}
}
