import type { PerfKpiDetailDto } from "@mofhr/contracts"
import { ChevronRight } from "lucide-react"
import Link from "next/link"
import { metWords, seriesOf } from "@/features/perf/board"
import { api, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thRange } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"

/** One indicator of a round: unit by unit, then person by person, each opening that person's form. */
export default async function KpiPage({ params, searchParams }: { params: Promise<{ no: string; id: string }>; searchParams: Promise<{ unit?: string }> }) {
  const [{ no, id }, { unit }] = await Promise.all([params, searchParams])
  const d = await api<PerfKpiDetailDto>(`/perf/${no}/kpi/${id}`).catch(notFoundOn404)
  const k = d.kpi
  const color = seriesOf(k.letter.charCodeAt(0) - 65)
  const words = metWords(d.scored)
  const people = unit ? d.people.filter((p) => d.units.find((u) => u.id === unit)?.name === p.unit) : d.people
  const bar = (pct: number | null) => (
    <span className="flex items-center gap-2">
      <span className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${color} 22%, transparent)` }}>
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, pct ?? 0)}%`, background: color }} />
      </span>
      <span className="w-10 text-right text-[12px] font-semibold">{pct === null ? "–" : `${pct}%`}</span>
    </span>
  )
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ประเมินผลและผลงาน" }, { label: "ประเมินการปฏิบัติราชการ", href: "/perf" }, { label: d.round.title, href: `/perf/${no}${unit ? `?unit=${unit}` : ""}` }, { label: `ตัวชี้วัด ${k.letter}` }]}
        back={{ href: `/perf/${no}${unit ? `?unit=${unit}` : ""}`, label: d.round.title }}
        eyebrow={`ตัวชี้วัด ${k.letter} · ${k.group}`}
        title={k.name}
        meta={<span>เป้าหมาย {k.target} · น้ำหนักแนะนำ {k.weight} · ช่วงดำเนินการ {thRange(k.from, k.to)}</span>}
      />

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "ผู้ใช้ตัวชี้วัดนี้", value: `${k.people} คน` },
          { label: "ทำได้เฉลี่ย", value: k.pct === null ? "ยังไม่รายงาน" : `${k.pct}% ของเป้าหมาย` },
          { label: words.met, value: `${k.reached} คน` },
          { label: `${words.missed} / ${words.pending}`, value: `${k.missed} / ${k.pending} คน` },
        ].map((s, i) => (
          <Card key={s.label} className="flex flex-col gap-1">
            <span className="text-muted text-xs">{s.label}</span>
            <span className="text-[20px] font-bold" style={i === 0 ? { color } : undefined}>
              {s.value}
            </span>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader title="รายหน่วยงาน" subtitle={d.scored ? "ร้อยละของค่าเป้าหมายที่ทำได้ และผลการประเมิน" : `ร้อยละของค่าเป้าหมายที่ทำได้ ณ วันที่รายงาน เทียบกับแผน (ตอนนี้ควรถึงร้อยละ ${k.planned})`} />
        <ul className="flex flex-col">
          {d.units.map((u) => (
            <li key={u.id}>
              <Link href={`/perf/${no}/kpi/${id}?unit=${u.id}`} className={cn("hover:bg-surface-muted grid items-center gap-x-4 gap-y-1 rounded-control px-2 py-2.5 md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_minmax(0,16rem)]", unit === u.id && "bg-highlight-bg")}>
                <span className="text-[13.5px] font-semibold">{u.name}</span>
                {bar(u.pct)}
                <span className="text-muted text-xs">
                  {u.people} คน · {words.met} {u.reached} · {words.missed} {u.missed} · {words.pending} {u.pending}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="text-muted mt-3 text-xs">เกณฑ์ให้คะแนน: {k.criteria}</p>
      </Card>

      <Card>
        <CardHeader title={unit ? `รายบุคคล · ${d.units.find((u) => u.id === unit)?.name ?? ""}` : "รายบุคคล"} subtitle="คลิกเพื่อเปิดใบประเมินของคนนั้น" aside={unit ? <Link href={`/perf/${no}/kpi/${id}`} className="text-primary text-[13px] font-semibold hover:underline">ดูทุกหน่วยงาน</Link> : null} />
        <ul className="divide-line -mx-2 flex flex-col divide-y">
          {people.map((p) => (
            <li key={p.no}>
              <Link href={`/perf/${no}/${p.personId}`} className="hover:bg-surface-muted group grid items-center gap-x-4 gap-y-1.5 rounded-control px-2 py-2.5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar name={p.name} src={p.photo} className="size-9" />
                  <span className="min-w-0">
                    <span className="block text-[14px] leading-[1.4] font-semibold"><PersonName name={p.name} /></span>
                    <span className="text-muted block truncate text-xs">
                      {p.title} · {p.unit}
                    </span>
                  </span>
                </span>
                {bar(p.pct)}
                <span className="flex items-center gap-2 justify-self-end">
                  {p.score ? <span className="text-ink-2 text-xs">คะแนน {p.score}</span> : null}
                  {p.reached === null ? <Pill tone="neutral">{words.pending}</Pill> : p.reached ? <Pill tone="ok">{words.met}</Pill> : <Pill tone="warn">{words.missed}</Pill>}
                  <ChevronRight className="text-faint size-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </>
  )
}
