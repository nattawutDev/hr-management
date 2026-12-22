import Link from "next/link"
import { mayOpen } from "@/shared/lib/access"
import { currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"

/**
 * The evaluation's two parts as tabs: the rounds of KPI and competency, and probation (which runs in the work engine at
 * /work/probation). One menu entry leads to both (the lead, 21 Dec 2026: "ประเมิน มีแค่ 2 submenu"). A role with one of
 * the two (the civil servant and the executive have no probation menu, the committee no rounds) sees no tabs.
 */
export async function PerfTabs({ at }: { at: "rounds" | "probation" }) {
  const role = await currentRole()
  const all = [
    { key: "rounds", href: "/perf", label: "ผลสัมฤทธิ์ของงานและสมรรถนะ" },
    { key: "probation", href: "/work/probation", label: "ทดลองปฏิบัติหน้าที่ราชการ" },
  ] as const
  const tabs = all.filter((t) => t.key === at || mayOpen(role, t.href))
  if (tabs.length < 2) return null
  return (
    <nav aria-label="ส่วนของการประเมิน" className="border-line flex gap-1 border-b">
      {tabs.map((t) => {
        const box = cn("-mb-px border-b-2 px-3 py-2 text-[14px] font-medium transition-colors", t.key === at ? "border-highlight text-highlight font-semibold" : "text-ink-2 hover:text-ink border-transparent")
        // the committee comes to a round for one step of it, so the tab it stands on leads nowhere else
        return mayOpen(role, t.href) ? (
          <Link key={t.key} href={t.href} aria-current={t.key === at ? "page" : undefined} className={box}>
            {t.label}
          </Link>
        ) : (
          <span key={t.key} aria-current="page" className={box}>
            {t.label}
          </span>
        )
      })}
    </nav>
  )
}
