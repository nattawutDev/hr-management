import type { CaseSummaryDto, ExamListDto } from "@mofhr/contracts"
import { BriefcaseBusiness, ChevronRight, FilePen, Plus, Trophy, UserRoundCheck, Users } from "lucide-react"
import Link from "next/link"
import { cancelExam } from "@/features/recruitment/actions"
import { ExamList } from "@/features/recruitment/exam-list"
import { FigureCard } from "@/features/recruitment/figure-card"
import { mayOpen } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { num, thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag } from "@/shared/ui/pill"

const TABS = ["all", "open", "exam", "done"] as const

/** Channel (ข), the SANHA guide's screen 02: every exam created, where each stands, and the way to create one. */
export default async function ExamsPage({ searchParams }: { searchParams: Promise<{ tab?: string; new?: string }> }) {
  const [sp, role, d, cases] = await Promise.all([searchParams, currentRole(), api<ExamListDto>("/recruitment/exams"), api<CaseSummaryDto[]>("/recruitment/cases").catch(() => [] as CaseSummaryDto[])])
  // recruitment cases whose executive chose the competitive exam: they walk the channel's steps one by one
  const byFlow = cases.filter((c) => c.channel === "exam")
  const live = d.exams.filter((e) => e.status !== "cancelled")
  const tab = TABS.find((t) => t === sp.tab) ?? "all"
  const canStartCase = mayOpen(role, "/recruitment/cases/new")
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยสอบแข่งขัน" }]}
        back={{ href: "/recruitment", label: "ภาพรวมสรรหา" }}
        title="สรรหา โดยสอบแข่งขัน"
        meta={
          <>
            <span>สอบแข่งขันเพื่อบรรจุเข้ารับราชการในตำแหน่งที่เปิดรับ</span>
            <MockTag tip="ระบบรับสมัครออนไลน์ยังไม่มี รายชื่อผู้สมัครและคะแนนสร้างขึ้นเพื่อสาธิต ขั้นตอน 5 ขั้นของช่องทางนี้ยังรอยืนยันกับเจ้าของกระบวนการ">ผู้สมัครจำลอง</MockTag>
          </>
        }
        actions={
          d.canManage ? (
            <LinkButton href="/recruitment/exams/new" variant={canStartCase ? "outline" : "primary"} tip="เลือกตำแหน่งว่าง แล้วกำหนดรายละเอียดการสอบ">
              <Plus className="size-4" aria-hidden />
              สร้างตำแหน่งสอบ
            </LinkButton>
          ) : null
        }
      />
      <Card>
        <CardHeader
          title="สอบแข่งขันตามขั้นตอนของงานสรรหา"
          subtitle="เริ่มจากตำแหน่งว่าง เมื่อผู้บริหารเลือกช่องทางสอบแข่งขัน งานเดินทีละขั้น: ตั้งคณะกรรมการและประกาศรับสมัคร สมัครสอบ สอบภาค ข และ ค ขึ้นบัญชี รายงานผลต่อ ก.พ. เรียกรายงานตัว จนสั่งบรรจุ"
          aside={
            canStartCase ? (
              <LinkButton href="/recruitment/cases/new" variant="primary" size="sm" tip="แจ้งตำแหน่งว่างเพื่อเปิดงานสรรหา แล้วผู้บริหารเลือกช่องทางสอบแข่งขัน">
                <Plus className="size-4" aria-hidden />
                เริ่มสรรหา
              </LinkButton>
            ) : null
          }
        />
        {d.canManage && canStartCase ? (
          <p className="text-ink-2 -mt-2 mb-3 text-[13px]">ใช้ “เริ่มสรรหา” เมื่อจะเดินงานสอบครบทุกขั้นจนสั่งบรรจุ ใช้ “สร้างตำแหน่งสอบ” เมื่อต้องการตำแหน่งสอบแบบย่อ 5 ขั้นด้านล่าง</p>
        ) : null}
        {byFlow.length ? (
          <ul className="divide-line divide-y text-[13.5px]">
            {byFlow.map((c) => (
              <li key={c.no} className="row-link group flex flex-wrap items-center gap-3 py-2.5">
                <Link href={`/recruitment/${c.no}`} className="row-target text-primary font-semibold">
                  {c.no}
                </Link>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{c.position.fullTitle}</span>
                  <span className="text-ink-2 block text-[13px]">{c.status === "open" ? (c.nextTask ?? "") : "ปิดแล้ว"}</span>
                </span>
                <span className="text-muted text-xs">{c.status === "open" ? `รอ ${c.waitingFor.join(" · ")}` : c.stageName}</span>
                <ChevronRight className="text-faint group-hover:text-primary size-4" aria-hidden />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-[13.5px]">{role === "cand" ? "ยังไม่มีการสอบที่ถึงขั้นของคุณ" : "ยังไม่มีงานสรรหาที่เลือกช่องทางสอบแข่งขัน"}</p>
        )}
      </Card>
      <h2 className="text-ink-2 -mb-1 flex flex-wrap items-center gap-2 text-[13px] font-semibold">
        ตำแหน่งสอบแบบย่อ 5 ขั้น
        <MockTag tip="หน้าจอชุดนี้เดิน 5 ขั้นของต้นแบบเอง ไม่ได้เดินทีละขั้นตามผังกระบวนการ ใช้ดูภาพรวมผู้สมัครและคะแนน">ขั้นตอนของต้นแบบ</MockTag>
      </h2>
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

      <ExamList exams={d.exams} canManage={d.canManage} own={role === "cand"} initialTab={tab} fresh={sp.new && /^E\d{3}$/.test(sp.new) ? sp.new : null} />
    </>
  )
}
