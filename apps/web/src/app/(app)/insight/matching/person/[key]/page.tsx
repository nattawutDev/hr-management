import type { MatchPersonDto } from "@mofhr/contracts"
import { Scale } from "lucide-react"
import { notFound } from "next/navigation"
import { Checks, Develop } from "@/features/insight/match-facts"
import { Ladder, SkillGap } from "@/features/insight/match-growth"
import { ImportButton } from "@/features/insight/match-import"
import { ProfileCard, ScorePanel, SkillsCard, WorkHistory } from "@/features/insight/match-person"
import { StatusCard } from "@/features/insight/match-status"
import { MatchSteps } from "@/features/insight/match-steps"
import { compareHref, importBlock, listHref, personHref } from "@/features/insight/match-ui"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { LinkButton } from "@/shared/ui/button"
import { Card } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

/**
 * Screen 01c of the matching (SANHA guide): one person against one vacant post. Profile, skills and where they stand
 * on the left; the score, their history, the checks and what to develop on the right. Reached from 01, 01b, or a link.
 */
export default async function MatchPersonPage({ params, searchParams }: { params: Promise<{ key: string }>; searchParams: Promise<{ position?: string }> }) {
  const [{ key }, { position }] = await Promise.all([params, searchParams])
  if (!position) notFound()
  const [p, role] = await Promise.all([api<MatchPersonDto>(`/insight/matching/people/${encodeURIComponent(key)}?position=${encodeURIComponent(position)}`).catch(notFoundOn404), currentRole()])
  const c = p.candidate
  const pos = p.position
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined },
          { label: "สรรหา โดยจับคู่ตำแหน่งว่าง", href: listHref(pos.no) },
          { label: "ผลการจับคู่", href: compareHref(pos.no, null, c.key) },
          { label: c.name },
        ]}
        back={{ href: compareHref(pos.no, null, c.key), label: "ย้อนกลับ", history: true }}
        title="ข้อมูลบุคลากร"
        meta={
          <>
            <span>
              ผลการจับคู่กับตำแหน่ง {pos.fullTitle} · {pos.unitName}
            </span>
            {!c.inOrg ? <MockTag tip="บุคลากรของกรมอื่นเป็นข้อมูลสมมติ">บุคลากรกรมอื่นเป็นข้อมูลสมมติ</MockTag> : null}
          </>
        }
        actions={
          <>
            <LinkButton href={compareHref(pos.no, null, c.key)} tip="เปรียบเทียบคนนี้กับอันดับต้น ๆ">
              <Scale className="size-4" aria-hidden />
              เปรียบเทียบกับผู้อื่น
            </LinkButton>
            <ImportButton position={pos} c={c} block={importBlock(p, c)} />
          </>
        }
      />
      <MatchSteps at={2} hrefs={[listHref(pos.no), compareHref(pos.no, null, c.key), personHref(pos.no, c.key)]} />
      <div className="grid items-start gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <ProfileCard p={p} canProfile={can(role, "profile")} />
          <SkillsCard p={p} />
          <StatusCard p={p} />
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <ScorePanel p={p} />
          {/* Two columns that stack on their own, so a short card leaves no hole beside a tall one. */}
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-4">
              <WorkHistory p={p} />
              <Checks c={c} />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
              <Card>
                <h2 className="mb-3 text-[16px]">เส้นทางความก้าวหน้าและช่องว่างทักษะ</h2>
                <Ladder ladder={p.ladder} position={pos} c={c} />
                <div className="border-line mt-4 border-t pt-4">
                  <SkillGap c={c} />
                </div>
              </Card>
              <Develop c={c} canTalent={can(role, "talent")} />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
