import { type MatchDto, type WorkSystemDto, holdLabel } from "@mofhr/contracts"
import { ChevronRight, Plus } from "lucide-react"
import Link from "next/link"
import { Suspense } from "react"
import { TransferView } from "@/features/insight/transfer-view"
import { can } from "@/features/shell/role-views"
import { BoardSkeleton, SystemBoard } from "@/features/work/board/system-board"
import { mayOpen } from "@/shared/lib/access"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { LinkPending } from "@/shared/ui/link-pending"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"
import { Strip } from "@/shared/ui/strip"

const load = (position?: string) => api<MatchDto>(`/insight/matching${position ? `?position=${encodeURIComponent(position)}` : ""}`)

/**
 * What the civil servant sees of it (the sheet "Side Bar", 22 Dec 2026): they file their wish to move and follow it. The
 * request is the one of การโอนย้าย (M10A), so nobody else's name or fit is read here.
 */
async function OwnTransfer() {
  const s = await api<WorkSystemDto>("/work/relocate")
  const start = s.kinds.find((k) => k.key === "request" && k.canStart)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ" }, { label: "สรรหา โดยรับโอน" }]}
        title="สรรหา โดยรับโอน"
        meta={<span>แจ้งความประสงค์ขอโอนหรือย้าย และติดตามว่าคำขอของคุณอยู่ขั้นไหน</span>}
        actions={
          start ? (
            <LinkButton href="/work/relocate/new/request" variant="primary" tip={start.hint}>
              <Plus className="size-4" aria-hidden />
              ยื่นคำขอโอนย้าย
            </LinkButton>
          ) : null
        }
      />
      <Card>
        <CardHeader title="คำขอของคุณ" subtitle="กดที่คำขอเพื่อดูรายละเอียดและขั้นตอนที่ผ่านมาแล้ว" />
        {s.items.length ? (
          <ul className="divide-line -my-1 flex flex-col divide-y">
            {s.items.map((i) => (
              <li key={i.no} className="row-link group flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-[220px] flex-1">
                  <Link href={`/work/relocate/${i.no}`} className="row-target block font-semibold">
                    {i.title}
                  </Link>
                  <span className="text-muted block text-xs">
                    {i.no} · ยื่นเมื่อ {thDate(i.startedAt)}
                  </span>
                </span>
                <span className="text-ink-2 text-[13.5px]">{i.status === "done" ? i.ended : (i.waiting[0]?.title ?? "")}</span>
                <Pill tone={i.mine ? "info" : i.status === "done" ? "ok" : "warn"}>{i.mine ? "รอคุณ" : i.status === "done" ? "เสร็จแล้ว" : `รอ ${i.waiting[0]?.laneName ?? ""}`}</Pill>
                <ChevronRight className="text-faint group-hover:text-primary size-4" aria-hidden />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted text-[13.5px]">คุณยังไม่มีคำขอโอนย้าย</p>
        )}
      </Card>
      <Suspense fallback={<BoardSkeleton />}>
        <SystemBoard system="relocate" />
      </Suspense>
    </>
  )
}

/**
 * Channel (ง), the SANHA guide's screen 04, over the matching's data: staff of other departments who could fill a
 * vacant post, and where each request stands. With no post asked for, it opens on the free post they fit best.
 */
export default async function TransferPage({ searchParams }: { searchParams: Promise<{ position?: string }> }) {
  const [sp, role] = await Promise.all([searchParams, currentRole()])
  if (role === "emp") return <OwnTransfer />
  const asked = sp.position && /^[0-9A-Za-z-]{1,12}$/.test(sp.position) ? sp.position : undefined
  // the requests of การโอนย้าย that take someone into the same posts: this page finds people, that one carries a request
  // from the other agency's letter to the order
  const [first, moves] = await Promise.all([load(asked), mayOpen(role, "/work/relocate") ? api<WorkSystemDto>("/work/relocate").catch(() => null) : null])
  let m = first
  if (!asked && m.position) {
    const best = m.vacancies.filter((v) => !v.caseNo).sort((a, b) => b.others - a.others)[0]
    if (best && best.others > 0 && best.no !== m.position.no) m = await load(best.no)
  }
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: can(role, "recruitment") ? "/recruitment" : undefined }, { label: "สรรหา โดยรับโอน" }]}
        back={can(role, "recruitment") ? { href: "/recruitment", label: "ภาพรวมสรรหา" } : undefined}
        title="สรรหา โดยรับโอน"
        meta={<span>รับโอนข้าราชการจากกรมอื่นในกระทรวง เพื่อเติมตำแหน่งที่ว่าง เลือกตำแหน่งปลายทาง แล้วดูว่าใครเข้าเกณฑ์และคำขออยู่ขั้นไหน</span>}
        actions={
          moves ? (
            <LinkButton href="/work/relocate" variant="outline" tip="เรื่องขอโอนและขอย้าย ตั้งแต่รับหนังสือจนมีคำสั่งและรายงานตัว">
              การโอนย้าย
            </LinkButton>
          ) : null
        }
      />
      {m.position ? (
        <>
          <Strip at={m.position.no} label="ตำแหน่งปลายทาง">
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
          </Strip>
          {m.crossDept ? null : <Banner tone="warn">บทบาทนี้ดูข้อมูลบุคลากรของกรมอื่นไม่ได้ จึงไม่มีรายชื่อผู้เข้าเกณฑ์รับโอน</Banner>}
          {m.blocked ? <Banner tone="warn">{m.blocked} ดูรายชื่อได้ แต่ยังขอรับโอนเข้าตำแหน่งนี้ไม่ได้</Banner> : null}
          <TransferView
            key={m.position.no}
            m={m}
            moves={(moves?.items ?? []).filter((i) => i.status === "open" && i.post === m.position!.no).map((i) => ({ no: i.no, title: i.kindName, to: i.mine ? "รอคุณ" : `รอ${i.waiting[0]?.to ?? ""}` }))}
            start={moves?.kinds.some((k) => k.key === "incoming" && k.canStart) ? { href: "/work/relocate/new/incoming", label: moves.kinds.find((k) => k.key === "incoming")!.verb } : null}
          />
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
                        ดูโปรไฟล์ ›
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
