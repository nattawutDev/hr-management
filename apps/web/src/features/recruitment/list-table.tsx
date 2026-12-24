import type { EligibleListDto } from "@mofhr/contracts"
import { Check, Lock, X } from "lucide-react"
import { cn } from "@/shared/lib/cn"
import { Pill } from "@/shared/ui/pill"

/** Where a list stands in this case, in words. */
export function ListState({ list, chosen = false }: { list: EligibleListDto; chosen?: boolean }) {
  // the owner's refusal comes first: a list once chosen and then refused is no longer the one in use
  if (list.refused) return <Pill tone="danger">เจ้าของไม่ให้ใช้</Pill>
  if (chosen) return <Pill tone="ok">บัญชีที่เลือก</Pill>
  return list.usable ? <Pill tone="ok">ใช้ได้</Pill> : <Pill tone="neutral">ใช้ไม่ได้</Pill>
}

/**
 * Every list the search found against the six points the handbook chooses one by, each with what was found and whether
 * it is in order (the review of 16 Dec 2569: the text spoke of six points and the table showed four). With `onPick` the
 * list is chosen here, among those that may be used; without it the table is only read. On a phone each list is a card.
 */
export function ListTable({ lists, picked, onPick }: { lists: EligibleListDto[]; picked?: string; onPick?: (agency: string) => void }) {
  return (
    <div className="pill-sheet overflow-x-auto max-sm:rounded-none! max-sm:border-0! max-sm:p-0!">
      <table className="pill-table pill-tight pill-stack min-w-[940px]">
        <thead>
          <tr>
            <th>เจ้าของบัญชี</th>
            {lists[0]?.points.map((p) => (
              <th key={p.label}>{p.label}</th>
            ))}
            <th>ผล</th>
          </tr>
        </thead>
        <tbody>
          {lists.map((l) => {
            const on = !!onPick && l.agency === picked
            const open = !!onPick && l.usable
            return (
              <tr key={l.agency} data-lit={on || undefined} onClick={open ? () => onPick(l.agency) : undefined} className={cn(open && "cursor-pointer")}>
                <td>
                  <label className={cn("flex items-center gap-2.5 text-[14px] font-semibold", open ? "cursor-pointer" : onPick && "text-idle")}>
                    {onPick ? open ? <input type="radio" name="f.list" value={l.agency} checked={on} onChange={() => onPick(l.agency)} className="accent-primary size-4 shrink-0" /> : <Lock className="size-4 shrink-0" aria-hidden /> : null}
                    <span className="whitespace-nowrap">
                      {l.agency}
                      {onPick && l.best ? <span className="text-primary block text-xs font-semibold">ระบบเสนอ</span> : null}
                    </span>
                  </label>
                </td>
                {l.points.map((p) => (
                  <td key={p.label} data-label={p.label}>
                    <span className="flex items-start gap-1.5">
                      {p.ok ? <Check className="text-ok mt-0.5 size-4 shrink-0" role="img" aria-label="ผ่าน" /> : <X className="text-danger mt-0.5 size-4 shrink-0" role="img" aria-label="ไม่ผ่าน" />}
                      <span className={cn("min-w-0", p.value.length < 24 && "sm:whitespace-nowrap", !p.ok && "text-danger font-medium")}>{p.value}</span>
                    </span>
                  </td>
                ))}
                <td data-label="ผล">
                  <ListState list={l} />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
