import { ArrowLeft, ChevronRight, House } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { BackLink } from "./back-link"
import { LinkPending } from "./link-pending"
import { TopCrumbs } from "./top-crumbs"

export interface Crumb {
  label: string
  href?: string
}

/**
 * Breadcrumb, title and the page's actions, as on every screen of the team's Figma. The breadcrumb always
 * starts at หน้าหลัก; from 1280px it sits in the top bar (side layout B), below that above the title. A detail
 * page also gets a plain "back" link above its title.
 */
export function PageHeader({ crumbs, eyebrow, title, meta, actions, back }: { crumbs: Crumb[]; eyebrow?: string; title: ReactNode; meta?: ReactNode; actions?: ReactNode; back?: { href: string; label: string; history?: boolean } }) {
  const trail = crumbs[0]?.label === "หน้าหลัก" ? crumbs.slice(1) : crumbs
  const trailNav = (
    <nav aria-label="ตำแหน่งของหน้า" className="text-muted flex flex-wrap items-center gap-1 text-[13px] xl:flex-nowrap xl:overflow-hidden xl:text-sm">
      <Link href="/" className="hover:text-ink hover:bg-surface-muted -ml-1 flex shrink-0 items-center gap-1 rounded-tag px-1 py-0.5 whitespace-nowrap transition-colors">
        <House className="size-3.5" aria-hidden />
        หน้าหลัก
      </Link>
      {trail.map((c, i) => (
        // In the top bar the trail keeps to one line: each crumb whole, only the last one shortened if need be.
        <span key={c.label} className={`flex items-center gap-1 whitespace-nowrap ${i === trail.length - 1 ? "min-w-0" : "shrink-0"}`}>
          <ChevronRight className="text-faint size-3.5 shrink-0" aria-hidden />
          {c.href ? (
            <Link href={c.href} className="hover:text-ink hover:bg-surface-muted rounded-tag px-1 py-0.5 transition-colors">
              {c.label}
            </Link>
          ) : (
            <span className="text-ink-2 truncate px-1 py-0.5" aria-current="page">
              {c.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <div className="xl:hidden">{trailNav}</div>
        <TopCrumbs>{trailNav}</TopCrumbs>
        {back?.history ? (
          <BackLink href={back.href} label={back.label} />
        ) : back ? (
          <Link href={back.href} className="text-primary hover:bg-selected group relative mt-2 -ml-2 inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[13px] font-semibold transition-colors">
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
            {back.label}
            <LinkPending />
          </Link>
        ) : null}
        {eyebrow ? <p className="text-muted mt-2 text-[13px]">{eyebrow}</p> : null}
        <h1 className="mt-0.5 text-2xl font-bold text-balance">{title}</h1>
        {meta ? <div className="text-ink-2 mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px]">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
