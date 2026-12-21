import type { PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { ArrowRight, CalendarRange, ClipboardList, Plus } from "lucide-react"
import Link from "next/link"
import { KpiTimeline, RoundPlan, StatusBoard, UnitBars, UnitChips, UnitRings, metWords } from "@/features/perf/board"
import { PerfTabs } from "@/features/perf/perf-tabs"
import { RoundActions } from "@/features/perf/round-actions"
import { RoundNav } from "@/features/perf/round-nav"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate, thRange } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

/**
 * A round of ประเมินการปฏิบัติราชการ at a glance, laid out after the lead's picture of 21 Dec 2026: the indicators on a
 * timeline, the forms in columns by where they are, and beside them the round's dates, how each unit is doing and how
 * many each has evaluated. A unit chosen narrows all of it to that unit and its people; every part opens its detail.
 */
export default async function RoundPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ unit?: string }> }) {
  const [{ no }, { unit }] = await Promise.all([params, searchParams])
  const q = unit ? `?unit=${encodeURIComponent(unit)}` : ""
  const [r, list, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}${q}`).catch(notFoundOn404), api<{ rounds: PerfRoundSummaryDto[]; canCreate: boolean }>("/perf"), currentRole()])
  const b = r.board
  const chosen = b.units.find((u) => u.id === b.unit) ?? null
  const unitQuery = chosen ? `?unit=${chosen.id}` : ""
  const words = metWords(b.scored)
  const waiting = r.formsList.filter((f) => f.waiting.some((w) => w.mine))
  const roundMine = r.waiting.filter((w) => w.mine)

  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: r.title }]}
        title="ประเมินการปฏิบัติราชการ"
        meta={
          <span className="flex flex-wrap items-center gap-x-1.5">
            <Link href={`/perf/${r.no}`} className="hover:text-ink">
              {r.title}
            </Link>
            <span aria-hidden>/</span>
            <span>{chosen?.name ?? "ทุกหน่วยงาน"}</span>
            <Pill tone={r.stage === "done" ? "ok" : r.stage === "setup" ? "neutral" : "warn"} className="ml-1.5">
              {r.stageName}
            </Pill>
          </span>
        }
        actions={
          <span className="flex flex-wrap items-center gap-2">
            <nav aria-label="รอบการประเมิน" className="bg-surface-muted flex gap-0.5 rounded-full p-0.5">
              {list.rounds.map((x) => (
                <Link key={x.no} href={`/perf/${x.no}`} aria-current={x.no === r.no ? "page" : undefined} className={cn("rounded-full px-3 py-1 text-[13px] font-medium whitespace-nowrap transition-colors", x.no === r.no ? "bg-surface text-highlight shadow-soft font-semibold" : "text-ink-2 hover:text-ink")}>
                  {x.title}
                </Link>
              ))}
            </nav>
            {list.canCreate ? (
              <LinkButton href="/perf/new" variant="primary" size="sm">
                <Plus className="size-4" aria-hidden />
                ตั้งรอบใหม่
              </LinkButton>
            ) : null}
          </span>
        }
      />
      <PerfTabs at="rounds" />
      <RoundNav r={r} at="overview" />

      {!r.setup.forms ? (
        <Card>
          <CardHeader title="ยังไม่ได้สร้างใบประเมิน" subtitle="ตั้งรอบ ตัวชี้วัด และสมรรถนะให้ครบ แล้วระบบจะสร้างใบประเมินให้ทุกคน ภาพรวมของรอบจะแสดงที่นี่" />
          {roundMine[0] ? (
            <LinkButton href={`/perf/${r.no}/${roundMine[0].key === "forms" ? "forms" : roundMine[0].key}`} variant="primary">
              {roundMine[0].title}
              <ArrowRight className="size-4" aria-hidden />
            </LinkButton>
          ) : (
            <p className="text-muted text-[13.5px]">{r.waiting[0] ? `ขั้นถัดไป: ${r.waiting[0].title} (${r.waiting[0].laneName})` : ""}</p>
          )}
        </Card>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <div className="flex min-w-0 flex-col gap-4">
            <UnitChips no={r.no} units={b.units} unit={b.unit} />

            <Card>
              <CardHeader
                title="ตัวชี้วัดของรอบ"
                subtitle={chosen ? `ตัวชี้วัดที่ถ่ายทอดให้${chosen.name} คลิกแถบเพื่อดูรายบุคคล` : "ตัวชี้วัดมาสเตอร์ที่ถ่ายทอดให้ทุกหน่วยงาน คลิกแถบเพื่อดูรายหน่วยงานและรายบุคคล"}
                aside={
                  <span className="text-muted flex items-center gap-1.5 text-xs">
                    <CalendarRange className="size-4" aria-hidden />
                    {thRange(r.from, r.to)}
                  </span>
                }
              />
              <KpiTimeline no={r.no} from={r.from} to={r.to} board={b} unitQuery={unitQuery} />
            </Card>

            <Card>
              <span id="forms" className="block scroll-mt-24" />
              <CardHeader title="สถานะใบประเมิน" subtitle={chosen ? "คลิกเพื่อเปิดใบประเมินของแต่ละคน" : "คลิกหน่วยงานเพื่อดูใบประเมินรายบุคคล"} />
              <StatusBoard no={r.no} board={b} unitQuery={unitQuery} />
            </Card>

            <RoundActions r={r} role={role} />

            <Card>
              <details>
                <summary className="text-ink-2 cursor-pointer text-[14px] font-semibold">ประวัติของรอบการประเมิน ({r.log.length})</summary>
                <ol className="mt-3 flex flex-col gap-2">
                  {[...r.log].reverse().map((l, i) => (
                    <li key={`${l.box}-${i}`} className="text-[13px]" data-tip={r.boxes[l.box] ?? l.box}>
                      <span className="font-medium">{l.title}</span>
                      <span className="text-muted"> · {l.by} · {thDate(l.at)}</span>
                      {l.note ? <span className="text-ink-2 block text-xs">{l.note}</span> : null}
                    </li>
                  ))}
                </ol>
              </details>
            </Card>
          </div>

          <aside className="flex min-w-0 flex-col gap-4" aria-label="สรุปของรอบ">
            <Card className="flex flex-col items-center gap-1 text-center">
              <span className="bg-highlight-bg text-highlight grid size-14 place-items-center rounded-full">
                <ClipboardList className="size-7" aria-hidden />
              </span>
              <h2 className="mt-1 text-[18px]">{r.title}</h2>
              <p className="text-muted text-[13px]">
                ใบประเมิน {r.forms} ใบ · {b.units.length} หน่วยงาน
              </p>
              <div className="mt-3 w-full text-left">
                <h3 className="text-ink-2 mb-2 text-[13px] font-semibold">กำหนดการ</h3>
                <RoundPlan from={r.from} to={r.to} c={r.criteria} today={b.today} />
              </div>
            </Card>

            {waiting.length || roundMine.length ? (
              <Card>
                <h2 className="mb-2 text-[15px]">งานที่รอคุณ</h2>
                <ul className="flex flex-col gap-1">
                  {roundMine.map((w) => (
                    <li key={w.key}>
                      <Link href={`/perf/${r.no}#round-end`} className="hover:bg-surface-muted bg-info-bg/50 flex items-center justify-between gap-2 rounded-control px-2.5 py-2 text-[13px] font-medium">
                        {w.title}
                        <ArrowRight className="text-faint size-4 shrink-0" aria-hidden />
                      </Link>
                    </li>
                  ))}
                  {waiting.slice(0, 6).map((f) => (
                    <li key={f.no}>
                      <Link href={`/perf/${r.no}/${f.person.id}`} className="hover:bg-surface-muted bg-info-bg/50 flex items-center justify-between gap-2 rounded-control px-2.5 py-2">
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium">{f.waiting.find((w) => w.mine)?.title}</span>
                          <span className="text-muted block truncate text-xs">{f.person.name}</span>
                        </span>
                        <ArrowRight className="text-faint size-4 shrink-0" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            <Card>
              <h2 className="text-[15px]">{b.scored ? "ผ่านเกณฑ์ของแต่ละหน่วยงาน" : "ทำได้ตามแผนของแต่ละหน่วยงาน"}</h2>
              <p className="text-muted mb-3 text-xs">ร้อยละของตัวชี้วัดรายบุคคลที่{words.met}</p>
              <UnitRings no={r.no} units={b.units} unit={b.unit} scored={b.scored} />
            </Card>

            <Card>
              <h2 className="text-[15px]">{b.scored ? "ประเมินแล้ว" : "ผู้ประเมินติดตามผลแล้ว"}</h2>
              <p className="text-muted mb-3 text-xs">จำนวนคนของแต่ละหน่วยงาน จากทั้งหมด</p>
              <UnitBars no={r.no} units={b.units} scored={b.scored} />
            </Card>
          </aside>
        </div>
      )}
    </>
  )
}
