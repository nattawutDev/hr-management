import type { PositionDto, UpkeepDetailDto } from "@mofhr/contracts"
import { notFound } from "next/navigation"
import { PrintButton } from "@/features/profile/print-button"
import { RetireListDocument } from "@/features/profile/retire-list-document"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * The list of a retirement round as a document, to be saved as a file and sent to the minister and to the Ministry of
 * Finance (the SA's M1B box 12). Before the controller signs, the same sheet is shown as a draft.
 */
export default async function RetireListPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  // the posts are read to print each person's title, unit and level; a role that cannot read them still gets the list
  const [k, posts] = await Promise.all([api<UpkeepDetailDto>(`/profile/upkeep/${no}`).catch(notFoundOn404), api<PositionDto[]>("/org/positions").catch(() => [] as PositionDto[])])
  if (!k.retire) notFound()
  const held = new Map(posts.flatMap((p) => (p.occupant ? [[p.occupant.id, p] as const] : [])))
  const signed = !!k.retire.signedBy
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ปรับปรุงทะเบียนประวัติ", href: "/upkeep" }, { label: k.no, href: `/upkeep/${k.no}` }, { label: "บัญชีรายชื่อ" }]}
          back={{ href: `/upkeep/${k.no}`, label: "กลับไปที่รอบควบคุมเกษียณอายุ" }}
          eyebrow={`ควบคุมเกษียณอายุ · ${k.no}`}
          title={`บัญชีรายชื่อผู้จะอายุครบ 60 ปี ปีงบประมาณ พ.ศ. ${k.retire.fiscalBe}`}
          meta={
            <>
              <span>{k.retire.rows.length} ราย</span>
              {signed ? <Pill tone="ok">รับรองแล้ว</Pill> : k.status === "rejected" ? <Pill tone="danger">อ.ก.พ. กรม ไม่เห็นชอบ</Pill> : <Pill tone="warn">ฉบับร่าง ยังไม่ได้รับรอง</Pill>}
              <MockTag tip="ต้นแบบจัดหน้าตามแบบท้ายคู่มือ ว 8/2567 จากข้อมูลสมมติ บัญชีฉบับจริงจัดทำด้วยระบบ SEIS ของสำนักงาน ก.พ.">ข้อมูลสมมติ</MockTag>
            </>
          }
          actions={<PrintButton label="พิมพ์ / บันทึกเป็น PDF" />}
        />
      </div>
      {signed ? (
        <Banner className="print:hidden">
          บัญชีนี้ลงลายมือชื่ออิเล็กทรอนิกส์รับรองแล้ว บันทึกเป็นไฟล์แล้วส่งให้เจ้ากระทรวงและกระทรวงการคลัง ภายใน {thDate(k.retire.sendBy)}
          {k.retire.sentAt ? ` · ส่งแล้วเมื่อ ${thDate(k.retire.sentAt)}` : ""}
        </Banner>
      ) : (
        <Banner tone="warn" className="print:hidden">
          บัญชีนี้ยังอยู่ระหว่างจัดทำ จะใช้ยื่นได้เมื่อ อ.ก.พ. กรม เห็นชอบ และผู้ควบคุมทะเบียนประวัติลงลายมือชื่ออิเล็กทรอนิกส์รับรองแล้ว
        </Banner>
      )}
      <RetireListDocument k={k} posts={held} />
    </>
  )
}
