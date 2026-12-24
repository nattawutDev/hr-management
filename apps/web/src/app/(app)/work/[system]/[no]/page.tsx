import type { SkillGapDto, WorkDetailDto, WorkLogDto } from "@mofhr/contracts"
import { ArrowRight, CircleAlert, CircleCheckBig, Cpu, History } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { workAct } from "@/features/work/actions"
import { SentDock } from "@/features/work/sent-dock"
import { SkillGap } from "@/features/work/skill-gap"
import { WorkPapers } from "@/features/work/work-papers"
import { WorkTask } from "@/features/work/work-task"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { OWN_PERSON, mayOpen } from "@/shared/lib/access"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { buttonClass } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { Pill } from "@/shared/ui/pill"

const SYSTEM_NAME: Record<string, { name: string; module: string }> = {
  develop: { name: "พัฒนาบุคลากร", module: "ภาพรวมผู้บริหาร" },
  perf: { name: "ประเมินการปฏิบัติราชการ", module: "ประเมินผลและผลงาน" },
  probation: { name: "ทดลองปฏิบัติหน้าที่ราชการ", module: "ประเมินผลและผลงาน" },
  hipps: { name: "ระบบ HiPPS", module: "ประเมินผลและผลงาน" },
  pay: { name: "บริหารวงเงินและค่าตอบแทน", module: "ค่าตอบแทนและสิทธิประโยชน์" },
  discipline: { name: "การดำเนินการทางวินัย", module: "วินัย" },
  grievance: { name: "ร้องทุกข์", module: "วินัย" },
  appeal: { name: "อุทธรณ์", module: "วินัย" },
  time: { name: "ระบบบันทึกเวลา", module: "ข้อมูลบุคลากร" },
  leave: { name: "การลา", module: "ข้อมูลบุคลากร" },
  career: { name: "เส้นทางความก้าวหน้าทางอาชีพ", module: "ข้อมูลบุคลากร" },
  qual: { name: "รับรองคุณวุฒิ", module: "ข้อมูลบุคลากร" },
  decor: { name: "เครื่องราชอิสริยาภรณ์", module: "ข้อมูลบุคลากร" },
  exit: { name: "การออกจากราชการ", module: "เลื่อนระดับและโยกย้าย" },
  relocate: { name: "การโอนย้าย", module: "เลื่อนระดับและโยกย้าย" },
  overtime: { name: "ค่าล่วงเวลา", module: "ค่าตอบแทนและสิทธิประโยชน์" },
  workforce: { name: "บริหารกำลังคน", module: "ภาพรวมผู้บริหาร" },
}

/**
 * One piece of work: what waits now as tasks, the stages, the steps ahead by the usual way, and its history. `?sent=`
 * comes from a step just sent: the page then says at its foot whom the work went to.
 */
