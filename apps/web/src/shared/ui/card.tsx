import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "./link-pending"

/** A reading surface: solid white on a soft shadow, so text never sits on glass. */
export function Card({ children, className, id }: { children: ReactNode; className?: string; id?: string }) {
  return <section id={id} className={cn("bg-surface border-line shadow-soft rounded-card min-w-0 border p-5", className)}>{children}</section>
}

export function CardHeader({ title, subtitle, aside }: { title: ReactNode; subtitle?: ReactNode; aside?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h2 className="text-[17px]">{title}</h2>
        {subtitle ? <p className="text-muted mt-0.5 text-[13px]">{subtitle}</p> : null}
      </div>
      {aside ? <div className="flex flex-wrap items-center gap-2">{aside}</div> : null}
    </header>
  )
}

/**
 * A number at a glance, on frosted glass. With `href` the whole card opens the page behind the number,
 * and says so on hover with an arrow.
 */
export function StatCard({ label, value, caption, icon, href, tip, children }: { label: string; value: ReactNode; caption?: string; icon?: ReactNode; href?: string; tip?: string; children?: ReactNode }) {
  const body = (
    <>
      <span className="flex items-start justify-between gap-3">
        <span className="text-muted text-[13px]">{label}</span>
        {icon ? <span className="bg-info-bg text-primary -mt-0.5 -mr-1 grid size-9 shrink-0 place-items-center rounded-full [&>svg]:size-[18px]">{icon}</span> : null}
      </span>
      <span className="mt-1 block text-[28px] leading-[1.3] font-bold tabular-nums">{value}</span>
      <span className="mt-1 flex min-h-6 flex-wrap items-center gap-2">
        {caption ? <span className="text-muted text-[13px]">{caption}</span> : null}
        {children}
      </span>
    </>
  )
  const shell = "glass border-glass-edge shadow-soft relative block rounded-card border px-5 py-4"
  if (!href) return <div className={shell} data-tip={tip}>{body}</div>
  return (
    <Link href={href} data-tip={tip} className={cn(shell, "group hover:shadow-raised transition-[translate,box-shadow] duration-300 ease-fluid hover:-translate-y-0.5 active:translate-y-0")}>
      {body}
      <ArrowUpRight className="text-primary absolute right-4 bottom-4 size-4 opacity-0 transition-[opacity,translate] duration-300 ease-fluid group-hover:opacity-100 group-hover:-translate-y-0.5 group-focus-visible:opacity-100" aria-hidden />
      <LinkPending />
    </Link>
  )
}
