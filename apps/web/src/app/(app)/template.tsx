import type { ReactNode } from "react"

/** Remounts on every move between sections, so each page's blocks rise in (`.page` in globals.css). */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page flex flex-col gap-5">{children}</div>
}
