import type { BoardBlock, BoardPayeeDto } from "@mofhr/contracts"
import { ChevronDown, X } from "lucide-react"
import type { CSSProperties, ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"

export type Payroll = Extract<BoardBlock, { kind: "payroll" }>
type Cell = Payroll["pay"][string][number]

/** What a month's pay is made of, in the order a payslip has it; the export writes the same lines. */
export const LINES: { key: keyof Cell; label: string }[] = [
  { key: "salary", label: "เงินเดือน" },
  { key: "ot", label: "ค่าล่วงเวลา" },
  { key: "other", label: "รายการอื่น" },
]
export const sumOf = (c: Cell) => c.salary + c.ot + c.other
/** What is owed for the month at `i` of the months shown: the last `owed.months` of them, or all of them. */
export const owedAt = (p: BoardPayeeDto, i: number, shown: number) => (p.owed && i >= shown - p.owed.months ? p.owed.amount : 0)
export const n = (x: number) => x.toLocaleString("en-US")
/** Nothing that month is a dash, so a line of zeros does not read as figures. */
const orDash = (x: number) => (x ? n(x) : <span className="text-muted">–</span>)

/**
 * The people picked, each a band with what they were paid each month, opened into its lines (the meetings of 22 Dec 2026:
 * a month's figure with overtime in it read as a salary that had gone down). Two blues only: the band and the navy type.
 * Pay that is owed stands under the lines and is never in the sums. On a phone the name takes a row of its own, so the
 * months keep their width.
 */
export function PayrollTable({ b, people, folded, onFold, onRemove }: { b: Payroll; people: BoardPayeeDto[]; folded: string[]; onFold?: (id: string) => void; onRemove?: (id: string) => void }) {
  const months = b.months.length
  const rows = people.map((p) => ({ p, cells: b.pay[p.id] ?? [] }))
  const monthSum = b.months.map((_, i) => rows.reduce((a, r) => a + sumOf(r.cells[i]!), 0))
  const label = "sticky left-0 z-[1] text-left"
  const num = "px-1 text-right tabular-nums sm:px-3"

  return (
    <div className="overflow-x-auto">
      <table style={{ "--months": months } as CSSProperties} className="w-full min-w-[calc(5rem+(var(--months)+1)*3.65rem)] table-fixed border-separate border-spacing-0 text-[13px] sm:min-w-[calc(20.5rem+(var(--months)+1)*5.25rem)] sm:text-[14px]">
        <caption className="sr-only">ค่าตอบแทนรายเดือน แยกตามรายการ เป็นบาท</caption>
        <colgroup>
          <col className="w-20 sm:w-[18rem]" />
          {b.months.map((m) => (
            <col key={m.label} />
          ))}
          <col />
          {onRemove ? <col className="w-0 sm:w-10" /> : null}
        </colgroup>
        <thead>
          <tr className="text-muted text-[13px]">
            <th scope="col" className={cn(label, "bg-surface py-2 pl-2 align-bottom font-normal sm:pl-3")}>
              บาทต่อเดือน
            </th>
            {b.months.map((m) => (
              <th key={m.label} scope="col" className={cn(num, "py-2 align-bottom", m.now ? "text-primary font-bold" : "font-medium")}>
                {/* the month under way: its overtime is counted to today, so it may still grow */}
                {m.now ? <span className="block text-xs leading-[1.4] font-normal">ถึงวันนี้</span> : null}
                {m.label}
              </th>
            ))}
            <th scope="col" className={cn(num, "py-2 align-bottom font-medium")}>
              รวม
            </th>
            {onRemove ? <td className="max-sm:hidden" /> : null}
          </tr>
        </thead>
        {rows.map(({ p, cells }, at) => {
          const open = !folded.includes(p.id)
          const band = "bg-selected"
          return (
            <tbody key={p.id}>
              {at ? (
                <tr aria-hidden>
                  <td colSpan={months + 3} className="h-3" />
                </tr>
              ) : null}
              <tr className="sm:hidden">
                <td colSpan={months + 2} className={cn(band, "rounded-t-control px-2 pt-3")}>
                  <span className="flex items-start gap-1">
                    <Who p={p} open={open} onFold={onFold} />
                    {onRemove ? <Remove p={p} onRemove={onRemove} /> : null}
                  </span>
                </td>
              </tr>
              <tr className="font-semibold">
                <th scope="rowgroup" className={cn(band, label, "py-3 pl-2 font-semibold sm:rounded-l-control sm:pl-3 max-sm:rounded-bl-control")}>
                  <span className="sm:hidden">ได้รับ</span>
                  <span className="max-sm:hidden">
                    <Who p={p} open={open} onFold={onFold} />
                  </span>
                </th>
                {cells.map((c, i) => (
                  <td key={i} className={cn(band, num, "py-3")}>
                    {n(sumOf(c))}
                  </td>
                ))}
                <td className={cn(band, num, "text-primary py-3 font-bold", onRemove ? "max-sm:rounded-br-control" : "rounded-br-control sm:rounded-r-control")}>{n(cells.reduce((a, c) => a + sumOf(c), 0))}</td>
                {onRemove ? (
                  <td className={cn(band, "rounded-r-control pr-1 text-center max-sm:hidden")}>
                    <Remove p={p} onRemove={onRemove} />
                  </td>
                ) : null}
              </tr>
              {open
                ? LINES.map((l) => (
                    <Line key={l.key} label={l.label} hint={l.key === "other" ? p.other : undefined} cells={cells.map((c) => c[l.key])} remove={Boolean(onRemove)} />
                  ))
                : null}
              {open && p.owed ? (
                <Line label="ค้างจ่าย" hint="ยังไม่รวมในยอดที่ได้รับ" cells={cells.map((_, i) => owedAt(p, i, months))} total={p.owed.total} under={`${p.owed.months} เดือน`} remove={Boolean(onRemove)} warn />
              ) : null}
            </tbody>
          )
        })}
        {rows.length > 1 ? (
          <tfoot>
            <tr className="font-semibold">
              <th scope="row" className={cn(label, "bg-surface py-3 pl-2 font-semibold sm:pl-3")}>
                รวม {n(rows.length)} คน
              </th>
              {monthSum.map((x, i) => (
                <td key={i} className={cn(num, "py-3")}>
                  {n(x)}
                </td>
              ))}
              <td className={cn(num, "text-primary py-3 font-bold")}>{n(monthSum.reduce((a, x) => a + x, 0))}</td>
              {onRemove ? <td className="max-sm:hidden" /> : null}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  )
}

/** One line of a person's pay under their band. */
function Line({ label, hint, cells, total, under, remove, warn = false }: { label: string; hint?: string; cells: number[]; total?: number; under?: string; remove: boolean; warn?: boolean }) {
  const cell = "border-line border-b px-1 py-2 text-right align-top tabular-nums sm:px-3"
  return (
    <tr className={warn ? "text-warn" : "text-ink-2"}>
      <th scope="row" className="border-line bg-surface sticky left-0 z-[1] border-b py-2 pr-1 pl-2 text-left align-top font-normal sm:pl-[5.25rem]">
        {label}
        {hint ? <span className={cn("block text-xs", !warn && "text-muted")}>{hint}</span> : null}
      </th>
      {cells.map((x, i) => (
        <td key={i} className={cell}>
          {orDash(x)}
        </td>
      ))}
      <td className={cell}>
        {orDash(total ?? cells.reduce((a, x) => a + x, 0))}
        {under ? <span className="block text-xs">{under}</span> : null}
      </td>
      {remove ? <td className="border-line border-b max-sm:hidden" /> : null}
    </tr>
  )
}

/** Whose band it is: a press opens and folds their lines, when the page lets it. */
function Who({ p, open, onFold }: { p: BoardPayeeDto; open: boolean; onFold?: (id: string) => void }) {
  const body: ReactNode = (
    <>
      <Avatar name={p.name} src={p.photo} className="size-9" />
      <span className="min-w-0 flex-1">
        <span className="text-ink block text-[14px] leading-[1.45] font-semibold"><PersonName name={p.name} /></span>
        <span className="text-muted block text-xs font-normal">{p.post}</span>
        {p.owed ? (
          <Pill tone="warn" className="mt-1.5 whitespace-normal!">
            ค้างจ่ายตั้งแต่ {p.owed.since} รวม {n(p.owed.total)} บาท
          </Pill>
        ) : null}
      </span>
    </>
  )
  if (!onFold) return <span className="flex items-start gap-2.5">{body}</span>
  return (
    <button type="button" aria-expanded={open} aria-label={`${open ? "พับ" : "กาง"}รายละเอียดของ${p.name}`} onClick={() => onFold(p.id)} className="flex w-full items-start gap-2 text-left">
      <ChevronDown className={cn("text-primary mt-2 size-4 shrink-0 transition-transform", !open && "-rotate-90")} aria-hidden />
      {body}
    </button>
  )
}

function Remove({ p, onRemove }: { p: BoardPayeeDto; onRemove: (id: string) => void }) {
  return (
    <button type="button" onClick={() => onRemove(p.id)} aria-label={`เอา${p.name}ออก`} data-tip="เอาออกจากที่เลือก" className="text-muted hover:text-ink hover:bg-surface inline-grid size-8 shrink-0 place-items-center rounded-full">
      <X className="size-4" aria-hidden />
    </button>
  )
}
