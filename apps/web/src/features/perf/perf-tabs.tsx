import Link from "next/link"
import { cn } from "@/shared/lib/cn"

/**
 * The evaluation's two parts as tabs: the rounds of KPI and competency, and probation (which runs in the work engine at
 * /work/probation). One menu entry leads to both (the lead, 21 Dec 2026: "ประเมิน มีแค่ 2 submenu").
 */
export function PerfTabs({ at }: { at: "rounds" | "probation" }) {
  const tabs = [
    { key: "rounds", href: "/perf", label: "ผลสัมฤทธิ์ของงานและสมรรถนะ" },
    { key: "probation", href: "/work/probation", label: "ทดลองปฏิบัติหน้าที่ราชการ" },
  ] as const
  return (
    <nav aria-label="ส่วนของการประเมิน" className="border-line flex gap-1 border-b">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === at ? "page" : undefined}
          className={cn("-mb-px border-b-2 px-3 py-2 text-[14px] font-medium transition-colors", t.key === at ? "border-highlight text-highlight font-semibold" : "text-ink-2 hover:text-ink border-transparent")}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  )
}
