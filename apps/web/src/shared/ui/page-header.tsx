import Link from "next/link"
import type { ReactNode } from "react"

export interface Crumb {
  label: string
  href?: string
}

/** Breadcrumb, title and the page's actions, as on every screen of the team's Figma. */
export function PageHeader({ crumbs, eyebrow, title, meta, actions }: { crumbs: Crumb[]; eyebrow?: string; title: ReactNode; meta?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <nav aria-label="ตำแหน่งของหน้า" className="text-muted text-[13px]">
          {crumbs.map((c, i) => (
            <span key={c.label}>
              {i > 0 ? <span className="mx-1.5">/</span> : null}
              {c.href ? (
                <Link href={c.href} className="hover:text-ink">
                  {c.label}
                </Link>
              ) : (
                c.label
              )}
            </span>
          ))}
        </nav>
        {eyebrow ? <p className="text-muted mt-2 text-[13px]">{eyebrow}</p> : null}
        <h1 className="mt-0.5 text-2xl font-bold text-balance">{title}</h1>
        {meta ? <div className="text-ink-2 mt-1 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}
