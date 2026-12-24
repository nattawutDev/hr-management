import type { LastPaidDto } from "@mofhr/contracts"
import { ArrowUpRight, CircleCheck } from "lucide-react"
import Link from "next/link"
import { num } from "@/shared/lib/format"
import { LinkPending } from "@/shared/ui/link-pending"
import { Chip, CornerLink, DashCard } from "./dash-cards"

/**
 * The last payment made (the meeting of 21 Dec 2026: how much, that it is complete, and that the figures come from the
 * Comptroller General's Department): the month before the one under way, added up from the pay page. Only for a role that
 * may open that page (`dash-layout.ts`). [mock] The figures, that everyone was paid, and the link with that department.
 * `none`: no month of this fiscal year is paid yet (October); null: the figures could not be read, which is not the same.
 */
export function PaidCard({ paid: p, size }: { paid: LastPaidDto | "none" | null; size: "s" | "m" }) {
  const corner = <CornerLink href="/work/pay" label="ดูบริหารวงเงินและค่าตอบแทน" />
  if (!p || p === "none")
    return (
      <DashCard title="จ่ายเงินล่าสุด" aside={corner}>
        <p className="text-muted text-[13.5px]">{p ? "ปีงบประมาณนี้ยังไม่มีเดือนที่จ่ายแล้ว" : "ยังอ่านข้อมูลการจ่ายเงินไม่ได้ ลองเปิดหน้านี้อีกครั้ง"}</p>
      </DashCard>
    )
  const change = p.before ? p.total - p.before.total : 0
  const total = (
    <p className="flex items-baseline gap-2">
      <span className="text-[34px] leading-none font-semibold tabular-nums">{num(p.total)}</span>
      <span className="text-muted text-[15px]">บาท</span>
    </p>
  )
  const done = (
    <p className="text-ink-2 mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
      <Chip>
        <CircleCheck className="size-3.5" aria-hidden />
        จ่ายแล้ว {num(p.people)} คน
      </Chip>
      {p.month}
    </p>
  )
  if (size === "s")
    return (
      <DashCard title="จ่ายเงินล่าสุด" aside={corner}>
        {total}
        {done}
        {p.owed ? (
          <p className="text-warn mt-auto text-[12.5px]">
            เลื่อนเงินเดือนแล้วแต่ยังค้างจ่าย {num(p.owed.people)} คน รวม {num(p.owed.amount)} บาท
          </p>
        ) : null}
      </DashCard>
    )
  return (
    <DashCard title="จ่ายเงินล่าสุด" aside={corner}>
      {total}
      {done}
      <dl className="border-line divide-line mt-5 divide-y border-y text-[13.5px]">
        {p.parts.map((x) => (
          <div key={x.label} className="flex items-baseline justify-between gap-3 py-2.5">
            <dt className="text-ink-2">{x.label}</dt>
            <dd className="font-semibold tabular-nums">{num(x.amount)}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted mt-3 text-[12.5px]">
        {p.before ? <span className="block">{change ? `${change > 0 ? "มากกว่า" : "น้อยกว่า"}เดือน${p.before.month} อยู่ ${num(Math.abs(change))} บาท` : `เท่ากับเดือน${p.before.month}`}</span> : null}
        ข้อมูลการจ่ายจากกรมบัญชีกลาง
      </p>
      {p.owed ? (
        <Link href="/work/pay" className="group bg-surface-muted hover:bg-selected relative mt-auto flex shrink-0 items-center justify-between gap-3 rounded-[12px] p-4 transition-colors">
          <span>
            <span className="block text-[13.5px] font-semibold">เลื่อนเงินเดือนแล้วแต่ยังค้างจ่าย</span>
            <span className="text-warn block text-[13px]">
              {num(p.owed.people)} คน รวม {num(p.owed.amount)} บาท
            </span>
          </span>
          <span className="border-line bg-surface text-ink-2 group-hover:text-primary grid size-9 shrink-0 place-items-center rounded-full border transition-colors">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
          <LinkPending className="inset-x-4" />
        </Link>
      ) : null}
    </DashCard>
  )
}
