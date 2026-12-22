import { Check } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "@/shared/ui/link-pending"

const STEPS = [
  { title: "เลือกคนที่เหมาะ", hint: "กรองและเรียงผู้เข้าเกณฑ์ ติ๊กคนที่สนใจ" },
  { title: "เปรียบเทียบ", hint: "ดูคะแนน เหตุผล และช่องว่างทักษะทีละคน" },
  { title: "ตรวจรายบุคคลและยืนยันตำแหน่ง", hint: "ตรวจคุณสมบัติ แล้วยืนยันตำแหน่ง" },
] as const

/**
 * Where this screen sits in the matching (the meeting of 8 Dec 2026: "ให้เห็นว่าผู้ใช้ต้องทำอะไร ที่หน้าจอไหน").
 * Done steps link back; the current one says what to do here.
 */
export function MatchSteps({ at, hrefs }: { at: 0 | 1 | 2; hrefs: [string, string | null, string | null] }) {
  return (
    <nav aria-label="ขั้นตอนการจับคู่" className="glass border-glass-edge shadow-soft rounded-card border px-4 py-3">
      <ol className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((s, i) => {
          const done = i < at
          const now = i === at
          const href = hrefs[i]
          const body = (
            <>
              <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold", done ? "bg-ok-bg text-ok" : now ? "bg-primary text-primary-fg" : "bg-surface-muted text-muted")}>
                {done ? <Check className="size-4" aria-hidden /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn("block truncate text-[13.5px] font-semibold", !done && !now && "text-muted")}>{s.title}</span>
                <span className="text-muted block truncate text-xs">{now ? s.hint : done ? "เสร็จแล้ว · คลิกเพื่อกลับไปดู" : "ขั้นถัดไป"}</span>
              </span>
            </>
          )
          return (
            <li key={s.title} aria-current={now ? "step" : undefined}>
              {done && href ? (
                <Link href={href} className="hover:bg-surface-muted relative flex items-center gap-2.5 overflow-hidden rounded-control px-2 py-1.5 transition-colors">
                  {body}
                  <LinkPending />
                </Link>
              ) : (
                <span className={cn("flex items-center gap-2.5 rounded-control px-2 py-1.5", now && "bg-selected")}>{body}</span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
