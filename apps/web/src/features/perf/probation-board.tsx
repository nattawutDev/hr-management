import type { WorkSummaryDto } from "@mofhr/contracts"
import { PeopleBoard } from "./people-board"

/** The periods of a trial, by the last box of the SA's flow PRB in each: set up, the trial itself, the assessment, the order. */
const PERIODS = [
  { key: "setup", name: "เตรียมการทดลอง", to: 5 },
  { key: "trial", name: "ทดลองปฏิบัติหน้าที่", to: 10 },
  { key: "assess", name: "ประเมินผล", to: 13 },
  { key: "order", name: "คำสั่งและแจ้งผล", to: 99 },
]
const periodOf = (box: string | undefined) => {
  const n = Number(/^PRB-(\d+)/.exec(box ?? "")?.[1] ?? 99)
  // the authority's decision at PRB-13-D1 and D2 is of the order, not of the committee's assessment
  return box?.startsWith("PRB-13-D") ? "order" : PERIODS.find((p) => n <= p.to)!.key
}

/** The people on trial, on the board the rounds of evaluation use: one look for the two tabs of the page. */
export function ProbationBoard({ items, onlyMine }: { items: WorkSummaryDto[]; onlyMine: boolean }) {
  return (
    <PeopleBoard
      label="ผู้ทดลองปฏิบัติหน้าที่ราชการ"
      columns={PERIODS.map(({ key, name }) => ({ key, name }))}
      onlyMine={onlyMine}
      people={items.map((i) => ({
        id: i.no, href: `/work/probation/${i.no}`, name: i.person?.name ?? i.title, sub: `${i.person?.title ?? i.kindName} · ${i.no}`, unit: "", photo: i.person?.photo ?? null,
        column: i.status === "done" ? "order" : periodOf(i.waiting[0]?.box), step: i.status === "done" ? (i.ended ?? "เสร็จสิ้น") : i.mine ? (i.waiting[0]?.title ?? "") : `รอ${i.waiting[0]?.laneName ?? ""}: ${i.waiting[0]?.title ?? ""}`,
        mine: i.mine, total: null, level: null, pct: null,
      }))}
    />
  )
}
