import type { OrgChangeSummaryDto } from "@mofhr/contracts"
import { ArrowRight, ChevronRight, FileText, Plus } from "lucide-react"
import Link from "next/link"
import { api } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill, Tag } from "@/shared/ui/pill"

const written = (title: string, level: string): string => (/^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title)

/** Requests to change a post (the SA's M2B): what each asks for, and whom it waits for. */
export default async function ChangesPage() {
  const { requests, canCreate } = await api<{ requests: OrgChangeSummaryDto[]; canCreate: boolean }>("/org/changes")
  const open = requests.filter((r) => r.status === "open")
  return (
    <>
      <PageHeader
        crumbs={[{ label: "โครงสร้างและอัตรากำลัง", href: "/org" }, { label: "คำขอเปลี่ยนตำแหน่ง" }]}
        back={{ href: "/org", label: "ผังองค์กร" }}
        title="คำขอเปลี่ยนตำแหน่ง"
        meta={<span>กำหนด ปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่ง ตามหลักเกณฑ์ ว 2/2558</span>}
        actions={
          <>
            <LinkButton href="/org/changes/report" variant="outline" tip="รายงานผลการกำหนดตำแหน่งที่เสนอ ก.พ. ปีละ 2 ครั้ง ภายในเดือนเมษายนและตุลาคม">
              <FileText className="size-4" aria-hidden />
              รายงานต่อ ก.พ.
            </LinkButton>
            {canCreate ? (
              <LinkButton href="/org/changes/new" variant="primary" tip="หน่วยงานเจ้าของตำแหน่งจัดทำคำขอ">
                <Plus className="size-4" aria-hidden />
                ขอเปลี่ยนตำแหน่ง
              </LinkButton>
            ) : null}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="คำขอทั้งหมด" value={requests.length} />
        <StatCard label="อยู่ระหว่างดำเนินการ" value={open.length}>
          {open.length ? <Pill tone="warn">รอดำเนินการ</Pill> : null}
        </StatCard>
        <StatCard label="มีผลแล้ว" value={requests.filter((r) => r.status === "done").length} caption="ปรับผังแล้ว" />
        <StatCard label="ไม่อนุมัติ" value={requests.filter((r) => r.status === "rejected").length} />
      </div>
      <Banner>
        คำขอเดินผ่านผู้เกี่ยวข้อง 4 กลุ่ม: หน่วยงานที่ขอ → ส่วนบริหารอัตรากำลัง → อ.ก.พ. กระทรวง → หน่วยงานกลาง (ก.พ. สำนักงบประมาณ กรมบัญชีกลาง) เมื่อมีมติอนุมัติและกำหนดวันที่มีผล ระบบปรับตำแหน่งในผังทันที และเก็บคำสั่งไว้ในประวัติโครงสร้าง
        {canCreate ? null : " บทบาทนี้ติดตามคำขอได้ ผู้จัดทำคำขอคือหน่วยงานเจ้าของตำแหน่ง (กอง / สำนัก)"}
      </Banner>
      <Card>
        <CardHeader title="รายการคำขอ" subtitle="คลิกแถวเพื่อเปิดคำขอและดำเนินการ" />
        {requests.length ? (
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[860px] text-[13px]">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="px-3 py-2 font-semibold">เลขที่</th>
                  <th className="px-3 py-2 font-semibold">ประเภท</th>
                  <th className="px-3 py-2 font-semibold">ตำแหน่งเดิม → ที่ขอ</th>
                  <th className="px-3 py-2 font-semibold">สถานะ</th>
                  <th className="px-3 py-2 font-semibold">ยื่นเมื่อ</th>
                  <th className="w-8 px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {requests.map((r) => (
                  <tr key={r.no} className="row-link group">
                    <td className="px-3 py-3">
                      <Link href={`/org/changes/${r.no}`} className="row-target text-primary font-semibold">
                        {r.no}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Tag>{r.kindLabel}</Tag>
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>
                          <span className="font-medium">{written(r.from.title, r.from.level)}</span>
                          <span className="text-muted block text-xs">
                            {r.from.unitName}
                            {r.position ? ` · เลขที่ ${r.position.no}` : ""}
                          </span>
                        </span>
                        <ArrowRight className="text-primary size-4 shrink-0" aria-hidden />
                        <span>
                          <span className="font-medium">{written(r.to.title, r.to.level)}</span>
                          <span className="text-muted block text-xs">{r.to.unitName}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {r.status === "open" ? <Pill tone="warn">รอ {r.waitingFor}</Pill> : <Pill tone={r.status === "done" ? "ok" : "danger"}>{r.statusLabel}</Pill>}
                      {r.status === "open" ? (
                        <span className="text-muted mt-0.5 block text-xs tabular-nums">
                          ช่วงที่ {r.stepAt} จาก {r.stepCount}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{thDate(r.createdAt)}</td>
                    <td className="px-3 py-3">
                      <ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-[13.5px]">ยังไม่มีคำขอเปลี่ยนตำแหน่ง</p>
        )}
      </Card>
    </>
  )
}