export default async function WorkPage({ params, searchParams }: { params: Promise<{ system: string; no: string }>; searchParams: Promise<{ sent?: string }> }) {
  const [{ system, no }, { sent }] = await Promise.all([params, searchParams])
  const [w, role] = await Promise.all([api<WorkDetailDto>(`/work/${system}/${no}`).catch(notFoundOn404), currentRole()])
  // the civil servant opens work about themself only: a colleague's discipline case or claim is not theirs to read
  if (role === "emp" && w.person && w.person.id !== OWN_PERSON) notFound()
  const sys = SYSTEM_NAME[system] ?? { name: system, module: "" }
  const people = w.log.filter((l) => !l.auto)
  // an IDP made or weighed (M4A A10–A12) shows the person's skill gap and its courses, which the plan is chosen from
  const planning = system === "develop" && w.person && w.waiting.some((x) => ["A10", "A11", "A12"].includes(x.box))
  const gap = planning ? await api<SkillGapDto>(`/perf/gap/${w.person!.id}`).catch(() => null) : null
  return (
    <>
      <PageHeader
        crumbs={[{ label: sys.module }, ...(system === "probation" ? [{ label: "ประเมินการปฏิบัติราชการ", href: "/perf" }] : []), { label: sys.name, href: `/work/${system}` }, { label: w.no }]}
        back={{ href: `/work/${system}`, label: sys.name }}
        eyebrow={`${w.kindName} · ${w.no}`}
        title={w.title}
        meta={
          <>
            {w.about ? <span className="text-ink font-semibold">{w.about}</span> : null}
            {w.person ? (
              <span className="inline-flex items-center gap-2">
                <Avatar name={w.person.name} src={w.person.photo} className="size-6" />
                {w.person.title}
              </span>
            ) : null}
            <span>เริ่มเมื่อ {thDate(w.startedAt)}</span>
            {w.status === "done" ? <Pill tone="ok">เสร็จแล้ว</Pill> : w.mine ? <Pill tone="info">รอคุณ</Pill> : <Pill tone="warn">รอ{w.waiting.map((x) => x.to ?? x.laneName).join(" · ")}</Pill>}
          </>
        }
      />
      {w.stages.length ? <StageStepper stages={w.stages.map((s) => ({ name: s.title, note: s.note ?? "", state: s.state === "next" ? "todo" : s.state }))} /> : null}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {w.status === "done" ? (
            w.outcome ? (
              <div className={cn("flex items-start gap-3 rounded-card px-5 py-4", w.outcome.tone === "ok" ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn")}>
                {w.outcome.tone === "ok" ? <CircleCheckBig className="mt-1 size-5 shrink-0" aria-hidden /> : <CircleAlert className="mt-1 size-5 shrink-0" aria-hidden />}
                <div className="min-w-0">
                  <h2 className="text-[17px] leading-[1.5] font-semibold">{w.outcome.title}</h2>
                  <p className="text-[14px]">{w.outcome.note}</p>
                  {/* where the end shows: the chart, the person's record */}
                  {w.outcome.links?.some((l) => mayOpen(role, l.href)) ? (
                    <p className="mt-2 flex flex-wrap gap-2">
                      {w.outcome.links
                        .filter((l) => mayOpen(role, l.href))
                        .map((l) => (
                          <Link key={l.href} href={l.href} className={buttonClass("outline", "sm")}>
                            {l.label}
                          </Link>
                        ))}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="bg-ok-bg text-ok flex items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
                <CircleCheckBig className="size-5 shrink-0" aria-hidden />
                เสร็จสิ้น: {w.ended}
              </div>
            )
          ) : (
            <h2 className="text-ink-2 -mb-1 text-[13px] font-semibold">สิ่งที่ต้องทำตอนนี้{w.tasks.length > 1 ? ` (${w.tasks.length} ขั้นทำคู่กันได้)` : ""}</h2>
          )}
          {w.tasks.toSorted((a, b) => Number(b.mine) - Number(a.mine)).map((t) => (
            <WorkTask key={t.box} t={t} to={w.waiting.find((x) => x.box === t.box)?.to} action={workAct.bind(null, system, w.no, t.box)} />
          ))}
          {gap ? <SkillGap g={gap} graph={mayOpen(role, `/people/${gap.person.id}`) ? `/people/${gap.person.id}?from=${w.no}#graph` : undefined} /> : null}
          {w.papers?.length ? <WorkPapers papers={w.papers} /> : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          {w.ahead.length ? (
            <Card>
              <CardHeader title="ขั้นต่อไป" subtitle="ตามเส้นทางปกติ" />
              <ol className="flex flex-col gap-2.5 text-[13.5px]">
                {w.ahead.map((a, i) => (
                  <li key={`${a.title}${i}`} className="flex gap-2.5">
                    <ArrowRight className="text-faint mt-0.5 size-4 shrink-0" aria-hidden />
                    <span className="min-w-0">
                      <span className="block font-medium">{a.title}</span>
                      <span className="text-muted text-xs">{a.laneName}</span>
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
          ) : null}
          {w.status === "open" ? <Seat w={w} may={(href) => mayOpen(role, href)} /> : null}
          <Card>
            <CardHeader title="ประวัติการดำเนินการ" subtitle={`${people.length} ขั้นโดยผู้รับผิดชอบ`} />
            <ol className="flex flex-col gap-3 text-[13px]">
              {w.log.toReversed().map((l, i) => (
                <li key={`${l.box}${i}`} className="flex gap-2.5" data-tip={`${l.box} · ${l.text}`}>
                  {l.auto ? <Cpu className="text-faint mt-0.5 size-4 shrink-0" aria-hidden /> : <History className="text-primary mt-0.5 size-4 shrink-0" aria-hidden />}
                  <span className="min-w-0">
                    <span className={l.auto ? "text-ink-2 block" : "block font-medium"}>{l.title}</span>
                    <span className="text-muted block text-xs">
                      {l.auto ? l.laneName : `${l.byName} · ${l.laneName}`} · {thDate(l.at)}
                    </span>
                    {l.choice ? <span className="text-ink-2 block text-xs">ผล: {l.choice}</span> : null}
                    <Recorded values={l.values} />
                    {l.note ? <span className="text-ink-2 block text-xs">หมายเหตุ: {l.note}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
      {sent ? <SentDock w={w} /> : null}
    </>
  )
}

/**
 * การโอนย้าย: the post the work goes to, with the chart and the page that finds people of other departments for the same
 * post; for a transfer in that has none yet, that page alone, which says who fits which vacancy.
 */
function Seat({ w, may }: { w: WorkDetailDto; may: (href: string) => boolean }) {
  const s = w.seat
  if (!s && w.kind !== "incoming") return null
  const links = [
    ...(s ? [{ href: `/org?unit=${s.unitId}`, label: "ดูในผังองค์กร" }] : []),
    ...(!s || s.open ? [{ href: `/recruitment/transfer${s ? `?position=${s.no}` : ""}`, label: s ? "ดูผู้เหมาะสมรับโอน" : "ดูตำแหน่งที่เปิดรับโอน" }] : []),
  ].filter((l) => may(l.href))
  if (!s && !links.length) return null
  return (
    <Card>
      <CardHeader title="ตำแหน่งที่จะไปดำรง" subtitle={s ? undefined : "ยังไม่ได้เลือก"} />
      {s ? (
        <p className="text-[13.5px]">
          <span className="block font-semibold">{s.title}</span>
          <span className="text-muted">
            เลขที่ {s.no} · {s.unit}
          </span>
        </p>
      ) : null}
      {links.length ? (
        <p className={cn("flex flex-wrap gap-2", s && "mt-3")}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={buttonClass("outline", "sm")}>
              {l.label}
            </Link>
          ))}
        </p>
      ) : null}
    </Card>
  )
}

/** What a step recorded; a long form folds to one line, since the history is read for who did what and when. */
function Recorded({ values }: { values: WorkLogDto["values"] }) {
  const lines = values.map((v) => (
    <span key={v.label} className="text-ink-2 block text-xs">
      {v.label}: {v.value}
    </span>
  ))
  if (lines.length <= 3) return lines
  return (
    <details className="text-xs">
      <summary className="text-primary w-fit cursor-pointer font-medium hover:underline">ข้อมูลที่บันทึก {lines.length} รายการ</summary>
      {lines}
    </details>
  )
}
