import type { LaneKey } from "@mofhr/contracts"

/** Who a step belongs to: the lane's name with its colour as a dot. */
export function LaneTag({ lane, name }: { lane: LaneKey; name: string }) {
  return (
    <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px] font-medium" data-tip={`ผู้รับผิดชอบขั้นนี้: ${name}`}>
      <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--lane-${lane})` }} aria-hidden />
      {name}
    </span>
  )
}

/** Number of a box in the SA's flow (A07, B21). */
export function BoxChip({ id }: { id: string }) {
  return (
    <span className="bg-primary text-primary-fg cursor-help rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold" data-tip={`กล่อง ${id} ใน flow ของ SA\n${id.startsWith("B") ? "Phase B (M3B) · รับสมัคร ประเมิน เรียกรายงานตัว จนบรรจุ" : "Phase A (M3A) · ตำแหน่งว่าง จนขอใช้บัญชีและตั้งคณะกรรมการ"}`}>
      {id}
    </span>
  )
}
