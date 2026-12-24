import type { PerfCompRowDto, PerfFormDto, PerfRowDto } from "@mofhr/contracts"
import { ChevronLeft, ChevronRight, CircleCheck, Maximize2, X } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { SheetFrame } from "@/features/work/board/sheet-frame"
import { api } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PersonName } from "@/shared/ui/person-name"
import { Pill } from "@/shared/ui/pill"
import { EvaluateForm } from "./evaluate-form"
import { FormStep } from "./form-step"
import { BoxDetails } from "./round-nav"
import { ScoreBox } from "./score-box"
import { Stars } from "./stars"

const STAGES = [
  { name: "จัดทำข้อตกลง", note: "มอบหมายงาน ข้อตกลง และตรวจแบบสมรรถนะ" },
  { name: "ระหว่างรอบ", note: "รายงานความก้าวหน้า และติดตามผล" },
  { name: "ประเมินสิ้นรอบ", note: "รายงานผลงาน ประเมินตนเอง และให้คะแนน" },
  { name: "แจ้งผลและรับทราบ", note: "แจ้งผลเป็นรายบุคคล และลงชื่อรับทราบ" },
  { name: "เห็นชอบ", note: "ผู้บังคับบัญชาเหนือขึ้นไปเห็นชอบ" },
]

/**
 * One person's evaluation form (ใบประเมิน) as a scorecard, after the lead's reference of 22 Dec 2026: the score on top,
 * the step that waits now with its inputs, then a card a criterion (the result of work, the competencies), the
 * acknowledgement and the history. The same on its own page and in the panel beside the board (`sheet`).
 */
