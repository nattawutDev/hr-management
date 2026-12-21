import { type MatchDto, holdLabel } from "@mofhr/contracts"
import Link from "next/link"
import { TransferView } from "@/features/insight/transfer-view"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { PageHeader } from "@/shared/ui/page-header"

const load = (position?: string) => api<MatchDto>(`/insight/matching${position ? `?position=${encodeURIComponent(position)}` : ""}`)

/**
 * Channel (ง), the SANHA guide's screen 04, over the matching's data: staff of other departments who could fill a
 * vacant post, and where each request stands. With no post asked for, it opens on the free post they fit best.
 */
export default async function TransferPage({ searchParams }: { searchParams: Promise<{ position?: string }> }) {
  const [sp, role] = await Promise.all([searchParams, currentRole()])
  const asked = sp.position && /^[0-9A-Za-z-]{1,12}$/.test(sp.position) ? sp.position : undefined
  let m = await load(asked)
  if (!asked && m.position) {
    const best = m.vacancies.filter((v) => !v.caseNo).sort((a, b) => b.others - a.others)[0]
    if (best && best.others > 0 && best.no !== m.position.no) m = await load(best.no)
  }
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined }, { label: "สรรหา โดยรับโอน" }]}
        back={can(role, "recruitment") ? { href: "/recruitment", label: "ภาพรวมสรรหา" } : undefined}
        title="รับโอน"
        meta={<span>รับโอนข้าราชการจากกรมอื่นในกระทรวง เพื่อเติมตำแหน่งที่ว่าง เลือกตำแหน่งปลายทาง แล้วดูว่าใครเข้าเกณฑ์และคำขออยู่ขั้นไหน</span>}
      />
      {m.position ? (
        <>
          <nav aria-label="ตำแหน่งปลายทาง" className="flex gap-2 overflow-x-auto pb-1">
            {m.vacancies.map((v) => {
              const on = v.no === m.position!.no
              return (
                <Link key={v.no} href={`/recruitment/transfer?position=${v.no}`} aria-current={on ? "page" : undefined} className={cn("shadow-soft relative flex min-w-[220px] shrink-0 flex-col rounded-control border px-3.5 py-2.5 transition-colors", on ? "bg-selected border-primary" : "bg-surface border-line hover:border-lavender-300")}>
                  <span className="text-[13.5px] font-semibold">{v.fullTitle}</span>
                  <span className="text-muted text-xs">
                    {v.unitName} · เลขที่ {v.no}
                  </span>
                  <span className={cn("mt-1 text-xs font-semibold", v.caseNo ? "text-warn" : "text-primary")}>{v.caseNo ? `มี${holdLabel(v.caseNo)}` : v.others ? `กรมอื่นเหมาะสม ${v.others} คน` : "ยังไม่มีผู้เหมาะสมจากกรมอื่น"}</span>
                  <LinkPending />
                </Link>
              )
            })}
          </nav>
          {m.crossDept ? null : <Banner tone="warn">บทบาทนี้ดูข้อมูลบุคลากรของกรมอื่นไม่ได้ จึงไม่มีรายชื่อผู้เข้าเกณฑ์รับโอน</Banner>}
          {m.blocked ? <Banner tone="warn">{m.blocked} ดูรายชื่อได้ แต่ยังขอรับโอนเข้าตำแหน่งนี้ไม่ได้</Banner> : null}
          <TransferView key={m.position.no} m={m} />
          {m.transferred.length ? (
            <Card>
              <CardHeader title="รับโอนแล้ว" subtitle="ข้าราชการกรมอื่นที่เข้ามาดำรงตำแหน่งใน สป.กค. ผ่านระบบนี้" />
              <ul className="divide-line -my-1 flex flex-col divide-y text-[13px]">
                {m.transferred.map((n) => (
                  <li key={n.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5">
                    <span className="min-w-[200px] flex-1 font-semibold">{n.name}</span>
                    <span className="text-muted">
                      จาก{n.deptName} · เลขที่ตำแหน่ง {n.positionNo}
                      {n.importedAt ? ` · ${thDate(n.importedAt)}` : ""}
                    </span>
                    {n.personId && can(role, "profile") ? (
                      <Link href={`/people/${n.personId}`} className="text-primary font-semibold underline-offset-2 hover:underline">
                        ดู profile ›
                      </Link>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      ) : (
        <p className="bg-surface border-line text-muted rounded-card border px-5 py-10 text-center text-[13px]">ไม่มีตำแหน่งว่างในขณะนี้</p>
      )}
    </>
  )
}
