import type { DashboardDto, OrgChangeSummaryDto, OrgChartDto, RecruitOverviewDto, RoleKey } from "@mofhr/contracts"
import { can, mayOpen } from "@/features/shell/role-views"
import { thDate } from "@/shared/lib/format"

// "สิ่งที่ควรรู้วันนี้": a few sentences worked out from the data the role can already open, each with the one
// place to go and act on it. Rules, not a model: every sentence can be checked against the page it links to.

export interface HomeFacts {
  chart: OrgChartDto | null
  recruiting: RecruitOverviewDto | null
  changes: OrgChangeSummaryDto[] | null
  dash: DashboardDto | null
  /** How many of the reads this role asked for did not come (the API could not be reached, or refused). */
  missing: number
  asked: number
}

export type InsightKind = "idle" | "change" | "match" | "retire" | "blocked"
export interface Insight {
  kind: InsightKind
  tone: "warn" | "info" | "neutral"
  title: string
  note: string
  action: { href: string; label: string }
  /** Set when the sentence rests on a concept page's demo rules: what to say about that. */
  mock?: string
}

const written = (title: string, level: string): string => (/^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title)
/** "ก · ข และอีก 4 ตำแหน่ง" */
function sample(names: string[], total: number, unit: string): string {
  const shown = [...new Set(names)].slice(0, 2)
  if (!shown.length) return ""
  return `${shown.join(" · ")}${total > shown.length ? ` และอีก ${total - shown.length} ${unit}` : ""}`
}

/** Vacant posts concern those who run recruitment or report a vacancy; reading the chart alone does not. */
const actsOnVacancies = (role: RoleKey): boolean => can(role, "recruitment") || mayOpen(role, "/recruitment/cases/new")

/** Whether any sentence can ever be for this role: without one, home has no such card. */
export const mayHaveInsights = (role: RoleKey): boolean => actsOnVacancies(role) || can(role, "changes") || can(role, "matching") || can(role, "dashboard")

/** The sentences for one role, the most pressing first. */
export function buildInsights(role: RoleKey, f: HomeFacts, limit = 5): Insight[] {
  const out: Insight[] = []
  const rows = f.recruiting?.vacancies ?? []
  const idleRows = rows.filter((v) => !v.channel && !v.blocked)
  // a director's overview is of their own division: the sentences count the posts it counts, not the whole chart's
  const own = f.dash?.scope ? { ...f.dash.scope, ...f.dash.vacancy } : null
  const idle = own ? own.ready : f.recruiting ? f.recruiting.totals.idle : (f.chart?.totals.ready ?? 0)
  const blocked = own ? own.blocked : f.recruiting ? f.recruiting.totals.blocked : (f.chart?.totals.blocked ?? 0)
  const has = own ? `${own.name}มี` : ""
  const inChart = { href: own ? `/org?unit=${own.id}&vacant=1` : "/org", label: "ดูในผังองค์กร" }

  // 1. Vacant posts with money that nothing has been started on: the work that is waiting to be begun.
  if (idle > 0 && actsOnVacancies(role)) {
    const names = sample(idleRows.map((v) => v.position.fullTitle), idle, "ตำแหน่ง")
    out.push({
      kind: "idle",
      tone: "warn",
      title: `${has}ตำแหน่งว่าง ${idle} ตำแหน่ง พร้อมสรรหาแต่ยังไม่เริ่ม`,
      note: names ? `${names} · มีงบประมาณแล้ว เลือกช่องทางสรรหาได้ทันที` : "มีงบประมาณแล้ว เลือกช่องทางสรรหาได้ทันที",
      action: can(role, "recruitment") ? { href: "/recruitment", label: "เลือกช่องทางสรรหา" } : inChart,
    })
  }

  // 2. Requests to change a post that are still on their way, and whom they wait for.
  const open = (f.changes ?? []).filter((k) => k.status === "open")
  if (open.length) {
    const first = open[0]!
    out.push({
      kind: "change",
      tone: "info",
      title: `คำขอเปลี่ยนตำแหน่ง ${open.length} เรื่อง อยู่ระหว่างดำเนินการ`,
      note: `${first.no} · ${written(first.from.title, first.from.level)}${first.waitingFor ? ` · รอ ${first.waitingFor}` : ""}${open.length > 1 ? ` และอีก ${open.length - 1} เรื่อง` : ""}`,
      action: open.length === 1 ? { href: `/org/changes/${first.no}`, label: "เปิดคำขอ" } : { href: "/org/changes", label: "ดูคำขอทั้งหมด" },
    })
  }

  // 3. The idle post with the most people who already fit it, for the roles that may use the matching.
  if (can(role, "matching")) {
    const best = [...idleRows].sort((a, b) => b.poolIn - a.poolIn)[0]
    if (best && best.poolIn > 0)
      out.push({
        kind: "match",
        tone: "info",
        title: `มีผู้ที่เหมาะกับตำแหน่ง${best.position.fullTitle} ใน สป.กค. ${best.poolIn} คน`,
        note: `${best.position.unitName} · ตำแหน่งนี้ยังไม่เริ่มสรรหา ดูผู้ที่เหมาะสมก่อนเปิดรับจากภายนอกได้`,
        action: { href: `/insight/matching?position=${best.position.no}`, label: "ดูผู้ที่เหมาะสม" },
        mock: "ความเหมาะสมคิดจากเกณฑ์เปิดเผย 4 ด้าน (ทักษะ สายงาน วุฒิ ระดับ) บนข้อมูลสาธิต ไม่ใช่โมเดล AI",
      })
  }

  // 4. Who reaches retirement soon: the vacancies that are coming.
  const retiring = [...(f.dash?.retiring ?? [])].sort((a, b) => a.retireAt.localeCompare(b.retireAt))
  if (f.dash && retiring.length) {
    const first = retiring[0]!
    out.push({
      kind: "retire",
      tone: "warn",
      title: `บุคลากร ${retiring.length} คน จะครบเกษียณภายใน พ.ศ. ${f.dash.retiringWithinBe}`,
      note: `เร็วที่สุด ${first.name} (${thDate(first.retireAt)}) · ควรเตรียมอัตรากำลังทดแทน`,
      action: { href: "/insight/dashboard", label: "ดูรายชื่อ" },
    })
  }

  // 5. Vacant posts that cannot be recruited yet, and why.
  if (blocked > 0 && actsOnVacancies(role)) {
    const why = [...new Set(rows.flatMap((v) => (v.blocked ? [v.blocked] : [])))].slice(0, 2).join(" · ")
    out.push({
      kind: "blocked",
      tone: "neutral",
      title: `${has}ตำแหน่งว่าง ${blocked} ตำแหน่ง ยังสรรหาไม่ได้`,
      note: why || "ไม่มีงบประมาณจ้าง หรืออยู่ระหว่างขอเปลี่ยนตำแหน่ง",
      action: can(role, "org") ? inChart : { href: "/recruitment", label: "ดูตำแหน่งว่าง" },
    })
  }
  return out.slice(0, limit)
}