export function FormBody({ f, sheet = false, cancel }: { f: PerfFormDto; sheet?: boolean; cancel?: string }) {
  const c = f.round.criteria
  const scoring = f.waiting.find((w) => w.mine && w.key === "evaluate")
  const rest = f.waiting.filter((w) => w !== scoring)
  const by = (box: string) => {
    const l = [...f.log].reverse().find((x) => x.box === box)
    return l ? `${l.by} · ${thDate(l.at)}` : null
  }
  const grid = cn("grid grid-cols-1 gap-3", !sheet && "lg:grid-cols-2")
  return (
    <>
      {sheet ? null : <StageStepper stages={STAGES.map((s, i) => ({ ...s, state: f.stage > i ? "done" : f.stage === i ? "now" : "todo" }))} />}

      {scoring ? (
        <section className={cn("flex flex-col gap-4", !sheet && "bg-surface border-lavender-300 ring-selected rounded-card border p-6 ring-4")}>
          <header className="flex flex-col gap-1">
            <h2 className="flex flex-wrap items-center gap-3 text-[18px]">
              {scoring.title}
              <Pill tone="info">รอคุณ</Pill>
            </h2>
            <p className="text-ink-2 text-[13.5px] leading-[1.6]">{scoring.purpose}</p>
          </header>
          <EvaluateForm f={f} w={scoring} cancel={cancel} />
          <BoxDetails boxes={f.boxes} ids={scoring.boxes} />
        </section>
      ) : f.stage < 2 && f.total === null ? null : (
        <ScoreBox total={f.total} level={f.level} kpiPct={f.kpiPct} cmpPct={f.cmpPct} kpiShare={c.kpiShare} />
      )}

      {rest.length ? (
        <div className={cn("grid grid-cols-1 gap-4", rest.length > 1 && !sheet && "lg:grid-cols-2")}>
          {rest.map((w) => (
            <FormStep key={w.key} f={f} w={w} />
          ))}
        </div>
      ) : f.status === "done" ? (
        <p className="bg-ok-bg text-ok rounded-card flex items-center gap-2 px-4 py-3 text-[14px] font-medium">
          <CircleCheck className="size-5 shrink-0" aria-hidden />
          ใบประเมินนี้ผ่านความเห็นชอบแล้ว รอคณะกรรมการกลั่นกรองและประกาศผลของทั้งรอบ
        </p>
      ) : f.waitEnd ? (
        <p className="bg-info-bg text-primary rounded-card px-4 py-3 text-[14px]">ติดตามผลแล้ว รอเปิดแบบประเมินสิ้นรอบ ({thDate(c.evalFrom)})</p>
      ) : null}

      {scoring?.boxes.includes("KPI-11") ? null : (
        <section className="flex flex-col gap-3">
          <PartHead title="ส่วนที่ 1 ผลสัมฤทธิ์ของงาน" note={f.assigned ? `งานที่มอบหมาย: ${f.assigned}` : "ยังไม่ได้มอบหมายงาน"} />
          {f.rows.length ? (
            <div className={grid}>
              {f.rows.map((x, i) => (
                <KpiCard key={i} x={x} about={f.choices.find((k) => k.id === x.kpiId)?.criteria} by={by("KPI-11")} />
              ))}
            </div>
          ) : (
            <p className="text-muted text-[13.5px]">ผู้ประเมินยังไม่ได้เลือกตัวชี้วัด</p>
          )}
        </section>
      )}

      {scoring?.boxes.includes("CMP-07") ? null : (
        <section className="flex flex-col gap-3">
          <PartHead title="ส่วนที่ 2 สมรรถนะ" note={`ระดับที่คาดหวังตามระดับตำแหน่ง${f.person.level}`} />
          <div className={grid}>
            {f.comps.map((x) => (
              <CompCard key={x.id} x={x} scale={f.round.scale} by={by("CMP-07")} />
            ))}
          </div>
          {f.idp ? (
            <p className="bg-surface border-line rounded-card border px-4 py-3 text-[14px]">
              <b>แผนพัฒนารายบุคคล (IDP):</b> {f.idp}
            </p>
          ) : null}
        </section>
      )}

      <Card>
        <CardHeader title="การรับทราบผล" />
        {f.ack ? (
          <ul className="flex flex-col gap-1.5 text-[13.5px]">
            <li>{f.ack.signed ? "ลงชื่อรับทราบแล้ว" : "ไม่ลงชื่อรับทราบ"}</li>
            {f.ack.comment ? <li className="text-ink-2">ความเห็น: {f.ack.comment}</li> : null}
            {f.ack.review ? <li className="text-warn">ขอให้ทบทวน: {f.ack.review}</li> : null}
            {f.ack.witness ? <li className="text-ink-2">พยาน: {f.ack.witness}</li> : null}
            {f.confirmNote ? <li className="text-ink-2">ความเห็นของผู้บังคับบัญชาเหนือขึ้นไป: {f.confirmNote}</li> : null}
          </ul>
        ) : (
          <p className="text-muted text-[13.5px]">ยังไม่ได้แจ้งผล</p>
        )}
      </Card>

      <Card>
        <details>
          <summary className="text-ink-2 cursor-pointer text-[14px] font-semibold">ประวัติของใบประเมิน ({f.log.length})</summary>
          <ol className="mt-3 flex flex-col gap-2">
            {[...f.log].reverse().map((l, i) => (
              <li key={`${l.box}-${i}`} className="text-[13px]" data-tip={f.boxes[l.box] ?? l.box}>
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
    </>
  )
}

const PartHead = ({ title, note }: { title: string; note: string }) => (
  <header>
    <h2 className="text-[17px]">{title}</h2>
    <p className="text-muted mt-0.5 text-[13px]">{note}</p>
  </header>
)

/** A criterion as the reference draws one: its name and what it asks above the line, what was given under it. */
function Criterion({ title, about, aside, value, words, by, children }: { title: string; about?: string; aside: string; value: number | null; words: string; by: string | null; children: ReactNode }) {
  return (
    <article className="bg-surface border-line rounded-card flex flex-col border">
      <header className="border-line flex items-start justify-between gap-4 border-b px-4 py-3">
        <div className="min-w-0">
          <h3 className="text-[15px] leading-[1.45] font-semibold">{title}</h3>
          {about ? <p className="text-muted mt-0.5 text-[13px] leading-[1.55]">{about}</p> : null}
        </div>
        <span className="bg-surface-muted text-ink-2 shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold">{aside}</span>
      </header>
      <div className="flex flex-col gap-2 px-4 py-3 text-[13.5px]">
        {value === null ? null : (
          <p className="flex items-center gap-2.5">
            <Stars value={value} size="size-[18px]" />
            <b>{words}</b>
          </p>
        )}
        {children}
        {value !== null && by ? <p className="text-muted text-xs">ผู้ประเมิน {by}</p> : null}
      </div>
    </article>
  )
}

function KpiCard({ x, about, by }: { x: PerfRowDto; about?: string; by: string | null }) {
  return (
    <Criterion title={x.name} about={about ? `เกณฑ์: ${about}` : undefined} aside={`น้ำหนัก ${x.weight}`} value={x.score} words={`${x.score} คะแนน`} by={by}>
      <p className="text-ink-2 leading-[1.6]">
        เป้าหมาย {x.target} · {x.result ? `ผลงาน ${x.result}` : x.progress ? `ความก้าวหน้า ${x.progress}` : "ยังไม่มีรายงานผลงาน"}
        {x.evidence ? <span className="text-muted block text-xs">หลักฐาน: {x.evidence}</span> : null}
      </p>
      {x.pct === null ? null : (
        <p className="flex items-center gap-2.5 text-xs">
          <span className="text-muted">ทำได้</span>
          <span className="bg-surface-muted h-1.5 flex-1 overflow-hidden rounded-full">
            <span className="bg-primary block h-full rounded-full" style={{ width: `${Math.min(100, x.pct)}%` }} />
          </span>
          <b className="tabular-nums">{x.pct}% ของเป้าหมาย</b>
        </p>
      )}
    </Criterion>
  )
}

function CompCard({ x, scale, by }: { x: PerfCompRowDto; scale: string[]; by: string | null }) {
  return (
    <Criterion title={x.name} about={x.behavior || x.kind} aside={`คาดหวังระดับ ${x.expected}`} value={x.level} words={`ระดับ ${x.level}${x.level && scale[x.level - 1] ? ` · ${scale[x.level - 1]}` : ""}`} by={by}>
      <p className="text-ink-2 flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span>
          {x.kind} · ประเมินตนเอง{x.self === null ? "แล้วจะแสดงที่นี่" : `ระดับ ${x.self}`}
        </span>
        {x.gap ? <Pill tone="warn">ต่ำกว่าที่คาดหวัง {x.gap} ระดับ</Pill> : x.level !== null ? <Pill tone="ok">ได้ตามที่คาดหวัง</Pill> : null}
      </p>
      {x.note || x.selfNote ? <p className="leading-[1.6]">{x.note || x.selfNote}</p> : null}
    </Criterion>
  )
}

/** The form beside the board of its round (`?form=<person>`): who it is about, the way to the next person, the form. */
export async function FormSheet({ no, person, people, close }: { no: string; person: string; people: string[]; close: string }) {
  const f = await api<PerfFormDto>(`/perf/forms/${no}-${encodeURIComponent(person)}`).catch(() => null)
  if (!f) {
    return (
      <SheetFrame close={close} label="ไม่พบใบประเมิน" narrow>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-10 text-center">
          <p className="text-[16px] font-semibold">ไม่พบใบประเมินของบุคคลนี้ในรอบนี้</p>
          <LinkButton href={close}>ปิดแผงนี้</LinkButton>
        </div>
      </SheetFrame>
    )
  }
  const at = people.indexOf(person)
  const to = (i: number) => (people[i] ? `${close}${close.includes("?") ? "&" : "?"}form=${people[i]}` : null)
  const arrow = "border-line text-ink hover:bg-surface-muted inline-flex size-9 items-center justify-center rounded-full border transition-colors"
  return (
    <SheetFrame close={close} label={`ใบประเมินของ ${f.person.name}`} narrow>
      <div className="border-line bg-surface/95 sticky top-0 z-20 flex items-center gap-2 border-b px-6 py-3 backdrop-blur-md">
        <h2 className="mr-auto text-[17px]">ใบประเมิน</h2>
        {[
          { href: to(at - 1), label: "คนก่อนหน้า", Icon: ChevronLeft },
          { href: at < 0 ? null : to(at + 1), label: "คนถัดไป", Icon: ChevronRight },
        ].map(({ href, label, Icon }) =>
          href ? (
            <Link key={label} href={href} scroll={false} aria-label={label} data-tip={label} className={arrow}>
              <Icon className="size-4" aria-hidden />
            </Link>
          ) : null,
        )}
        <Link href={`/perf/${no}/${person}`} aria-label="เปิดเต็มหน้า" data-tip="เปิดเต็มหน้า" className={arrow}>
          <Maximize2 className="size-4" aria-hidden />
        </Link>
        <Link href={close} scroll={false} aria-label="ปิดแผง" data-tip="ปิด (Esc)" className="text-ink hover:bg-surface-muted inline-flex size-9 items-center justify-center rounded-full transition-colors">
          <X className="size-5" aria-hidden />
        </Link>
      </div>
      <div key={f.no} className="flex flex-col gap-5 px-6 pt-5 pb-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Avatar name={f.person.name} src={f.person.photo} className="size-14" />
          <div className="min-w-0 flex-1">
            <p className="text-[18px] leading-tight font-semibold"><PersonName name={f.person.name} /></p>
            <p className="text-ink-2 mt-1 text-[13.5px]">{[f.person.title, f.person.unit].filter(Boolean).join(" · ")}</p>
          </div>
          <Pill tone={f.stage > 4 ? "ok" : "info"}>{f.stage > 4 ? "ผ่านความเห็นชอบแล้ว" : STAGES[f.stage]?.name}</Pill>
        </div>
        <FormBody f={f} sheet cancel={close} />
      </div>
    </SheetFrame>
  )
}
