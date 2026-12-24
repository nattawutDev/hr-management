import { Check } from "lucide-react"
import { cn } from "@/shared/lib/cn"
import { Pill } from "@/shared/ui/pill"

/**
 * One competency: what is held of what the post needs, in words, figures and steps. Drawn the same in the skill gap and
 * in the form that makes a plan from it, where it stands inside a label (so spans only). `level` is null for a person no
 * form has levelled yet: only the need is known. `next` is what the level after theirs asks, where that is more than
 * they have: the need spoken of is then that level's.
 */
export function SkillLevel({ name, level, target, next }: { name: string; level: number | null; target: number; next?: { level: string; need: number } }) {
  const gap = level === null ? 0 : target - level
  const need = next?.need ?? target
  return (
    <span className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5">
      <span className="min-w-0 text-[14.5px] leading-[1.5] font-semibold">{name}</span>
      {level === null ? (
        <span className="text-muted justify-self-end text-[13px]">{target ? `ต้องมีระดับ ${target}` : ""}</span>
      ) : gap > 0 ? (
        <Pill tone="danger" className="justify-self-end">ขาด {gap} ระดับ</Pill>
      ) : next ? (
        <Pill tone="info" className="justify-self-end">อีก {next.need - level} ระดับ</Pill>
      ) : (
        <span className="text-ok inline-flex items-center gap-1 justify-self-end text-[13px] font-medium">
          <Check className="size-4" aria-hidden />
          ครบแล้ว
        </span>
      )}
      {level === null ? null : (
        <>
          <span className="flex items-center gap-1" aria-hidden>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} className={cn("h-2.5 max-w-14 flex-1 rounded-full", n <= Math.min(level, target) ? "bg-primary" : n <= target ? "hatch bg-danger-bg ring-danger-dot ring-1 ring-inset" : n <= level ? "bg-lavender-300" : n <= need ? "hatch bg-info-bg ring-primary ring-1 ring-inset" : "bg-surface-muted")} />
            ))}
          </span>
          <span className="text-ink-2 text-right text-[13px] whitespace-nowrap tabular-nums">
            มีอยู่ <b className="text-ink text-[15px]">{level}</b> <span className="text-muted">/</span> {next ? next.level : ""}ต้องมี <b className="text-ink text-[15px]">{need}</b>
          </span>
        </>
      )}
    </span>
  )
}
