import type { RecruitOverviewDto } from "@mofhr/contracts"
import { Plus } from "lucide-react"
import { ActivityFeed, ChannelCards, HubFigures, VacancyTable } from "@/features/recruitment/hub"
import { HubReport } from "@/features/recruitment/hub-report"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/page-header"

/**
 * The hub of the recruitment menu. Its parts are the SANHA guide's screen 00 (figures, a way in per channel, the
 * vacant posts everyone recruited ends up in, what happened last); its look is our other overviews': the figures on
 * white cards, each vacant post one segment of a strip. Ours where the guide had data we do not: no
 * approved-quota figures (the SA's flow decides the budget inside a case, at A03), so bars show how far each post's
 * recruitment has come; posts are one seat each.
 */
export default async function RecruitmentHubPage() {
  const [o, role] = await Promise.all([api<RecruitOverviewDto>("/insight/recruiting"), currentRole()])
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ" }]}
        title="ภาพรวมสรรหาและบรรจุ"
        meta={<span>สำนักงานปลัดกระทรวงการคลัง · ข้อมูล ณ {thDate(o.asOf)}</span>}
        actions={
          <>
            <HubReport rows={o.vacancies} asOf={o.asOf} />
            {o.canManage ? (
              <LinkButton href="/recruitment/exams/new" variant="primary" tip="เปิดสอบแข่งขันสำหรับตำแหน่งว่าง">
                <Plus className="size-4" aria-hidden />
                สร้างตำแหน่งสอบ
              </LinkButton>
            ) : null}
          </>
        }
      />
      <HubFigures o={o} />

      <section className="flex flex-col gap-3.5">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <div>
            <h2 className="text-[21px]">ช่องทางการสรรหา</h2>
            <p className="text-muted mt-0.5 text-[14.5px]">เลือกช่องทางเพื่อหาคนเข้าบรรจุในตำแหน่งที่ว่าง</p>
          </div>
        </div>
        <ChannelCards channels={o.channels} role={role} />
      </section>

      <div className="grid items-start gap-4 min-[1700px]:grid-cols-[minmax(0,1fr)_390px]">
        <VacancyTable rows={o.vacancies} role={role} canStart={o.canStart} canManage={o.canManage} />
        <ActivityFeed items={o.activity} role={role} asOf={o.asOf} />
      </div>
    </>
  )
}
