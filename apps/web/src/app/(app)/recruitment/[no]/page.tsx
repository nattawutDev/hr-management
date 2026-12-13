import type { CaseDetailDto, FlowInfoDto } from "@mofhr/contracts"
import Link from "next/link"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { StepCard } from "@/features/recruitment/step-card"
import { ROLE_VIEWS, can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { thDate } from "@/shared/lib/format"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill, statusTone } from "@/shared/ui/pill"

export default async function CasePage({ params }: { params: Promise<{ no: string }> }) {
  const { no } = await params
  const [k, flow, role] = await Promise.all([api<CaseDetailDto>(`/recruitment/cases/${no}`).catch(notFoundOn404), api<FlowInfoDto>("/recruitment/flow"), currentRole()])
  // What this role sees of a case (features/shell/role-views.ts): the applicant sees no other applicant.
  const show = ROLE_VIEWS[role].caseView
  const back = can(role, "recruitment") ? { href: "/recruitment/cases", label: "งานสรรหาจากบัญชีทั้งหมด" } : { href: "/tasks", label: "งานของฉัน" }
  // Nobody is being called while currentRank is null; without the guard the first unranked candidate matched.
  const current = k.currentRank === null ? undefined : k.candidates.find((c) => c.rank === k.currentRank)
  // a case that runs the competitive exam shows its applicants with the marks of parts ข and ค
  const exam = k.channel === "exam"
  return (
    <>
      <PageHeader
        crumbs={can(role, "recruitment") ? [{ label: "สรรหาและบรรจุ", href: "/recruitment" }, exam ? { label: "แข่งขัน", href: "/recruitment/exams" } : { label: "คัดเลือกจากบัญชี", href: back.href }, { label: k.no }] : [{ label: "งานของฉัน", href: back.href }, { label: k.no }]}
        back={back}
        eyebrow={`งานสรรหา ${k.no} · ${exam ? "สอบแข่งขัน" : "คัดเลือกจากบัญชีผู้สอบแข่งขันได้"}`}
        title={k.position.fullTitle}
        meta={
          <>
            <span>เลขที่ตำแหน่ง {k.position.no}</span>
            <span>{k.position.unitName}</span>
            <span>เปิดเมื่อ {thDate(k.openedAt)}</span>
            {k.status === "open" ? <Pill tone="warn">รอ {k.waitingFor.join(" · ")}</Pill> : <Pill tone="neutral">ปิดแล้ว</Pill>}
            {k.status === "open" && !k.position.occupant && can(role, "matching") ? (
              <Link href={`/insight/matching?position=${k.position.no}`} className="text-primary font-semibold underline-offset-2 hover:underline" data-tip="ดูผู้ที่เหมาะกับตำแหน่งนี้ ใน สป.กค. และข้ามกรม พร้อมเหตุผล">
                ผู้เหมาะสมกับตำแหน่งนี้ ›
              </Link>
            ) : null}
          </>
        }
      />
      <StageStepper stages={k.stages} />

      <div className={cn("grid items-start gap-4", show.history && "xl:grid-cols-[minmax(0,1fr)_400px]")}>
        <div className="flex min-w-0 flex-col gap-4">
          {k.appointee ? (
            <div className="bg-ok-bg flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-5 py-3.5">
              <Avatar name={k.appointee.name} src={k.appointee.avatarUrl} className="size-10 text-sm" />
              <span className="text-ok font-semibold">บรรจุแล้ว: {k.appointee.name}</span>
              <Pill tone={statusTone(k.appointee.status)}>{k.appointee.status}</Pill>
              {can(role, "profile") ? <Link href={`/people/${k.appointee.id}`} className="text-primary font-semibold underline-offset-2 hover:underline">ดู profile ›</Link> : null}
              {can(role, "org") ? <Link href="/org" className="text-primary font-semibold underline-offset-2 hover:underline">ดูในผังองค์กร ›</Link> : null}
            </div>
          ) : null}

          {k.outcome ? (
            <Card>
              <CardHeader title="งานสรรหานี้ปิดแล้ว" />
              {k.outcome.note ? <p className="text-[14px] leading-[1.7]">{k.outcome.note}</p> : null}
              <p className={k.outcome.note ? "flow-text text-muted text-[13px]" : "flow-text"} dangerouslySetInnerHTML={{ __html: k.outcome.text }} />
            </Card>
          ) : null}

          {k.active.length ? (
            <h2 className="text-ink-2 -mb-1 flex items-center gap-2 text-[13px] font-semibold">
              สิ่งที่ต้องทำตอนนี้
              {k.active.length > 1 ? <span className="text-muted font-normal">· {k.active.length} งานที่ทำพร้อมกัน</span> : null}
            </h2>
          ) : null}
          {k.active.map((s) => (
            <StepCard key={s.id} caseNo={k.no} step={s} channels={flow.channels} role={role} />
          ))}

          {k.listsSearched && show.lists ? (
            <Card>
              <CardHeader title="บัญชีผู้สอบแข่งขันได้ที่ค้นพบ" subtitle="ผลค้นหาจากระบบของสำนักงาน ก.พ." aside={<MockTag>จำลองผลค้นหา</MockTag>} />
              <div className="border-line overflow-x-auto rounded-control border">
                <table className="w-full min-w-[520px] text-[13px]">
                  <thead className="bg-surface-muted text-muted text-left text-xs">
                    <tr>
                      <th className="px-3 py-2 font-semibold">ส่วนราชการเจ้าของบัญชี</th>
                      <th className="px-3 py-2 font-semibold">ตำแหน่ง</th>
                      <th className="px-3 py-2 text-right font-semibold">คงเหลือ</th>
                      <th className="px-3 py-2 font-semibold">บัญชีหมดอายุ</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {k.lists.map((l, i) => (
                      <tr key={l.agency} className={cn(k.listIdx === i && "bg-selected")}>
                        <td className="px-3 py-2.5 font-medium">{l.agency}</td>
                        <td className="px-3 py-2.5">{l.title}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{l.remain} คน</td>
                        <td className="px-3 py-2.5 tabular-nums">{thDate(l.expires)}</td>
                        <td className="px-3 py-2.5">{k.listIdx === i ? <Pill tone="ok">บัญชีที่เลือก</Pill> : null}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {k.candidates.length && show.candidates ? (
            <Card>
              <CardHeader
                title={exam ? `ผู้สมัครสอบแข่งขัน ${k.candidates.length} คน` : `รายชื่อจากเจ้าของบัญชี ${k.candidates.length} คน`}
                subtitle={current ? `${current.status === "ขึ้นบัญชี" ? "ลำดับถัดไปที่จะเรียกรายงานตัว" : "อยู่ระหว่างเรียกรายงานตัว"}: ลำดับที่ ${current.rank} ${current.name}` : exam ? "ผู้สอบได้ต้องได้ไม่ต่ำกว่าร้อยละ 60 ทั้งภาค ข (เต็ม 200) และภาค ค (เต็ม 100)" : "5 เท่าของตำแหน่งว่าง แต่ไม่น้อยกว่า 15 คน"}
                aside={<MockTag>ชื่อและคะแนนสมมติ</MockTag>}
              />
              <div className="border-line overflow-x-auto rounded-control border">
                <table className="w-full min-w-[560px] text-[13px]">
                  <thead className="bg-surface-muted text-muted text-left text-xs">
                    <tr>
                      <th className="px-3 py-2 font-semibold">{exam ? "เลขประจำตัวสอบ" : "ลำดับในบัญชีเดิม"}</th>
                      <th className="px-3 py-2 font-semibold">ชื่อ-นามสกุล</th>
                      {exam ? (
                        <>
                          <th className="px-3 py-2 text-right font-semibold">ภาค ข (200)</th>
                          <th className="px-3 py-2 text-right font-semibold">ภาค ค (100)</th>
                        </>
                      ) : null}
                      <th className="px-3 py-2 text-right font-semibold">{exam ? "รวม (300)" : "คะแนนประเมิน"}</th>
                      <th className="px-3 py-2 text-right font-semibold">ลำดับที่ขึ้นบัญชี</th>
                      <th className="px-3 py-2 font-semibold">สถานะ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-line divide-y">
                    {k.candidates.map((c) => (
                      <tr key={c.no} className={cn(c.rank !== null && c.rank === k.currentRank && "bg-selected")}>
                        <td className="px-3 py-2 tabular-nums">{c.no}</td>
                        <td className="px-3 py-2 font-medium">{c.name}</td>
                        {exam ? (
                          <>
                            <td className="px-3 py-2 text-right tabular-nums">{c.b ?? "—"}</td>
                            <td className="px-3 py-2 text-right tabular-nums">{c.c ?? "—"}</td>
                          </>
                        ) : null}
                        <td className="px-3 py-2 text-right tabular-nums">{c.score ?? "—"}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{c.rank ?? "—"}</td>
                        <td className="px-3 py-2"><Pill tone={statusTone(c.status)}>{c.status}</Pill></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}
        </div>

        {/* On a wide screen the history stays beside the work and scrolls on its own, newest first. */}
        {show.history ? (
        <Card className="xl:sticky xl:top-[88px] xl:flex xl:max-h-[calc(100dvh-112px)] xl:flex-col">
          <CardHeader title="ประวัติการดำเนินการ" subtitle={`${k.log.filter((e) => e.by !== "auto").length} งานที่ทำแล้ว · ใหม่สุดอยู่บน · แก้ย้อนหลังไม่ได้`} />
          {k.log.some((e) => e.by !== "auto") ? null : <p className="text-muted text-[13px]">ยังไม่มีงานที่ทำแล้ว งานแรกรออยู่ในการ์ด สิ่งที่ต้องทำตอนนี้</p>}
          <ol className="relative -mr-3 flex flex-col overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]">
            {/* what people did, as tasks; the flow's own connector boxes (start, end) are not somebody's work and stay out */}
            {k.log.filter((e) => e.by !== "auto").map((e, i, shown) => (
              <li key={`${e.box}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                {i < shown.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                <span className="min-w-0 text-[13px]">
                  <span className="text-muted block text-xs">
                    {thDate(e.at)} · {e.byName}
                  </span>
                  <span className="mt-0.5 block leading-[1.55] font-medium" title={`ขั้นตอน ${e.box}`}>{e.title}</span>
                  {e.choice ? <Pill tone="info" className="mt-1 whitespace-normal!">ผล: <span className="flow-text" dangerouslySetInnerHTML={{ __html: e.choice }} /></Pill> : null}
                  {e.data.length ? (
                    <dl className="text-ink-2 mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-xs">
                      {e.data.map((d) => (
                        <div key={d.label} className="contents">
                          <dt className="text-muted">{d.label}</dt>
                          <dd className="min-w-0 wrap-anywhere">{d.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        ) : null}
      </div>
      {!show.candidates || !show.history ? (
        <p className="text-muted flex items-center gap-2 text-xs">
          <MockTag tip="ในระบบจริงสิทธิ์นี้มาจากบัญชีผู้ใช้ ในต้นแบบมาจากบทบาทที่เลือก">สิทธิ์ตามบทบาท</MockTag>
          {ROLE_VIEWS[role].scope}
        </p>
      ) : null}
    </>
  )
}
