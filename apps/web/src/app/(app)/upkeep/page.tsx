import { type UpkeepKind, type UpkeepSummaryDto, UPKEEP_KINDS } from "@mofhr/contracts"
import { CalendarClock, ChevronRight, ClipboardPen, FileClock, Hourglass, Plus } from "lucide-react"
import Link from "next/link"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill, Tag } from "@/shared/ui/pill"

const ICON = { movement: FileClock, edit: ClipboardPen, retire: Hourglass } as const
/** Who starts each kind of work, and what the button that starts it says. */
const START: Record<UpkeepKind, { role: string; label: string }> = {
  movement: { role: "hr", label: "รับแจ้งคำสั่ง" },
  edit: { role: "cand", label: "ยื่นคำขอแก้ไขข้อมูล" },
  retire: { role: "hr", label: "เริ่มรอบประจำปี" },
}

/**
 * Work on records that already exist (the SA's M1B): movements the registrar records, owners' requests to change
 * their personal data, and the yearly retirement round. One list, three kinds, each started by the lane the flow
 * gives it to.
 */
export default async function UpkeepPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const [{ kind }, items, role] = await Promise.all([searchParams, api<UpkeepSummaryDto[]>("/profile/upkeep"), currentRole()])
  const picked = UPKEEP_KINDS.find((k) => k.key === kind)?.key ?? null
  const shown = picked ? items.filter((i) => i.kind === picked) : items
  const mine = items.filter((i) => i.mine)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "ปรับปรุงทะเบียนประวัติ" }]}
        title="ปรับปรุงทะเบียนประวัติ"
        meta={<span>งานหลังทะเบียนประวัติ ส่วนที่ 1 รับรองแล้ว: บันทึกความเคลื่อนไหว คำขอแก้ไขข้อมูลส่วนตัว และควบคุมเกษียณอายุ</span>}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        {UPKEEP_KINDS.map((k) => {
          const Icon = ICON[k.key]
          const all = items.filter((i) => i.kind === k.key)
          const open = all.filter((i) => i.status === "open")
          return (
            <Card key={k.key} className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-control">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-[16px] leading-[1.4]">{k.label}</h2>
                  <p className="text-ink-2 mt-0.5 text-[13px] leading-[1.55]">{k.hint}</p>
                </div>
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-2 text-[13px]">
                {open.length ? <Pill tone="warn">รอดำเนินการ {open.length}</Pill> : <Pill tone="ok">ไม่มีงานค้าง</Pill>}
                <span className="text-muted tabular-nums">เสร็จแล้ว {all.length - open.length}</span>
                <span className="flex-1" />
                {START[k.key].role === role ? (
                  <LinkButton href={`/upkeep/new/${k.key}`} variant="primary" size="sm">
                    <Plus className="size-4" aria-hidden />
                    {START[k.key].label}
                  </LinkButton>
                ) : null}
              </div>
            </Card>
          )
        })}
      </div>
      <Banner>
        แต่ละเรื่องเริ่มโดยผู้ที่เกี่ยวข้อง: ผู้จัดทำทะเบียนประวัติรับแจ้งคำสั่งและเริ่มรอบเกษียณ เจ้าของประวัติยื่นคำขอแก้ไขข้อมูลของตนเอง เมื่อเสร็จ ระบบบันทึกลงทะเบียนประวัติ ส่วนที่ 2 ประวัติการรับราชการ
        {mine.length ? ` · มี ${mine.length} งานรอคุณ` : ""}
      </Banner>
      <Card>
        <CardHeader
          title="รายการ"
          subtitle="คลิกแถวเพื่อเปิดและดำเนินการ"
          aside={
            <nav aria-label="กรองตามประเภท" className="flex flex-wrap gap-1.5">
              {[{ key: null, label: "ทั้งหมด" }, ...UPKEEP_KINDS].map((k) => (
                <Link
                  key={k.key ?? "all"}
                  href={k.key ? `/upkeep?kind=${k.key}` : "/upkeep"}
                  aria-current={picked === k.key ? "page" : undefined}
                  className={cn("rounded-full border px-3 py-1 text-[13px] font-medium transition-colors", picked === k.key ? "bg-primary text-primary-fg border-transparent" : "border-line-strong text-ink-2 hover:bg-selected")}
                >
                  {k.label}
                </Link>
              ))}
            </nav>
          }
        />
        {shown.length ? (
          <div className="border-line overflow-x-auto rounded-control border">
            <table className="w-full min-w-[860px] text-[13px]">
              <thead className="bg-surface-muted text-muted text-left text-xs">
                <tr>
                  <th className="px-3 py-2 font-semibold">เลขที่</th>
                  <th className="px-3 py-2 font-semibold">ประเภท</th>
                  <th className="px-3 py-2 font-semibold">เรื่อง</th>
                  <th className="px-3 py-2 font-semibold">สถานะ</th>
                  <th className="px-3 py-2 font-semibold">เริ่มเมื่อ</th>
                  <th className="w-8 px-3 py-2" />
                </tr>
              </thead>
              <tbody className="divide-line divide-y">
                {shown.map((i) => (
                  <tr key={i.no} className="row-link group">
                    <td className="px-3 py-3">
                      <Link href={`/upkeep/${i.no}`} className="row-target text-primary font-semibold">
                        {i.no}
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <Tag>{i.kindLabel}</Tag>
                    </td>
                    <td className="px-3 py-3">
                      <span className="flex items-center gap-2.5">
                        {i.person ? <Avatar name={i.person.name} src={i.person.avatarUrl} className="size-9 shrink-0 text-[13px]" /> : null}
                        <span className="min-w-0">
                          {i.person ? <span className="block font-medium">{i.person.name}</span> : null}
                          <span className={i.person ? "text-ink-2 block" : "block font-medium"}>{i.subject}</span>
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {i.status === "done" ? <Pill tone="ok">เสร็จแล้ว</Pill> : i.status === "rejected" ? <Pill tone="danger">ไม่เห็นชอบ</Pill> : <Pill tone={i.mine ? "warn" : "neutral"}>{i.mine ? "รอคุณ" : `รอ ${i.waitingFor}`}</Pill>}
                      {i.dueAt ? (
                        <span className={cn("mt-0.5 flex items-center gap-1 text-xs tabular-nums", i.late ? "text-danger font-semibold" : "text-muted")}>
                          <CalendarClock className="size-3.5" aria-hidden />
                          {i.late ? "เกินกำหนด " : "ภายใน "}
                          {thDate(i.dueAt)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 tabular-nums">{thDate(i.createdAt)}</td>
                    <td className="px-3 py-3">
                      <ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-[13.5px]">ยังไม่มีรายการ{picked ? `ประเภท${UPKEEP_KINDS.find((k) => k.key === picked)?.label}` : ""}</p>
        )}
      </Card>
      {/* [mock] which demo role plays which party: ผู้จัดทำทะเบียนประวัติใช้บทบาท สบค. · เจ้าของประวัติใช้บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก · ผู้ควบคุมทะเบียนประวัติและ อ.ก.พ. กรม ใช้บทบาท ผู้บริหาร · สำนักงาน ก.พ. ใช้บทบาท ก.พ.. Not shown on the page (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม"). */}
      <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ จึงใช้บทบาทที่มีอยู่แทนผู้เกี่ยวข้องแต่ละกลุ่ม">บทบาทจำลอง</MockTag>
    </>
  )
}
