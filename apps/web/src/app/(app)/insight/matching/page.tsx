import type { MatchDto, RoleKey } from "@mofhr/contracts"
import { Building2 } from "lucide-react"
import { MatchSteps } from "@/features/insight/match-steps"
import { MatchTable } from "@/features/insight/match-table"
import { MatchTarget } from "@/features/insight/match-target"
import { listHref } from "@/features/insight/match-ui"
import { VacancyRail } from "@/features/insight/vacancy-rail"
import { PrintButton } from "@/features/profile/print-button"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

const MAY_START: RoleKey[] = ["div", "hr"]

/**
 * Screen 01 of the matching (layout from the SANHA guide, on our shell): the post being filled, then everyone who
 * qualifies for it, to filter, sort and tick. Next: 01b compare, 01c one person, or "นำเข้าตำแหน่งว่าง".
 * [mock] Concept page: the post profiles and other departments' staff are invented; the score comes from open rules.
 */
export default async function MatchingPage({ searchParams }: { searchParams: Promise<{ position?: string }> }) {
  const { position } = await searchParams
  const [m, role] = await Promise.all([api<MatchDto>(`/insight/matching${position ? `?position=${encodeURIComponent(position)}` : ""}`), currentRole()])
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined }, { label: "สรรหา โดยจับคู่ตำแหน่งว่าง" }]}
        title="สรรหา โดยจับคู่ตำแหน่งว่าง"
        meta={
          <>
            <span>หาคนที่มีอยู่แล้วในสังกัดและข้ามกรมที่เหมาะกับตำแหน่งว่าง เรียงตามความเหมาะสม แล้วยืนยันตำแหน่ง</span>
            <MockTag tip={"คะแนนคิดจากเกณฑ์เปิดเผย 4 ด้านบนข้อมูลสาธิต ไม่ใช่โมเดล AI\nทักษะที่ตำแหน่งต้องการและบุคลากรกรมอื่นเป็นข้อมูลสมมติ"}>ข้อมูลสาธิต</MockTag>
          </>
        }
        actions={m.position ? <PrintButton label="ส่งออกรายชื่อ" tip="พิมพ์หรือบันทึกรายชื่อหน้านี้เป็น PDF" /> : null}
      />
      {m.position ? (
        <>
          <MatchSteps at={0} hrefs={[listHref(m.position.no), null, null]} />
          <VacancyRail vacancies={m.vacancies} at={m.position.no} />
          <MatchTarget m={m} position={m.position} canStart={MAY_START.includes(role)} />
          <MatchTable m={m} position={m.position} canStart={MAY_START.includes(role)} />
        </>
      ) : (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <Building2 className="text-faint size-9" aria-hidden />
          <p className="font-semibold">ตอนนี้ไม่มีตำแหน่งว่าง</p>
          <p className="text-muted text-[13px]">ทุกตำแหน่งในโครงสร้างมีผู้ครองอยู่ ระบบจะจับคู่ให้เมื่อมีตำแหน่งว่าง</p>
          <LinkButton href="/org" size="sm">
            ดูโครงสร้างและอัตรากำลัง
          </LinkButton>
        </Card>
      )}
    </>
  )
}
