import type { OrgBo1Dto } from "@mofhr/contracts"
import { Bo1Document } from "@/features/org/pay-forms"
import { PrintButton } from "@/features/profile/print-button"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { num } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * แบบ บอ. 1 of an approved request to change a post: the form the office sends to the OCSC after the ministry's
 * committee resolves, with a copy to the Budget Bureau and the Comptroller General's Department (ว 2/2558, the
 * criteria of the total value of posts, ข้อ 4).
 */
export default async function Bo1Page({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const f = await api<OrgBo1Dto>(`/org/changes/${no}/bo1`).catch(notFoundOn404)
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[{ label: "โครงสร้างและอัตรากำลัง" }, { label: "คำขอเปลี่ยนตำแหน่ง", href: "/org/changes" }, { label: f.no, href: `/org/changes/${f.no}` }, { label: "แบบ บอ. 1" }]}
          back={{ href: `/org/changes/${f.no}`, label: `กลับไปที่คำขอ ${f.no}` }}
          eyebrow={`คำขอ ${f.no} · ${f.kindLabel}`}
          title="แบบรายงานการปรับปรุงการกำหนดตำแหน่ง (แบบ บอ. 1)"
          meta={
            <>
              <span>กรอบมูลค่ารวม {num(f.part1Sum)} บาท</span>
              <span>ผลของการปรับปรุง {num(f.part2Sum)} บาท</span>
              {f.exempt ? <Pill tone="info">ได้รับยกเว้นไม่ต้องยุบเลิกตำแหน่ง</Pill> : <Pill tone="ok">เหลือ {num(f.remainder)} บาท</Pill>}
              <MockTag tip="ตำแหน่ง ผู้ครองตำแหน่ง และเลขที่ตำแหน่งเป็นข้อมูลสมมติของต้นแบบ ค่าตอบแทนเฉลี่ยเป็นตัวเลขจริงตามตารางของสำนักงาน ก.พ. (ว 2/2558 เอกสารแนบ 6)">ข้อมูลตำแหน่งสมมติ</MockTag>
            </>
          }
          actions={<PrintButton label="พิมพ์ / บันทึกเป็น PDF" />}
        />
      </div>
      <Banner className="print:hidden">
        เมื่อ อ.ก.พ. กระทรวงมีมติแล้ว ส่วนราชการส่งแบบ บอ. 1 และแบบ บอ. 2 ให้สำนักงาน ก.พ. ตรวจสอบ และส่งสำเนาแบบ บอ. 1 ให้สำนักงบประมาณและกรมบัญชีกลาง ระบบเติมแบบให้จากข้อมูลของคำขอ
      </Banner>
      <Bo1Document f={f} />
    </>
  )
}
