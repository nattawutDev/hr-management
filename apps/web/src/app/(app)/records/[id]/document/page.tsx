import type { RecordDto } from "@mofhr/contracts"
import { ShieldCheck } from "lucide-react"
import Link from "next/link"
import { PrintButton } from "@/features/profile/print-button"
import { RecordDocument } from "@/features/profile/record-document"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { siteOrigin } from "@/shared/lib/origin"
import { Banner } from "@/shared/ui/banner"
import { buttonClass } from "@/shared/ui/button"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * The certified e-record as a document: "แบบรับรองทะเบียนประวัติข้าราชการพลเรือน" (part 1 of 2), with the two
 * signatures and the QR code it is checked with (the SA's M1A box 11). Before the record is complete the same sheet
 * is shown as a draft, without a code.
 */
export default async function RecordDocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [r, origin] = await Promise.all([api<RecordDto>(`/profile/records/${id}`).catch(notFoundOn404), siteOrigin()])
  const verifyUrl = r.verify ? `${origin}/verify/${r.verify.code}` : null
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "จัดทำทะเบียนประวัติ", href: "/records" }, { label: r.person.name, href: `/records/${id}` }, { label: "เอกสาร" }]}
          back={{ href: `/records/${id}`, label: "กลับไปที่ทะเบียนประวัติ" }}
          eyebrow="ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1/2"
          title="แบบรับรองทะเบียนประวัติข้าราชการพลเรือน"
          meta={
            <>
              <span>{r.person.name}</span>
              {r.done ? <Pill tone="ok">รับรองครบแล้ว</Pill> : <Pill tone="warn">ฉบับร่าง ยังรับรองไม่ครบ</Pill>}
              <MockTag tip="ภาพตัวอย่างที่ต้นแบบจัดหน้าตามแบบท้ายคู่มือ ว 8/2567 จากข้อมูลสมมติ ฉบับจริงจัดทำด้วยระบบ SEIS ของสำนักงาน ก.พ.">ภาพตัวอย่าง</MockTag>
            </>
          }
          actions={
            <span className="flex flex-wrap items-center gap-2">
              {verifyUrl ? (
                <Link href={`/verify/${r.verify!.code}`} className={buttonClass("outline")}>
                  <ShieldCheck className="size-4" aria-hidden />
                  เปิดหน้าตรวจสอบ
                </Link>
              ) : null}
              <PrintButton label="พิมพ์ / บันทึกเป็น PDF" />
            </span>
          }
        />
      </div>
      {r.done ? (
        <Banner className="print:hidden">สแกน QR Code ที่มุมล่างขวาของหน้าที่ 2 เพื่อเปิดหน้าตรวจสอบว่าเอกสารตรงกับทะเบียนประวัติในระบบ รหัสตรวจสอบของฉบับนี้คือ {r.verify?.code}</Banner>
      ) : (
        <Banner tone="warn" className="print:hidden">
          ทะเบียนประวัตินี้ยังอยู่ระหว่างจัดทำ เอกสารจะมีลายมือชื่ออิเล็กทรอนิกส์และ QR Code เมื่อผู้ควบคุมทะเบียนประวัติลงนามรับรองแล้ว
        </Banner>
      )}
      <RecordDocument r={r} verifyUrl={verifyUrl} />
    </>
  )
}
