import type { PerfRoundDto, PerfRoundSummaryDto } from "@mofhr/contracts"
import { ArrowRight, CalendarRange, ChartNoAxesGantt, ChartPie, type LucideIcon, Plus, Users } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { Suspense } from "react"
import { KpiTimeline, RoundPlan, StatusBoard, UnitBars, UnitChips, UnitRings, metWords } from "@/features/perf/board"
import { FormSheet } from "@/features/perf/form-view"
import { type BoardPerson, PeopleBoard } from "@/features/perf/people-board"
import { PerfTabs } from "@/features/perf/perf-tabs"
import { RoundActions } from "@/features/perf/round-actions"
import { RoundNav } from "@/features/perf/round-nav"
import { OWN_PERSON } from "@/shared/lib/access"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate, thRange } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

type View = "people" | "kpis" | "overview"
const VIEWS: { key: View; name: string; icon: LucideIcon }[] = [
  { key: "people", name: "ผู้รับการประเมิน", icon: Users },
  { key: "kpis", name: "ตัวชี้วัด", icon: ChartNoAxesGantt },
  { key: "overview", name: "ภาพรวมหน่วยงาน", icon: ChartPie },
]

/**
 * A round of ประเมินการปฏิบัติราชการ. It opens on its people, after the lead's reference of 22 Dec 2026 (a hiring board with
 * a scorecard beside it): columns by where each form is, and a card that opens the form in a panel (`?form=`). The display
 * the meeting of 21 Dec 2026 asked for keeps two tabs of its own (`?view=`): the indicators on their timeline, and the
 * units (their forms, how each is doing, the round's dates, its closing steps and history). `?unit=` narrows the first two.
 */
