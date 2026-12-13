import type { OrgHalfYearDto } from "@mofhr/contracts"
import Link from "next/link"
import { HalfYearDocument } from "@/features/org/pay-forms"
import { PrintButton } from "@/features/profile/print-button"
import { api } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * The report of the definitions of posts that the ministry sends to the OCSC twice a year, in April and in October
 * (ว 2/2558 ข้อ 12.3; the last box of the flow of a request to change a post). One round at a time: the definitions in
 * force within its half-year, from the requests made in this system and from the chart's own history.
 */
export default async function HalfYearPage({ searchParams }: { searchParams: Promise<{ round?: string }> }) {
  const { round } = await searchParams
  const f = await api<OrgHalfYearDto>(`/org/changes/report${round && /^\d{4}-(04|10)$/.test(round) ? `?round=${round}` : ""}`)
  return (
    <>
      <div className="print:hidden">
        <PageHeader
          crumbs={[{ label: "โครงสร้างและอัตรากำลัง" }, { label: "คำขอเปลี่ยนตำแหน่ง", href: "/org/changes" }, { label: "รายงานผลการกำหนดตำแหน่ง" }]}
          back={{ href: "/org/changes", label: "คำขอเปลี่ยนตำแหน่งทั้งหมด" }}
          eyebrow="รายงานต่อ ก.พ. ปีละ 2 ครั้ง"
          title={`รายงานผลการกำหนดตำแหน่ง ${f.round.label}`}
          meta={
            <>
              <span>
                มติที่มีผล {thDate(f.round.from)} – {thDate(f.round.to)}
              </span>
              <span>{f.rows.length} รายการ</span>
              <Pill tone={f.round.current ? "warn" : "neutral"}>ส่งภายใน {thDate(f.round.dueBy)}</Pill>
              <MockTag tip="หนังสือ ว 2/2558 ไม่ได้กำหนดแบบของรายงานนี้ ต้นแบบจัดรูปแบบเองจากข้อมูลของคำขอ และยังไม่ได้บันทึกว่าส่งรายงานแล้ว">รูปแบบของต้นแบบ</MockTag>
            </>
          }
          actions={<PrintButton label="พิมพ์ / บันทึกเป็น PDF" />}
        />
      </div>
      <nav aria-label="รอบรายงาน" className="flex flex-wrap items-center gap-2 text-[13px] print:hidden">
        <span className="text-ink-2 font-semibold">รอบรายงาน</span>
        {f.rounds.map((r) => (
          <Link
            key={r.key}
            href={`/org/changes/report?round=${r.key}`}
            aria-current={r.key === f.round.key ? "page" : undefined}
            className={r.key === f.round.key ? "bg-primary text-primary-fg rounded-full px-3 py-1 font-semibold" : "border-line hover:bg-surface-muted rounded-full border px-3 py-1"}
          >
            {r.label} · {r.count}
          </Link>
        ))}
      </nav>
      <Banner className="print:hidden">
        อ.ก.พ. กระทรวงจัดทำรายงานผลการกำหนดตำแหน่งเสนอ ก.พ. ปีละ 2 ครั้ง: มติที่มีผล 1 ตุลาคม – 31 มีนาคม รายงานภายในเดือนเมษายน และมติที่มีผล 1 เมษายน – 30 กันยายน รายงานภายในเดือนตุลาคม ระบบรวบรวมรายการให้จากคำขอที่มีผลแล้ว
      </Banner>
      <HalfYearDocument f={f} />
    </>
  )
}
