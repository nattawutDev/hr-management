/** A score out of 100 as a ring, as in the ideation deck's matching screens. A small ring has a thinner line, so that its
 *  number and its sign both keep 12 px. */
export function ScoreRing({ value, size = 72, label }: { value: number; size?: number; label?: string }) {
  const line = size < 56 ? 4.5 : 6
  const r = size / 2 - (size < 56 ? 3 : 6)
  const c = 2 * Math.PI * r
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label ?? "คะแนน"} ${value} จาก 100`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--lavender-200)" strokeWidth={line} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--primary)" strokeWidth={line} strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} />
      </svg>
      <span className="text-primary absolute font-bold tabular-nums" style={{ fontSize: Math.max(12, size / 3.6) }}>{value}<span style={{ fontSize: Math.max(12, size / 6.5) }}>%</span></span>
    </span>
  )
}
