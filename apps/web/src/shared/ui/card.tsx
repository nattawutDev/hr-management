import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("bg-surface border-line rounded-card min-w-0 border p-5", className)}>{children}</section>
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

export function StatCard({ label, value, caption, children }: { label: string; value: ReactNode; caption?: string; children?: ReactNode }) {
  return (
    <div className="bg-surface border-line rounded-card border px-5 py-4">
      <p className="text-muted text-[13px]">{label}</p>
      <p className="mt-1 text-[28px] leading-[1.3] font-bold tabular-nums">{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {caption ? <span className="text-muted text-[13px]">{caption}</span> : null}
        {children}
      </div>
    </div>
  )
}
