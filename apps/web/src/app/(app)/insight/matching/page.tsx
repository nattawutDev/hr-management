import type { MatchDto, RoleKey } from "@mofhr/contracts"
import { Building2 } from "lucide-react"
import { CandidateList } from "@/features/insight/match-candidates"
import { ChannelRow } from "@/features/insight/match-channels"
import { CompareTable } from "@/features/insight/match-compare"
import { MatchDetail } from "@/features/insight/match-detail"
import { GrowthPanel } from "@/features/insight/match-growth"
import { VacancyStrip } from "@/features/insight/match-vacancies"
import { PrintButton } from "@/features/profile/print-button"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

const MAY_START: RoleKey[] = ["div", "hr"]

/**
 * Position matching, end to end: pick a vacant post → who fits it (in สป.กค. and across the ministry) and why →
 * their gaps and ladder → side by side → the way to fill it, with the real action (open or start the case).
 * Layout follows the team's Figma J03-6. [mock] Concept page: the post profiles and other departments' staff are
 * invented, and the score comes from open rules, not a model.
 */
export default async function MatchingPage({ searchParams }: { searchParams: Promise<{ position?: string; pick?: string }> }) {
  const { position, pick } = await searchParams
  const qs = new URLSearchParams()
  if (position) qs.set("position", position)
  if (pick) qs.set("pick", pick)
  const [m, role] = await Promise.all([api<MatchDto>(`/insight/matching${qs.size ? `?${qs.toString()}` : ""}`), currentRole()])

  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined }, { label: "จับคู่ตำแหน่งว่าง" }]}
        title="จับคู่บุคลากรกับตำแหน่งว่าง"
        meta={
          <>
            <span>เสนอผู้ที่เหมาะสมพร้อมเหตุผล ทั้งใน สป.กค. และข้ามกรม แล้วแนะนำช่องทางสรรหา</span>
            <MockTag tip={"ตัวอย่างแนวคิด ยังไม่มีใน flow ของ SA\nคะแนนคิดจากเกณฑ์เปิดเผย 4 ด้านบนข้อมูลสาธิต ไม่ใช่โมเดล AI\nทักษะที่ตำแหน่งต้องการและบุคลากรกรมอื่นเป็นข้อมูลสมมติ"}>ตัวอย่างแนวคิด · ข้อมูลสาธิต</MockTag>
          </>
        }
        actions={m.position ? <PrintButton label="ส่งออก Shortlist" tip="พิมพ์หรือบันทึกหน้านี้เป็น PDF" /> : null}
      />

      {m.position ? (
        <>
          <VacancyStrip vacancies={m.vacancies} at={m.position.no} />
          <ChannelRow channels={m.channels} position={m.position} canStart={MAY_START.includes(role)} />
          <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)_minmax(0,0.95fr)]">
            <CandidateList m={m} position={m.position.no} />
            <MatchDetail m={m} position={m.position} c={m.pick} canProfile={can(role, "profile")} />
            <div className="lg:col-span-2 xl:col-span-1">
              <GrowthPanel m={m} position={m.position} c={m.pick} canTalent={can(role, "talent")} />
            </div>
          </div>
          <CompareTable m={m} position={m.position.no} />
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
