import type { MatchCandidateDto, MatchDto } from "@mofhr/contracts"
import { notFound } from "next/navigation"
import { MatchCards } from "@/features/insight/match-cards"
import { MatchCenter } from "@/features/insight/match-center"
import { CompareTable } from "@/features/insight/match-compare"
import { Breakdown, Checks, Develop } from "@/features/insight/match-facts"
import { GrowthPanel } from "@/features/insight/match-growth"
import { ConfirmDock } from "@/features/insight/match-dock"
import { MatchSteps } from "@/features/insight/match-steps"
import { compareHref, importBlock, isListed, listHref, personHref } from "@/features/insight/match-ui"
import { PrintButton } from "@/features/profile/print-button"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

const TOP = 4

/**
 * Screen 01b of the matching (SANHA guide): the people ticked on 01 (or the top of the ranking) side by side; the one
 * picked shows in the middle and right columns, with the score's make-up, the ก.พ. checks and what to develop below.
 */
export default async function MatchComparePage({ searchParams }: { searchParams: Promise<{ position?: string; ids?: string; pick?: string }> }) {
  const sp = await searchParams
  if (!sp.position) notFound()
  const [m, role] = await Promise.all([api<MatchDto>(`/insight/matching?position=${encodeURIComponent(sp.position)}`), currentRole()])
  const position = m.position
  if (!position || position.no !== sp.position || !m.candidates.length) notFound()

  const keys = sp.ids ? sp.ids.split(",").filter(Boolean).slice(0, TOP) : null
  const chosen = keys ? m.candidates.filter((c) => keys.includes(c.key)) : []
  // No ticks: the top of the ranking, plus the person asked for when they rank lower.
  const asked = sp.pick ? m.candidates.find((c) => c.key === sp.pick) : undefined
  const listed = m.candidates.filter(isListed)
  const top = (listed.length ? listed : m.candidates).slice(0, TOP)
  const list: MatchCandidateDto[] = chosen.length ? chosen : asked && !top.includes(asked) ? [...top.slice(0, TOP - 1), asked] : top
  const pick = list.find((c) => c.key === sp.pick) ?? list[0]!
  const rank = new Map(m.candidates.map((c, i) => [c.key, i + 1]))
  const rankOf = (c: MatchCandidateDto) => rank.get(c.key) ?? 0
  const listKeys = chosen.length ? chosen.map((c) => c.key) : null

  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined }, { label: "สรรหา โดยจับคู่ตำแหน่งว่าง", href: listHref(position.no) }, { label: "ผลการจับคู่" }]}
        back={{ href: listHref(position.no), label: "กลับไปรายชื่อ" }}
        title="ผลการจับคู่ตำแหน่ง"
        meta={
          <>
            <span>
              เปรียบเทียบผู้สมัครกับ {position.fullTitle} · {position.unitName}
            </span>
            <MockTag tip="คะแนนคิดจากเกณฑ์เปิดเผย 4 ด้านบนข้อมูลสาธิต ไม่ใช่โมเดล AI">ข้อมูลสาธิต</MockTag>
          </>
        }
        actions={
          <>
            <PrintButton label="ดาวน์โหลด PDF" tip="พิมพ์หรือบันทึกผลการจับคู่เป็น PDF" />
          </>
        }
      />
      <MatchSteps at={1} hrefs={[listHref(position.no), compareHref(position.no, listKeys, pick.key), personHref(position.no, pick.key)]} />
      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.2fr)_minmax(0,0.95fr)]">
        <MatchCards list={list} pick={pick} position={position} keys={listKeys} rankOf={rankOf} total={listed.length} />
        <MatchCenter c={pick} position={position} />
        <div className="lg:col-span-2 xl:col-span-1">
          <GrowthPanel ladder={m.ladder} position={position} c={pick} />
        </div>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Breakdown c={pick} weights={m.weights} />
        <Checks c={pick} />
        <div className="lg:col-span-2 xl:col-span-1">
          <Develop c={pick} canTalent={can(role, "talent")} id="develop" />
        </div>
      </div>
      <CompareTable cols={list} pick={pick} position={position.no} keys={listKeys} rankOf={rankOf} weights={m.weights} />
      {m.canNominate ? <ConfirmDock position={position} c={pick} block={importBlock(m, pick)} /> : null}
    </>
  )
}
