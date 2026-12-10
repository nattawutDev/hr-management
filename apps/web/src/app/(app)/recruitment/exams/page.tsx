import type { ExamListDto } from "@mofhr/contracts"
import { BriefcaseBusiness, FilePen, Plus, Trophy, UserRoundCheck, Users } from "lucide-react"
import Link from "next/link"
import { cancelExam } from "@/features/recruitment/actions"
import { ExamList } from "@/features/recruitment/exam-list"
import { FigureCard } from "@/features/recruitment/figure-card"
import { api } from "@/shared/lib/api"
import { num, thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

const TABS = ["all", "open", "exam", "done"] as const

/** Channel (ข), the SANHA guide's screen 02: every exam created, where each stands, and the way to create one. */
export default async function ExamsPage({ searchParams }: { searchParams: Promise<{ tab?: string; new?: string }> }) {
  const [sp, d] = await Promise.all([searchParams, api<ExamListDto>("/recruitment/exams")])
  const live = d.exams.filter((e) => e.status !== "cancelled")
  const tab = TABS.find((t) => t === sp.tab) ?? "all"
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "แข่งขัน" }]}
        back={{ href: "/recruitment", label: "ภาพรวมสรรหา" }}
        title="แข่งขัน"
        meta={
          <>
            <span>สอบแข่งขันเพื่อบรรจุเข้ารับราชการในตำแหน่งที่เปิดรับ</span>
            <MockTag tip="ระบบรับสมัครออนไลน์ยังไม่มี รายชื่อผู้สมัครและคะแนนสร้างขึ้นเพื่อสาธิต ขั้นตอน 5 ขั้นของช่องทางนี้ยังรอยืนยันกับเจ้าของกระบวนการ">ผู้สมัครจำลอง</MockTag>
          </>
        }
        actions={
          d.canManage ? (
            <LinkButton href="/recruitment/exams/new" variant="primary" tip="เลือกตำแหน่งว่าง แล้วกำหนดรายละเอียดการสอบ">
              <Plus className="size-4" aria-hidden />
              สร้างตำแหน่งสอบ
            </LinkButton>
          ) : null
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FigureCard icon={<Trophy />} label="ตำแหน่งสอบที่สร้างแล้ว" value={live.length} unit="ตำแหน่ง" caption="ไม่นับร่างและที่ยกเลิก" />
        <FigureCard icon={<BriefcaseBusiness />} label="อัตราที่เปิดสอบรวม" value={live.reduce((s, e) => s + e.seats, 0)} unit="อัตรา" caption="หนึ่งตำแหน่งสอบเปิด 1 อัตรา" />
        <FigureCard icon={<Users />} label="ผู้สมัครทั้งหมด" value={num(live.reduce((s, e) => s + e.applicants, 0))} unit="คน" caption="รวมทุกตำแหน่งสอบ" />
        <FigureCard icon={<UserRoundCheck />} tone="ok" label="กำลังดำเนินการ" value={live.filter((e) => e.status === "open").length} unit="ตำแหน่ง" caption="ยังไม่ประกาศผล" />
      </div>

      {d.drafts.length ? (
        <Card>
          <CardHeader title="ร่างที่ยังไม่เผยแพร่" subtitle="ร่างยังไม่นับเป็นตำแหน่งสอบ และยังไม่จองตำแหน่งว่าง" />
          <ul className="divide-line -my-1 flex flex-col divide-y">
            {d.drafts.map((x) => (
              <li key={x.no} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2.5 text-[13px]">
                <FilePen className="text-muted size-4" aria-hidden />
                <span className="min-w-[200px] flex-1 font-semibold">{x.title}</span>
                <span className="text-muted">
                  {x.no} · บันทึกเมื่อ {thDate(x.savedAt)}
                </span>
                <Link href={`/recruitment/exams/new?draft=${x.no}`} className="text-primary font-semibold underline-offset-2 hover:underline">
                  แก้ไขต่อ ›
                </Link>
                <ConfirmButton action={cancelExam.bind(null, x.no)} label="ลบร่าง" title="ลบร่างนี้" confirm="ลบร่าง" danger variant="quiet" size="sm" className="text-danger!">
                  <p>
                    ลบร่างตำแหน่งสอบ <b>{x.title}</b> ({x.no}) ลบแล้วกู้คืนไม่ได้
                  </p>
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <ExamList exams={d.exams} canManage={d.canManage} initialTab={tab} fresh={sp.new && /^E\d{3}$/.test(sp.new) ? sp.new : null} />
    </>
  )
}
