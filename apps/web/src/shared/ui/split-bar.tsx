import { cn } from "@/shared/lib/cn"

/** The four looks of the UX/UI team's reference (22 Dec 2026), in our colours: navy, lavender, hatched, outlined. */
export type SplitTone = "solid" | "tint" | "hatch" | "line" | "soft"
export const SPLIT_TONES: SplitTone[] = ["solid", "tint", "hatch", "line", "soft"]

const LOOK: Record<SplitTone, string> = {
  solid: "bg-primary text-primary-fg",
  tint: "bg-lavender-300 text-primary",
  hatch: "hatch border border-line-strong text-ink-2",
  line: "border-[1.5px] border-ink-2 text-ink-2",
  soft: "bg-selected text-primary",
}

export type SplitPart = { key: string; label: string; value: number; tone?: SplitTone; tip?: string }

/**
 * A whole split into pills whose widths are their shares, the name of each above it and its share inside. With
 * `onPick` (from a client component) each pill is a button that narrows the list under it to that part.
 */
export function SplitBar({ parts, label, unit, active, onPick, className }: { parts: SplitPart[]; label: string; unit?: string; active?: string | null; onPick?: (key: string) => void; className?: string }) {
  const shown = parts.filter((p) => p.value > 0)
  const total = shown.reduce((s, p) => s + p.value, 0)
  if (!total) return null
  return (
    <div role="group" aria-label={label} className={cn("flex w-full items-end gap-1.5", className)}>
      {shown.map((p, i) => {
        const pct = Math.round((p.value / total) * 100)
        const tone = p.tone ?? SPLIT_TONES[i % SPLIT_TONES.length]
        const on = active === p.key
        const body = (
          <>
            <span className="text-muted mb-1.5 block truncate px-1 text-left text-[12.5px]">{p.label}</span>
            <span className={cn("flex h-10 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold sm:px-3.5 tabular-nums transition-[box-shadow,opacity]", LOOK[tone], on && "ring-accent ring-2 ring-offset-2", active && !on && "opacity-45")}>
              {pct}%<span className="hidden truncate font-normal opacity-80 sm:inline">· {p.value}{unit ? ` ${unit}` : ""}</span>
            </span>
          </>
        )
        const box = "min-w-[64px] basis-0 sm:min-w-[104px]"
        return onPick ? (
          <button key={p.key} type="button" aria-pressed={on} onClick={() => onPick(p.key)} style={{ flexGrow: p.value }} className={cn(box, "focus-visible:outline-primary cursor-pointer rounded-full outline-offset-4")} data-tip={p.tip ?? (on ? "แสดงทุกส่วน" : `แสดงเฉพาะ${p.label}`)}>
            {body}
          </button>
        ) : (
          <div key={p.key} style={{ flexGrow: p.value }} className={box} data-tip={p.tip}>
            {body}
          </div>
        )
      })}
    </div>
  )
}
