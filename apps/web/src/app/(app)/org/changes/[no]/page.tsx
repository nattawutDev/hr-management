import type { OrgChangeDetailDto } from "@mofhr/contracts"
import { ArrowRight, CircleCheckBig, CircleX, FileText } from "lucide-react"
import Link from "next/link"
import { ChangeTask } from "@/features/org/change-task"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { num, thDate } from "@/shared/lib/format"
import { LinkButton } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill, Tag } from "@/shared/ui/pill"

const written = (title: string, level: string): string => (/^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title)
const todayIso = (): string => {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

/** One request to change a post: the step that waits as a task, what is asked, and what has been decided. */
export default async function ChangePage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [k, role] = await Promise.all([api<OrgChangeDetailDto>(`/org/changes/${no}`).catch(notFoundOn404), currentRole()])
  return (
    <>
      <PageHeader
        crumbs={[{ label: "โครงสร้างและอัตรากำลัง" }, { label: "คำขอเปลี่ยนตำแหน่ง", href: "/org/changes" }, { label: k.no }]}
        back={{ href: "/org/changes", label: "คำขอเปลี่ยนตำแหน่งทั้งหมด" }}
        eyebrow={`คำขอ ${k.no} · ${k.kindLabel}`}
        title={written(k.from.title, k.from.level)}
        meta={
          <>
            {k.position ? <span>เลขที่ตำแหน่ง {k.position.no}</span> : null}
            <span>{k.from.unitName}</span>
            <span>ยื่นเมื่อ {thDate(k.createdAt)}</span>
            {k.status === "open" ? <Pill tone="warn">รอ {k.waitingFor}</Pill> : <Pill tone={k.status === "done" ? "ok" : "danger"}>{k.statusLabel}</Pill>}
          </>
        }
      />
      <StageStepper stages={k.stages} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          {k.status === "done" ? (
            <div className="bg-ok-bg text-ok flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleCheckBig className="size-5" aria-hidden />
              การเปลี่ยนตำแหน่งมีผลแล้ว{k.effectiveAt ? ` ตั้งแต่ ${thDate(k.effectiveAt)}` : ""} ตำแหน่งในผังปรับตามมติแล้ว
              {can(role, "org") ? (
                <Link href="/org" className="text-primary underline-offset-2 hover:underline">
                  ดูในผังองค์กร ›
                </Link>
              ) : null}
            </div>
          ) : k.status === "rejected" ? (
            <div className="bg-danger-bg text-danger flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleX className="size-5" aria-hidden />
              คำขอนี้ไม่ได้รับอนุมัติ ตำแหน่งคงเป็นตามเดิม
            </div>
          ) : null}
          {k.task ? <h2 className="text-ink-2 -mb-1 text-[13px] font-semibold">สิ่งที่ต้องทำตอนนี้</h2> : null}
          <ChangeTask k={k} today={todayIso()} />

          <Card>
            <CardHeader title="สิ่งที่ขอ" aside={<Tag>{k.kindLabel}</Tag>} />
            <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
              <div className="border-line rounded-control border p-3 text-[13.5px]">
                <p className="text-muted text-xs">ตำแหน่งเดิม</p>
                <p className="font-semibold">{written(k.from.title, k.from.level)}</p>
                <p className="text-ink-2">{k.from.unitName}</p>
              </div>
              <ArrowRight className="text-primary mx-auto size-5 max-sm:rotate-90" aria-hidden />
              <div className="bg-info-bg border-lavender-300 rounded-control border p-3 text-[13.5px]">
                <p className="text-muted text-xs">ตำแหน่งที่ขอ</p>
                <p className="font-semibold">{written(k.to.title, k.to.level)}</p>
                <p className="text-ink-2">{k.to.unitName}</p>
              </div>
            </div>
            <dl className="border-line mt-4 grid gap-x-6 gap-y-3 border-t pt-4 text-[13.5px] sm:grid-cols-2">
              <div className="sm:col-span-2">
                <dt className="text-muted text-xs">เหตุผลความจำเป็น</dt>
                <dd className="leading-[1.6]">{k.reason}</dd>
              </div>
              {k.duty ? (
                <div className="sm:col-span-2">
                  <dt className="text-muted text-xs">สรุปแบบบรรยายลักษณะงาน</dt>
                  <dd className="leading-[1.6]">{k.duty}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-muted text-xs">ค่าใช้จ่ายด้านบุคคล</dt>
                <dd className="font-semibold">
                  {k.costMore === null ? "ยังไม่ได้ตรวจ" : k.costMore ? "เพิ่มขึ้น" : "ไม่เพิ่มขึ้น"}
                  {k.cost && k.costMore !== null ? <span className="text-ink-2 font-normal"> · ค่าตอบแทนเฉลี่ย {num(k.cost.fromPay)} → {num(k.cost.toPay)} บาทต่อเดือน{k.cost.increase ? ` (เพิ่ม ${num(k.cost.increase)})` : ""}</span> : null}
                </dd>
              </div>
              <div>
                <dt className="text-muted text-xs">ตำแหน่งว่างที่นำมายุบเลิกชดเชย</dt>
                <dd className="font-semibold">
                  {k.cost?.offsets.length ? (
                    <>
                      {k.cost.offsets.map((o) => `เลขที่ ${o.no}`).join(" · ")}
                      <span className="text-ink-2 font-normal"> · ค่าตอบแทนเฉลี่ยรวม {num(k.cost.offsetSum)} บาท{k.cost.remainder ? ` เหลือ ${num(k.cost.remainder)} บาท` : ""}</span>
                    </>
                  ) : k.cost?.exempt && k.costMore ? (
                    <span className="font-normal">ได้รับยกเว้น: {k.cost.exempt}</span>
                  ) : k.costMore === false ? (
                    "ไม่ต้องมี"
                  ) : (
                    "—"
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-muted text-xs">มติ</dt>
                <dd>{k.resolution ?? "ยังไม่มีมติ"}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">คำสั่ง</dt>
                <dd>{k.order ?? "—"}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">วันที่มีผล</dt>
                <dd>{k.effectiveAt ? thDate(k.effectiveAt) : "—"}</dd>
              </div>
            </dl>
            {k.papers ? (
              <div className="border-line mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
                <span className="text-ink-2 text-[13px]">แบบรายงานที่ส่งสำนักงาน ก.พ. เมื่อ อ.ก.พ. กระทรวงมีมติแล้ว:</span>
                <LinkButton href={`/org/changes/${k.no}/bo1`} variant="outline" size="sm" tip="แบบรายงานการปรับปรุงการกำหนดตำแหน่งภายในกรอบมูลค่ารวมของตำแหน่ง">
                  <FileText className="size-4" aria-hidden />
                  เปิดแบบ บอ. 1
                </LinkButton>
                <LinkButton href={`/org/changes/${k.no}/bo2`} variant="outline" size="sm" tip="แบบรายงานอัตรากำลังในภาพรวมของส่วนราชการ">
                  <FileText className="size-4" aria-hidden />
                  เปิดแบบ บอ. 2
                </LinkButton>
              </div>
            ) : null}
          </Card>
        </div>

        <Card className="xl:sticky xl:top-[88px] xl:flex xl:max-h-[calc(100dvh-112px)] xl:flex-col">
          <CardHeader title="ประวัติการดำเนินการ" subtitle={`${k.log.length} ขั้น · ใหม่สุดอยู่บน`} />
          <ol className="relative -mr-3 flex flex-col overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]">
            {k.log.map((e, i) => (
              <li key={`${e.step}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                {i < k.log.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                <span className="min-w-0 text-[13px]">
                  <span className="text-muted block text-xs">
                    {thDate(e.at)} · {e.byName}
                  </span>
                  {/* headed in the system's words; the box of the flow rides in the tooltip, as on the e-record */}
                  <span className="mt-0.5 block leading-[1.55]" data-tip={`ขั้นตอนตามผังกระบวนการ: ${e.text}`}>
                    {e.title}
                  </span>
                  {e.note ? <span className="text-ink-2 mt-0.5 block text-xs">{e.note}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
      {/* [mock] which demo role plays which party: หน่วยงานที่ขอใช้บทบาท กอง / สำนัก · ส่วนบริหารอัตรากำลังใช้บทบาท สบค. · อ.ก.พ. ใช้บทบาท ผู้บริหาร · หน่วยงานกลางใช้บทบาท ก.พ.. Not shown on the page (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม"). */}
      <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ จึงใช้บทบาทที่มีอยู่แทนผู้เกี่ยวข้องแต่ละกลุ่ม">บทบาทจำลอง</MockTag>
    </>
  )
}
