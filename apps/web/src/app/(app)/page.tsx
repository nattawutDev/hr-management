import { type CaseSummaryDto, type OrgChartDto, ROLES, type TaskDto } from "@mofhr/contracts"
import { ArrowRight } from "lucide-react"
import Link from "next/link"
import { api, currentRole } from "@/shared/lib/api"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { BoxChip, LaneTag } from "@/shared/ui/lane"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

export default async function HomePage() {
  const [role, chart, cases, tasks] = await Promise.all([currentRole(), api<OrgChartDto>("/org/chart"), api<CaseSummaryDto[]>("/recruitment/cases"), api<TaskDto[]>("/recruitment/tasks")])
  const info = ROLES.find((r) => r.key === role)!
  const mine = tasks.filter((t) => t.mine)
  const steps = [
    { href: "/org", title: "เห็นตำแหน่งว่าง", note: `ผังองค์กรและอัตรากำลัง · ว่าง ${chart.totals.vacant} ตำแหน่ง` },
    { href: "/recruitment", title: "สรรหาด้วยคัดเลือกจากบัญชี", note: "เดินตาม flow ของ SA ทีละขั้น ตามผู้รับผิดชอบ" },
    { href: "/recruitment", title: "สั่งบรรจุ", note: "ตำแหน่งเปลี่ยนเป็นมีผู้ครอง" },
    { href: "/people", title: "มีทะเบียนประวัติของคนที่บรรจุ", note: "โปรไฟล์พนักงาน และประวัติการรับราชการ" },
  ]
  return (
    <>
      <PageHeader crumbs={[{ label: "หน้าหลัก" }]} title={`สวัสดี ${info.persona}`} meta={<><span>{info.name}</span><span>{info.hint}</span></>} />
      <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Link href={s.href} className="bg-primary text-primary-fg hover:bg-primary-hover flex h-full flex-col gap-1 rounded-card px-5 py-4">
              <span className="text-lavender-300 text-xs font-semibold">ขั้นที่ {i + 1}</span>
              <span className="flex items-center justify-between gap-2 text-base font-semibold">{s.title}<ArrowRight className="size-4 shrink-0" aria-hidden /></span>
              <span className="text-lavender-300 text-[13px]">{s.note}</span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="งานที่รอคุณ" value={mine.length}>{mine.length ? <Pill tone="warn">ต้องดำเนินการ</Pill> : <Pill tone="ok">ไม่มีงานค้าง</Pill>}</StatCard>
        <StatCard label="งานสรรหาที่เปิดอยู่" value={cases.filter((c) => c.status === "open").length} />
        <StatCard label="ตำแหน่งว่าง" value={chart.totals.vacant} caption={`จาก ${chart.totals.total} ตำแหน่ง`} />
        <StatCard label="บุคลากร" value={chart.totals.filled} caption="คนครองตำแหน่ง" />
      </div>
      <Card>
        <CardHeader title="งานที่รอคุณ" subtitle={`ขั้นตอนที่ผู้รับผิดชอบคือ ${info.name}`} aside={<Link href="/tasks" className="text-primary text-[13px] font-semibold underline-offset-2 hover:underline">ดูงานทั้งหมด ›</Link>} />
        {mine.length ? (
          <ul className="divide-line divide-y">
            {mine.map((t) => (
              <li key={`${t.caseNo}-${t.step.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <BoxChip id={t.step.id} />
                <span className="flow-text min-w-[240px] flex-1 font-medium" dangerouslySetInnerHTML={{ __html: t.step.text }} />
                <span className="text-muted text-[13px]">{t.positionTitle}</span>
                <LaneTag lane={t.step.lane} name={t.step.laneName} />
                <Link href={`/recruitment/${t.caseNo}`} className="text-primary font-semibold underline-offset-2 hover:underline">เปิดงาน {t.caseNo} ›</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-[13px]">ตอนนี้ไม่มีขั้นตอนที่รอ role นี้ สลับ role ที่มุมขวาบน หรือดูงานของ role อื่นในหน้า งานของฉัน</p>
        )}
      </Card>
    </>
  )
}
