import type { RecordVerifyRef } from "@mofhr/contracts"
import { FileText, ShieldCheck } from "lucide-react"
import Link from "next/link"
import { docDateTime } from "@/shared/lib/thai-doc"
import { buttonClass } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { MockTag } from "@/shared/ui/pill"
import { QrCode } from "@/shared/ui/qr-code"

/**
 * The QR code of a certified e-record (the SA's M1A box 11): scan it, or open the page it leads to, to check that
 * the paper matches the record. `documentHref` is given only to those who may open the record's own pages.
 */
export function VerifyCard({ verify, url, documentHref }: { verify: RecordVerifyRef; url: string; documentHref: string | null }) {
  return (
    <Card className="print:break-inside-avoid">
      <CardHeader
        title="ตรวจสอบเอกสารด้วย QR Code"
        subtitle="ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1 รับรองครบแล้ว"
        aside={<MockTag tip="QR Code นี้เปิดหน้าตรวจสอบของต้นแบบ ในระบบจริงการตรวจสอบทำที่ระบบ SEIS ของสำนักงาน ก.พ.">จำลอง</MockTag>}
      />
      <div className="flex flex-wrap items-center gap-4">
        <QrCode value={url} label="QR Code สำหรับตรวจสอบทะเบียนประวัติอิเล็กทรอนิกส์" className="border-line size-[132px] shrink-0 rounded-control border" />
        <div className="min-w-0 flex-1 text-[13px]">
          <p className="text-muted text-xs">รหัสตรวจสอบ</p>
          <p className="font-mono text-[15px] font-semibold tracking-wide">{verify.code}</p>
          <p className="text-muted mt-1.5 text-xs">ออกเมื่อ {docDateTime(verify.issuedAt)}</p>
          <p className="text-muted mt-1.5 text-xs leading-[1.55]">สแกนด้วยกล้องโทรศัพท์ หรือเปิดหน้าตรวจสอบ เพื่อดูว่าเอกสารตรงกับทะเบียนประวัติในระบบ</p>
        </div>
      </div>
      <div className="border-line mt-4 flex flex-wrap gap-2 border-t pt-4 print:hidden">
        {documentHref ? (
          <Link href={documentHref} className={buttonClass("primary", "sm")}>
            <FileText className="size-4" aria-hidden />
            เปิดแบบรับรองทะเบียนประวัติ
          </Link>
        ) : null}
        <Link href={`/verify/${verify.code}`} className={buttonClass("outline", "sm")}>
          <ShieldCheck className="size-4" aria-hidden />
          เปิดหน้าตรวจสอบ
        </Link>
      </div>
    </Card>
  )
}
