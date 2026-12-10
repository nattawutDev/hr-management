import type { PositionDto, RecordVerifyDto } from "@mofhr/contracts"
import { CircleCheckBig, CircleX, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { api } from "@/shared/lib/api"
import { docDate, docDateTime } from "@/shared/lib/thai-doc"
import { MockTag } from "@/shared/ui/pill"

export const metadata: Metadata = { title: "ตรวจสอบเอกสารอิเล็กทรอนิกส์ · MOF-HR" }

/**
 * Where the QR code of a certified e-record leads (the SA's M1A box 11, "ตรวจสอบด้วย QR Code"). It stands outside the
 * application's own pages: whoever holds the paper can open it, without a role, and sees only what proves the paper,
 * never the national id or an address. [mock] The real check is the OCSC's SEIS.
 */
export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const v = await api<RecordVerifyDto>(`/profile/verify/${encodeURIComponent(code)}`)
  const post = v.valid && v.ownerId ? ((await api<PositionDto[]>("/org/positions")).find((x) => x.occupant?.id === v.ownerId) ?? null) : null
  const rows: [string, string][] = v.valid
    ? [
        ["เอกสาร", v.docName],
        ["เจ้าของประวัติ", v.ownerName],
        ["ตำแหน่ง", post ? `${post.fullTitle} · ${post.unitName}` : "—"],
        ["ส่วนราชการ", `${v.agency} ${v.ministry}`],
        ["วันบรรจุ / บรรจุกลับ / รับโอน", v.appointedAt ? docDate(v.appointedAt) : "—"],
        ["คำสั่งบรรจุเลขที่", v.orderNo ?? "—"],
        ["รับรองครบเมื่อ", v.issuedAt ? docDateTime(v.issuedAt) : "—"],
      ]
    : []
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col gap-4 px-4 py-8 sm:py-12">
      <header className="flex items-center gap-3">
        <Image src="/brand/mof-seal.png" alt="" width={44} height={44} loading="eager" className="size-11" />
        <div className="min-w-0">
          <p className="text-[17px] font-bold">MOF-HR</p>
          <p className="text-muted text-[13px]">สำนักงานปลัดกระทรวงการคลัง</p>
        </div>
        <span className="ml-auto">
          <MockTag tip="หน้านี้เป็นของต้นแบบ ใช้สาธิตการตรวจสอบด้วย QR Code การตรวจสอบทะเบียนประวัติจริงทำที่ระบบ SEIS ของสำนักงาน ก.พ.">ต้นแบบ</MockTag>
        </span>
      </header>

      <section className="bg-surface border-line shadow-raised rounded-card flex flex-col gap-4 border p-5 sm:p-6">
        <h1 className="text-ink-2 flex items-center gap-2 text-[13px] font-semibold">
          <ShieldCheck className="text-primary size-4" aria-hidden />
          ตรวจสอบเอกสารอิเล็กทรอนิกส์
        </h1>
        {v.valid ? (
          <>
            <div className="bg-ok-bg text-ok flex items-start gap-3 rounded-control px-4 py-3.5">
              <CircleCheckBig className="mt-0.5 size-6 shrink-0" aria-hidden />
              <div>
                <p className="text-[17px] font-bold">เอกสารถูกต้อง</p>
                <p className="text-[13.5px]">รหัสนี้ตรงกับทะเบียนประวัติที่รับรองครบแล้วในระบบ</p>
              </div>
            </div>
            <dl className="divide-line flex flex-col divide-y text-[14px]">
              {rows.map(([label, value]) => (
                <div key={label} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[170px_1fr]">
                  <dt className="text-muted text-[13px]">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div>
              <h2 className="text-ink-2 mb-2 text-[13px] font-semibold">ลายมือชื่ออิเล็กทรอนิกส์ {v.signatures.length} ราย</h2>
              <ol className="flex flex-col gap-2">
                {v.signatures.map((s) => (
                  <li key={s.box} className="border-line flex items-start gap-3 rounded-control border px-3 py-2.5 text-[13.5px]">
                    <CircleCheckBig className="text-ok mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0">
                      <span className="block font-semibold">{s.name}</span>
                      <span className="text-muted block text-xs">
                        {s.role} · {docDateTime(s.at)}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </>
        ) : (
          <div className="bg-danger-bg text-danger flex items-start gap-3 rounded-control px-4 py-3.5">
            <CircleX className="mt-0.5 size-6 shrink-0" aria-hidden />
            <div>
              <p className="text-[17px] font-bold">ไม่พบเอกสารตามรหัสนี้</p>
              <p className="text-[13.5px]">รหัสอาจพิมพ์ไม่ครบ หรือเอกสารนี้ไม่ได้ออกจากระบบ ตรวจรหัสบนเอกสารอีกครั้ง หรือติดต่อส่วนบริหารงานบุคคล</p>
            </div>
          </div>
        )}
        <p className="text-muted border-line border-t pt-3 text-xs">
          รหัสตรวจสอบ <span className="text-ink font-mono font-semibold">{v.code}</span>
        </p>
      </section>
      <p className="text-muted text-center text-xs leading-[1.6]">หน้านี้แสดงเฉพาะข้อมูลที่ใช้ยืนยันเอกสาร ไม่แสดงเลขประจำตัวประชาชนหรือที่อยู่ของเจ้าของประวัติ</p>
    </main>
  )
}
