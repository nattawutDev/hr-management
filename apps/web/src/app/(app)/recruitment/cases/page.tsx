import type { CaseSummaryDto, FlowInfoDto, TaskDto } from "@mofhr/contracts"
import { BriefcaseBusiness, ChevronRight, ListTodo, Plus } from "lucide-react"
import Link from "next/link"
import { circulars } from "@/features/recruitment/channels"
import { TaskList } from "@/features/recruitment/task-row"
import { PAGE_NAMES, ROLE_VIEWS, mayOpen } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Banner } from "@/shared/ui/banner"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"
import { type PillRow, PillTable } from "@/shared/ui/pill-table"

/** Channel (ก): the cases that walk the SA's flow. Reached from the hub's "คัดเลือกจากบัญชี" card. */
export default async function CasesPage({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const pending = (await searchParams).show === "pending"
  const [cases, flow, role, feed] = await Promise.all([api<CaseSummaryDto[]>("/recruitment/cases"), api<FlowInfoDto>("/recruitment/flow"), currentRole(), api<TaskDto[]>("/recruitment/tasks")])
  // Every step that waits, of every open case: the card's figure and the list under it count the same things.
  // The agency that owns a list and the applicant are given only the cases that came to them, and their own steps.
  const listed = new Set(cases.map((c) => c.no))
  const tasks = feed.filter((t) => listed.has(t.caseNo) && (t.mine || ROLE_VIEWS[role].seesOthersQueue))
  const mine = tasks.filter((t) => t.mine)
  const others = tasks.filter((t) => !t.mine)
  const sa = flow.channels.find((c) => c.name.startsWith("(ก)"))
  const waitsOnMe = new Set(mine.map((t) => t.caseNo))
  // the stages in the flow's order, as the cases name them
  const stages = [...new Map([...cases].sort((a, b) => a.stageAt - b.stageAt).map((c) => [c.stageName, c.stageAt])).keys()]
  const rows: PillRow[] = cases.map((c) => {
    const me = c.status === "open" && waitsOnMe.has(c.no)
    const who = c.status !== "open" ? "ปิดแล้ว" : me ? "รอคุณ" : "รอผู้รับผิดชอบอื่น"
    return {
      id: c.no,
      link: true,
      lit: me,
      facets: { unit: c.position.unitName, stage: c.stageName, who },
      sort: { case: c.no, unit: c.position.unitName, stage: c.stageAt, opened: c.openedAt },
      text: `${c.no} ${c.position.fullTitle} ${c.position.unitName}`,
      cells: [
        <span key="case" className="flex items-center gap-3">
          <span className="bg-info-bg text-primary grid size-9 shrink-0 place-items-center rounded-full">
            <BriefcaseBusiness className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <Link href={`/recruitment/${c.no}`} className="row-target block font-semibold">{c.position.fullTitle}</Link>
            <span className="text-muted block text-xs">
              {c.no}
              {/* a case may run the competitive exam, once its executive chooses that channel */}
              {c.channel === "exam" ? " · ช่องทางสอบแข่งขัน" : ""}
            </span>
          </span>
        </span>,
        c.position.unitName,
        <span key="stage" className="block min-w-[150px]">
          <span className="block">{c.stageName}</span>
          <span className="mt-1.5 flex gap-1" aria-label={`ช่วงที่ ${c.stageAt} จาก ${c.stageCount}`}>
            {Array.from({ length: c.stageCount }, (_, i) => (
              <span key={i} className={i < c.stageAt ? "bg-primary h-1 flex-1 rounded-full" : "bg-line h-1 flex-1 rounded-full"} />
            ))}
          </span>
        </span>,
        <span key="task" className="block max-w-[300px]">
          {c.nextTask ?? "—"}
          {c.tokens.length > 1 ? <span className="text-muted"> และอีก {c.tokens.length - 1} งาน</span> : null}
        </span>,
        c.status !== "open" ? <Pill key="who" tone="neutral">ปิดแล้ว</Pill> : me ? <Pill key="who" tone="info">รอคุณ</Pill> : <Pill key="who" tone="warn" data-tip={`รอ ${c.waitingFor.join(" · ")}`}>รอ {c.waitingFor[0]}{c.waitingFor.length > 1 ? ` +${c.waitingFor.length - 1}` : ""}</Pill>,
        <span key="opened" className="tabular-nums whitespace-nowrap">{thDate(c.openedAt)}</span>,
        <ChevronRight key="go" className="text-faint group-hover:text-primary size-4 transition-[color,translate] group-hover:translate-x-0.5" aria-hidden />,
      ],
    }
  })
  return (
    <>
      <PageHeader
        crumbs={[{ label: "สรรหาและบรรจุ", href: "/recruitment" }, { label: "สรรหา โดยคัดเลือกจากบัญชี" }]}
        back={{ href: "/recruitment", label: "ภาพรวมสรรหา" }}
        title={PAGE_NAMES.cases}
        // The channel's name is the SA's own, read from the flow file, never retyped.
        meta={sa ? <span className="flow-text" dangerouslySetInnerHTML={{ __html: `ช่องทาง ${sa.name} · ${circulars(sa.rule)}` }} /> : null}
        actions={
          mayOpen(role, "/recruitment/cases/new") ? (
            <LinkButton href="/recruitment/cases/new?channel=list" variant="primary" tip="เลือกตำแหน่งว่างจากรายการ แล้วเริ่มงานสรรหาจากบัญชีที่ขั้นค้นหาบัญชีผู้สอบแข่งขันได้">
              <Plus className="size-4" aria-hidden />
              เริ่มสรรหา
            </LinkButton>
          ) : null
        }
      />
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
      <PillTable
        label="รายการงานสรรหา"
        split={{ key: "stage", label: "งานสรรหาตามช่วงของกระบวนการ", unit: "งาน", order: stages }}
        filters={[
          { key: "unit", label: "หน่วยงาน" },
          { key: "stage", label: "ช่วง", order: stages },
          { key: "who", label: "รอใคร", order: ["รอคุณ", "รอผู้รับผิดชอบอื่น", "ปิดแล้ว"] },
        ]}
        search="ค้นหาเลขที่ ตำแหน่ง หรือหน่วยงาน"
        columns={[
          { key: "case", label: "งานสรรหา", sort: true, className: "min-w-[250px]" },
          { key: "unit", label: "หน่วยงาน", sort: true, className: "min-w-[150px]" },
          { key: "stage", label: "ช่วง", sort: true },
          { key: "task", label: "งานที่รออยู่" },
          { key: "who", label: "รอใคร" },
          { key: "opened", label: "เปิดเมื่อ", sort: true },
          { key: "go", label: "", className: "w-8" },
        ]}
        rows={rows}
        minWidth={1040}
        empty="ยังไม่มีงานสรรหา"
        aside={
          <Link href="/recruitment/cases?show=pending#pending" scroll={false} className="pill-control text-primary inline-flex items-center gap-1.5 px-3.5 font-semibold" data-tip="แสดงรายการงานที่รอดำเนินการของทุกงานสรรหาที่เปิดอยู่ ว่ารอใคร และเปิดไปทำได้ทันที">
            <ListTodo className="size-4" aria-hidden />
            งานที่รอดำเนินการ {tasks.length}
          </Link>
        }
      />
      <Banner>
        ช่องทางนี้ทำทีละงาน แยกตามผู้รับผิดชอบ แต่ละงานบอกว่าต้องทำอะไร ต้องบันทึกอะไร และเสร็จแล้วงานไปที่ใคร เปิดงานสรรหาเพื่อดูงานที่รออยู่ แถวสีม่วงคืองานที่รอคุณ
      </Banner>
    </>
  )
}
