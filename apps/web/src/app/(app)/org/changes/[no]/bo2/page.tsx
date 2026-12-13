import type { OrgBo2Dto } from "@mofhr/contracts"
import { Bo2Document } from "@/features/org/pay-forms"
import { PrintButton } from "@/features/profile/print-button"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { num } from "@/shared/lib/format"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

/** แบบ บอ. 2 of an approved request to change a post: the office's staffing before and after it (ว 2/2558 เอกสารแนบ 8). */
export default async function Bo2Page({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const f = await api<OrgBo2Dto>(`/org/changes/${no}/bo2`).catch(notFoundOn404)
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[{ label: "โครงสร้างและอัตรากำลัง" }, { label: "คำขอเปลี่ยนตำแหน่ง", href: "/org/changes" }, { label: no, href: `/org/changes/${no}` }, { label: "แบบ บอ. 2" }]}
          back={{ href: `/org/changes/${no}`, label: `กลับไปที่คำขอ ${no}` }}
          eyebrow={`คำขอ ${no}`}
          title="แบบรายงานอัตรากำลังในภาพรวมของส่วนราชการ (แบบ บอ. 2)"
          meta={
            <>
              <span>
                ตำแหน่งมีเงิน {num(f.totals.before)} → {num(f.totals.after)} ตำแหน่ง
              </span>
              <span>มีคนครอง {num(f.totals.occupied)}</span>
              <MockTag tip="ผู้ครองตำแหน่งและตำแหน่งว่างเป็นข้อมูลสมมติของต้นแบบ จำนวนตำแหน่งตามแผนภูมิของสำนักงานปลัดกระทรวงการคลัง">ข้อมูลตำแหน่งสมมติ</MockTag>
            </>
          }
          actions={<PrintButton label="พิมพ์ / บันทึกเป็น PDF" />}
        />
      </div>
      <Bo2Document f={f} />
    </>
  )
}
