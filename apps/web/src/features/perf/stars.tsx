"use client"

import { Star } from "lucide-react"
import { useId, useState } from "react"
import { cn } from "@/shared/lib/cn"

// The 1–5 of the evaluation as stars, after the lead's reference of 22 Dec 2026 (a scorecard with stars a criterion).

const ROW = [1, 2, 3, 4, 5]

/** Five stars filled to `value` of 5, parts of a star included. The figure itself is always written beside them. */
export function Stars({ value, size = "size-4", className }: { value: number; size?: string; className?: string }) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)} aria-hidden>
      <span className="text-line-strong flex gap-0.5">
        {ROW.map((n) => (
          <Star key={n} className={cn(size, "shrink-0 fill-current")} strokeWidth={0} />
        ))}
      </span>
      <span className="text-warn-dot absolute inset-0 flex gap-0.5 overflow-hidden" style={{ width: `${Math.max(0, Math.min(100, value * 20))}%` }}>
        {ROW.map((n) => (
          <Star key={n} className={cn(size, "shrink-0 fill-current")} strokeWidth={0} />
        ))}
      </span>
    </span>
  )
}

/**
 * A level of 1–5 to give: five radio buttons drawn as stars, so the keyboard and a screen reader use them as such. The
 * meaning of the level chosen is written beside it. Works on its own in a plain form, or controlled by `onPick`. One
 * hidden field carries the answer, empty while none is given, so a line left out is still sent and refused by name.
 */
export function StarInput({ name, label, value, onPick, meanings, unit = "ระดับ" }: { name: string; label: string; value: number | null; onPick?: (n: number) => void; meanings?: string[]; unit?: string }) {
  const id = useId()
  const [own, setOwn] = useState(value)
  const [over, setOver] = useState<number | null>(null)
  const picked = onPick ? value : own
  const lit = over ?? picked ?? 0
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-x-3 gap-y-1" onMouseLeave={() => setOver(null)}>
      <input type="hidden" name={name} value={picked ?? ""} />
      <span className="-ml-1.5 flex">
        {ROW.map((n) => (
          <label key={n} htmlFor={`${id}${n}`} onMouseEnter={() => setOver(n)} data-tip={meanings?.[n - 1] ? `${unit} ${n}: ${meanings[n - 1]}` : `${unit} ${n}`} className="has-focus-visible:ring-primary grid size-9 cursor-pointer place-items-center rounded-full has-focus-visible:ring-2">
            <input
              id={`${id}${n}`}
              type="radio"
              name={`pick:${name}`}
              value={n}
              checked={picked === n}
              onChange={() => (onPick ? onPick(n) : setOwn(n))}
              aria-label={`${unit} ${n}${meanings?.[n - 1] ? ` ${meanings[n - 1]}` : ""}`}
              className="sr-only"
            />
            <Star className={cn("size-6 fill-current transition-colors", n <= lit ? "text-warn-dot" : "text-line-strong")} strokeWidth={0} aria-hidden />
          </label>
        ))}
      </span>
      <span className="text-[14px]">
        {picked ? (
          <>
            <b className="tabular-nums">
              {unit} {picked}
            </b>
            {meanings?.[picked - 1] ? <span className="text-ink-2"> · {meanings[picked - 1]}</span> : null}
          </>
        ) : (
          <span className="text-muted">ยังไม่ได้ให้{unit}</span>
        )}
      </span>
    </div>
  )
}
