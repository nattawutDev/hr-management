import type { CaseSummaryDto, FlowInfoDto, TaskDto } from "@mofhr/contracts"
import { ChevronRight, ListTodo, Plus } from "lucide-react"
import Link from "next/link"
import { TaskList } from "@/features/recruitment/task-row"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

/** Channel (ก): the cases that walk the SA's flow. Reached from the hub's "คัดเลือกจากบัญชี" card. */
export default async function CasesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const pending = (await searchParams).show === "pending"
  const [cases, flow, role, tasks] = await Promise.all([api<CaseSummaryDto[]>("/recruitment/cases"), api<FlowInfoDto>("/recruitment/flow"), currentRole(), api<TaskDto[]>("/recruitment/tasks")])
  const open = cases.filter((c) => c.status === "open")
  // Every step that waits, of every open case: the card's figure and the list under it count the same things.
  const mine = tasks.filter((t) => t.mine)
  const others = tasks.filter((t) => !t.mine)
  const sa = flow.channels.find((c) => c.name.startsWith("(ก)"))
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "คัดเลือกจากบัญชี" }]}
        back={{ href: "/recruitment", label: "ภาพรวมสรรหา" }}
        // The channel's name is the SA's own, read from the flow file, never retyped.
        title={sa ? sa.name.replace(/<[^>]+>/g, "").replace(/^\(.\)\s*/, "") : "คัดเลือกจากบัญชี"}
        meta={sa ? <span className="flow-text" dangerouslySetInnerHTML={{ __html: `ช่องทาง ${sa.name} · ${sa.rule}` }} /> : null}
        actions={
          role === "div" || role === "hr" ? (
            <LinkButton href="/recruitment/cases/new" variant="primary" tip="เลือกตำแหน่งว่างจากรายการ แจ้งตำแหน่งว่างและแนบหนังสือ เพื่อเปิดงานสรรหา">
              <Plus className="size-4" aria-hidden />
              เริ่มจากตำแหน่งว่าง
            </LinkButton>
          ) : null
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="งานสรรหาทั้งหมด" value={cases.length} />
        <StatCard label="กำลังดำเนินการ" value={open.length}>{open.length ? <Pill tone="warn">รอดำเนินการ</Pill> : null}</StatCard>
        <StatCard label="ปิดแล้ว" value={cases.length - open.length} />
        <StatCard label="งานที่รอดำเนินการ" value={tasks.length} caption="รวมทุกงานสรรหาที่เปิดอยู่ · กดเพื่อดูรายการ" href="/recruitment/cases?show=pending#pending" tip="แสดงรายการงานที่รอดำเนินการของทุกงานสรรหาที่เปิดอยู่ ว่ารอใคร และเปิดไปทำได้ทันที" />
      </div>
      {pending ? (
        <Card className="border-lavender-300 scroll-mt-24">
          <div id="pending" className="scroll-mt-24" />
          <CardHeader
            title={
              <span className="flex items-center gap-2">
                <ListTodo className="text-primary size-5" aria-hidden />
                งานที่รอดำเนินการ {tasks.length} งาน
              </span>
            }
            subtitle="ทุกงานที่รออยู่ของงานสรรหาที่เปิดอยู่ แต่ละแถวคือหนึ่งงาน บอกว่ารอใครและทำที่หน้าจอใด"
            aside={
              <Link href="/recruitment/cases" scroll={false} className="text-primary text-[13px] font-semibold underline-offset-2 hover:underline">
                ซ่อนรายการ
              </Link>
            }
          />
          {tasks.length ? (
            <div className="flex flex-col gap-4">
              {mine.length ? (
                <section aria-label="งานที่รอคุณ">
                  <h3 className="text-ink-2 mb-1 text-[13px] font-semibold">รอคุณ {mine.length} งาน</h3>
                  <TaskList tasks={mine} empty="ไม่มี" />
                </section>
              ) : null}
              {others.length ? (
                <section aria-label="งานที่รอผู้รับผิดชอบอื่น">
                  <h3 className="text-ink-2 mb-1 text-[13px] font-semibold">รอผู้รับผิดชอบอื่น {others.length} งาน</h3>
                  <TaskList tasks={others} muted empty="ไม่มี" />
                </section>
              ) : null}
            </div>
          ) : (
            <p className="text-muted text-[13.5px]">ไม่มีงานที่รอดำเนินการ</p>
          )}
        </Card>
      ) : null}
      <Banner>
        ช่องทางนี้ทำทีละงาน แยกตามผู้รับผิดชอบ แต่ละงานบอกว่าต้องทำอะไร ต้องบันทึกอะไร และเสร็จแล้วงานไปที่ใคร เปิดงานสรรหาเพื่อดูงานที่รออยู่
      </Banner>
      <Card>
        <CardHeader title="รายการงานสรรหา" subtitle="คลิกแถวเพื่อเปิดงานสรรหา" />
        <div className="border-line overflow-x-auto rounded-control border">
          <table className="w-full min-w-[760px] text-[13px]">
            <thead className="bg-surface-muted text-muted text-left text-xs">
              <tr>
                <th className="px-3 py-2 font-semibold">เลขที่</th>
                <th className="px-3 py-2 font-semibold">ตำแหน่ง</th>
                <th className="px-3 py-2 font-semibold">หน่วยงาน</th>
                <th className="px-3 py-2 font-semibold">งานที่รออยู่</th>
                <th className="px-3 py-2 font-semibold">รอใคร</th>
                <th className="px-3 py-2 font-semibold">เปิดเมื่อ</th>
                <th className="w-8 px-3 py-2" />
              </tr>
            </thead>
            <tbody className="divide-line divide-y">
              {cases.map((c) => (
                <tr key={c.no} className="row-link group">
                  <td className="px-3 py-3">
                    <Link href={`/recruitment/${c.no}`} className="row-target text-primary font-semibold">{c.no}</Link>
                  </td>
                  <td className="px-3 py-3 font-medium">
                    {c.position.fullTitle}
                    {/* a case may run the competitive exam, once its executive chooses that channel */}
                    {c.channel === "exam" ? <span className="text-primary block text-xs font-semibold">ช่องทางสอบแข่งขัน</span> : null}
                  </td>
                  <td className="px-3 py-3">{c.position.unitName}</td>
                  <td className="max-w-[340px] px-3 py-3">
                    {c.nextTask ?? "—"}
                    {c.tokens.length > 1 ? <span className="text-muted"> และอีก {c.tokens.length - 1} งาน</span> : null}
                    <span className="text-muted block text-xs">ช่วง: {c.stageName}</span>
                  </td>
                  <td className="px-3 py-3">{c.status === "open" ? <Pill tone="warn">รอ {c.waitingFor.join(" · ")}</Pill> : <Pill tone="neutral">ปิดแล้ว</Pill>}</td>
                  <td className="px-3 py-3 tabular-nums">{thDate(c.openedAt)}</td>
                  <td className="px-3 py-3"><ChevronRight className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
