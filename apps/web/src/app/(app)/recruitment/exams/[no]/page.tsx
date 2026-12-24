import type { ExamDetailDto } from "@mofhr/contracts"
import Link from "next/link"
import { EXAM_DOT } from "@/features/recruitment/channels"
import { ExamApplicants } from "@/features/recruitment/exam-applicants"
import { OwnExam } from "@/features/recruitment/own-application"
import { ExamNext } from "@/features/recruitment/exam-next"
import { ExamSteps } from "@/features/recruitment/exam-steps"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate, thRange } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { PersonName } from "@/shared/ui/person-name"
import { Pill, statusTone } from "@/shared/ui/pill"

/** Channel (ข), the SANHA guide's screen 02c: one exam, what to do on it now, and its applicants. */
export default async function ExamPage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [e, role] = await Promise.all([api<ExamDetailDto>(`/recruitment/exams/${no}`).catch(notFoundOn404), currentRole()])
  const s = e.schedule
  const listed = Math.max(0, e.list.filter((a) => a.rank !== null).length - e.seats)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยสอบแข่งขัน", href: "/recruitment/exams" }, { label: e.position.fullTitle }]}
        back={{ href: "/recruitment/exams", label: "ตำแหน่งสอบทั้งหมด" }}
        eyebrow={`ตำแหน่งสอบ ${e.no} · สอบแข่งขัน`}
        title={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {e.position.fullTitle}
            <span className="text-ink-2 inline-flex items-center gap-1.5 text-[14px] font-semibold">
              <span className={cn("size-2 rounded-full", EXAM_DOT[e.tone])} aria-hidden />
              {e.statusLabel}
            </span>
          </span>
        }
        meta={
          <>
            <span>{e.position.unitName}</span>
            <span>เลขที่ตำแหน่ง {e.position.no}</span>
            <span>เปิดสอบ {e.seats} อัตรา</span>
            <span>รับสมัคร {thRange(s.applyFrom, s.applyTo)}</span>
            <span>{e.degree}</span>
          </>
        }
      />
      {e.status === "cancelled" ? <Banner tone="warn">การสอบนี้ถูกยกเลิกแล้ว ตำแหน่งเลขที่ {e.position.no} กลับมาว่างและเลือกช่องทางสรรหาใหม่ได้</Banner> : <ExamSteps step={e.step} status={e.status} className="glass border-glass-edge shadow-soft rounded-card border px-4 py-4" />}

      {e.appointee ? (
        <div className="bg-ok-bg flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-5 py-3.5">
          <Avatar name={e.appointee.name} src={e.appointee.avatarUrl} className="size-10 text-sm" />
          <span className="text-ok font-semibold">บรรจุแล้ว: {e.appointee.name}</span>
          <Pill tone={statusTone(e.appointee.status)}>{e.appointee.status}</Pill>
          {can(role, "profile") ? <Link href={`/people/${e.appointee.id}`} className="text-primary font-semibold underline-offset-2 hover:underline">ดูโปรไฟล์ ›</Link> : null}
          {can(role, "org") ? <Link href="/org" className="text-primary font-semibold underline-offset-2 hover:underline">ดูในผังองค์กร ›</Link> : null}
        </div>
      ) : null}

      {/* the applicant sees their own application, never the list of the others */}
      {e.own ? <OwnExam exam={e} /> : <ExamNext exam={e} />}

      {e.own ? null : e.status === "open" ? (
        <Banner>
          ผู้สอบได้ลำดับที่ 1 จะถูกบรรจุเข้าตำแหน่งว่างเลขที่ {e.position.no} ของ{e.position.unitName} ผู้สอบได้ลำดับถัดไปขึ้นบัญชีไว้ 2 ปี
        </Banner>
      ) : e.status === "done" ? (
        <Banner>ประกาศผลแล้ว ผู้สอบได้ลำดับถัดไป {listed} คน ขึ้นบัญชีไว้ 2 ปี ใช้เป็นบัญชีผู้สอบแข่งขันได้สำหรับช่องทางคัดเลือกจากบัญชี</Banner>
      ) : null}

      {/* keyed by whether scores exist: once they do, the list starts sorted by score */}
      {e.own ? null : <ExamApplicants key={e.step >= 3 ? "scored" : "applied"} exam={e} />}

      <div className={cn("grid items-start gap-4", e.events.length > 0 && "lg:grid-cols-2")}>
        <Card>
          <CardHeader title="วิธีการคัดเลือกและเกณฑ์คะแนน" subtitle="ผู้สอบผ่านต้องได้คะแนนแต่ละภาคไม่ต่ำกว่าร้อยละ 60" />
          <div className="pill-sheet overflow-x-auto">
            <table className="pill-table min-w-[420px]">
              <thead>
                <tr>
                  <th>ภาค</th>
                  <th>วิธีการ</th>
                  <th className="text-center!">คะแนนเต็ม</th>
                  <th className="text-center!">เกณฑ์ผ่าน</th>
                </tr>
              </thead>
              <tbody>
                {e.parts.map((p) => (
                  <tr key={p.key}>
                    <td className="px-3 py-2.5"><PersonName name={p.name} /></td>
                    <td className="text-ink-2 px-3 py-2.5">{p.method}</td>
                    <td className="px-3 py-2.5 text-center font-semibold tabular-nums">{p.full ?? "—"}</td>
                    <td className="px-3 py-2.5 text-center font-semibold tabular-nums">{p.pass ?? "ต้องผ่าน"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {e.quals ? <p className="text-ink-2 mt-3 text-[13px]"><span className="text-muted">คุณสมบัติเฉพาะตำแหน่ง: </span>{e.quals}</p> : null}
        </Card>
        {e.events.length ? <Card>
          <CardHeader title="เหตุการณ์ของการสอบ" subtitle="ใหม่สุดอยู่บน · บันทึกเพิ่มได้อย่างเดียว" />
          <ol className="flex flex-col">
            {e.events.map((ev, i) => (
              <li key={i} className="relative flex gap-3 pb-3.5 last:pb-0">
                {i < e.events.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                <span className="text-[13px]">
                  <span className="text-muted block text-xs">{thDate(ev.at)}</span>
                  {ev.text}
                </span>
              </li>
            ))}
          </ol>
        </Card> : null}
      </div>
    </>
  )
}
