import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/shared/lib/cn"
import { LinkPending } from "@/shared/ui/link-pending"

const TONE = { info: "bg-info-bg text-primary", ok: "bg-ok-bg text-ok", warn: "bg-sand text-warn", neutral: "bg-surface-muted text-ink-2" }

/**
 * A figure at a glance, as the SANHA guide draws them on its screen 00: the icon in a tinted square beside the
 * label, the number large with its unit, one line under it. White and solid, in our colours. With `href` the whole
 * card opens the page behind the number.
 */
export function FigureCard({ icon, tone = "info", label, value, unit, caption, href, tip }: { icon: ReactNode; tone?: keyof typeof TONE; label: string; value: ReactNode; unit: string; caption?: string; href?: string; tip?: string }) {
  const body = (
    <>
      <span className="flex items-center gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-control [&>svg]:size-[18px]", TONE[tone])}>{icon}</span>
        <span className="text-ink-2 text-[14.5px] leading-snug">{label}</span>
      </span>
      <span className="mt-3.5 flex items-baseline gap-2">
        <span className="text-[34px] leading-none font-bold tracking-tight tabular-nums">{value}</span>
        <span className="text-ink-2 text-[14.5px]">{unit}</span>
      </span>
      <span className="text-muted mt-2.5 block min-h-[1.25rem] text-[13px]">{caption}</span>
    </>
  )
  const shell = "bg-surface border-line shadow-soft rounded-card relative block border px-5 py-5"
  if (!href) return <div className={shell} data-tip={tip}>{body}</div>
  return (
    <Link href={href} data-tip={tip} className={cn(shell, "group hover:shadow-raised hover:border-lavender-300 transition-[translate,box-shadow,border-color] duration-300 ease-fluid hover:-translate-y-0.5 active:translate-y-0")}>
      {body}
      <ArrowUpRight className="text-primary absolute top-5 right-5 size-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
      <LinkPending />
    </Link>
  )
}