export default async function RoundPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ unit?: string; view?: string; form?: string }> }) {
  const [{ no }, { unit, view, form }] = await Promise.all([params, searchParams])
  const q = unit ? `?unit=${encodeURIComponent(unit)}` : ""
  const [r, list, role] = await Promise.all([api<PerfRoundDto>(`/perf/${no}${q}`).catch(notFoundOn404), api<{ rounds: PerfRoundSummaryDto[]; canCreate: boolean }>("/perf"), currentRole()])
  // the civil servant's part of a round is their own form (the sheet "Side Bar", 22 Dec 2026), once it is made
  if (role === "emp" && r.formsList.some((f) => f.person.id === OWN_PERSON)) redirect(`/perf/${r.no}/${OWN_PERSON}`)
  const b = r.board
  const chosen = b.units.find((u) => u.id === b.unit) ?? null
  const unitQuery = chosen ? `?unit=${chosen.id}` : ""
  const words = metWords(b.scored)
  const at = VIEWS.find((v) => v.key === view)?.key ?? "people"
  const viewHref = (key: View) => (key === "people" ? `/perf/${r.no}` : `/perf/${r.no}?view=${key}`)
  const roundMine = r.waiting.filter((w) => w.mine)
  const endMine = roundMine.length > 0 || r.formsList.some((f) => f.waiting.some((w) => w.mine && w.key === "confirm"))
  // once every form is through, where each stands is the level it reached: the columns become the levels
  const through = r.forms > 0 && r.formsDone === r.forms
  const columns = through ? r.criteria.levels.map((l) => ({ key: l.name, name: l.name })) : b.columns.map((c) => ({ key: c.key, name: c.name }))
  const people: BoardPerson[] = r.formsList.map((f) => {
    const w = f.waiting.find((x) => x.mine) ?? f.waiting[0]
    return {
      id: f.person.id, href: `/perf/${r.no}?${chosen ? `unit=${chosen.id}&` : ""}form=${f.person.id}`, name: f.person.name, sub: f.person.title, unit: f.person.unit, photo: f.person.photo,
      column: through ? (f.level ?? "") : f.column, step: w ? (w.mine ? w.title : `รอ${w.laneName}: ${w.title}`) : f.stage, mine: !!w?.mine, total: f.total, level: f.level, pct: f.pct,
    }
  })
  // the panel's arrows step through the people the role has something to do for first, as the board lists them
  const order = people.filter((p) => !chosen || p.unit === chosen.name).map((p) => p.id)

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
          <CardHeader title="ยังไม่ได้สร้างใบประเมิน" subtitle="เมื่อสร้างใบประเมินแล้ว ภาพรวมของรอบจะแสดงที่นี่" />
          {roundMine.length ? (
            // the steps waiting in the set-up: two side by side while neither is done, since either may come first
            <ul className="grid gap-3 sm:grid-cols-2">
              {roundMine.map((w) => (
                <li key={w.key}>
                  <Link href={`/perf/${r.no}/${w.key}`} className="border-line hover:border-primary hover:bg-selected group flex h-full items-start gap-3 rounded-control border px-4 py-3.5 transition-colors">
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold">{w.title}</span>
                      <span className="text-muted mt-0.5 block text-[13px]">{w.purpose}</span>
                    </span>
                    <ArrowRight className="text-primary mt-1 size-4 shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted text-[13.5px]">{r.waiting[0] ? `ขั้นถัดไป: ${r.waiting.map((w) => w.title).join("และ")} (${r.waiting[0].laneName})` : ""}</p>
          )}
        </Card>
      ) : (
        <>
          {/* what the round itself waits for from this role comes before the display of it */}
          {endMine ? <RoundActions r={r} role={role} /> : null}

          <nav aria-label="มุมมองของรอบ" className="border-line flex flex-wrap gap-x-1 border-b">
            {VIEWS.map((v) => (
              <Link
                key={v.key}
                href={viewHref(v.key)}
                scroll={false}
                aria-current={v.key === at ? "page" : undefined}
                className={cn("-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-[14.5px] font-medium transition-colors", v.key === at ? "border-highlight text-highlight font-semibold" : "text-ink-2 hover:text-ink border-transparent")}
              >
                <v.icon className="size-4" aria-hidden />
                {v.name}
                {v.key === "overview" ? null : <span className={cn("rounded-full px-2 text-xs font-semibold tabular-nums", v.key === at ? "bg-primary text-primary-fg" : "bg-surface-muted text-ink-2")}>{v.key === "people" ? r.forms : r.kpis.length}</span>}
              </Link>
            ))}
          </nav>

          {at === "people" ? (
            <PeopleBoard key={chosen?.id ?? "all"} label={`ผู้รับการประเมิน ${r.title}`} columns={columns} people={people} unit={chosen?.name ?? ""} />
          ) : at === "kpis" ? (
            <>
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
            </>
          ) : (
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
              <div className="flex min-w-0 flex-col gap-4">
                {through ? null : (
                  <Card>
                    <CardHeader title="สถานะใบประเมินของแต่ละหน่วยงาน" subtitle="คลิกหน่วยงานเพื่อดูใบประเมินรายบุคคล" />
                    <StatusBoard no={r.no} board={b} unitQuery={unitQuery} />
                  </Card>
                )}
                <div className="grid gap-4 md:grid-cols-2">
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
                </div>
                {endMine ? null : <RoundActions r={r} role={role} />}
                <Card>
                  <details>
                    <summary className="text-ink-2 cursor-pointer text-[14px] font-semibold">ประวัติของรอบการประเมิน ({r.log.length})</summary>
                    <ol className="mt-3 flex flex-col gap-2">
                      {[...r.log].reverse().map((l, i) => (
                        <li key={`${l.box}-${i}`} className="text-[13px]" data-tip={r.boxes[l.box] ?? l.box}>
                          <span className="font-medium">{l.title}</span>
                          <span className="text-muted">
                            {" "}
                            · {l.by} · {thDate(l.at)}
                          </span>
                          {l.note ? <span className="text-ink-2 block text-xs">{l.note}</span> : null}
                        </li>
                      ))}
                    </ol>
                  </details>
                </Card>
              </div>
              <Card>
                <h2 className="text-[15px]">กำหนดการ</h2>
                <p className="text-muted mb-3 text-xs">
                  ใบประเมิน {r.forms} ใบ · {b.units.length} หน่วยงาน
                </p>
                <RoundPlan from={r.from} to={r.to} c={r.criteria} today={b.today} />
              </Card>
            </div>
          )}

          {form && at === "people" ? (
            <Suspense fallback={null}>
              <FormSheet no={r.no} person={form} people={order} close={`/perf/${r.no}${unitQuery}`} />
            </Suspense>
          ) : null}
        </>
      )}
    </>
  )
}
