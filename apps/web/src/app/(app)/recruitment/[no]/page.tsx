import type { CaseDetailDto, FlowInfoDto } from "@mofhr/contracts"
import Link from "next/link"
import { ListState } from "@/features/recruitment/list-table"
import { SentDock } from "@/features/recruitment/sent-dock"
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

export default async function CasePage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ sent?: string; late?: string }> }) {
  const [{ no }, { sent, late }] = await Promise.all([params, searchParams])
  const [k, flow, role] = await Promise.all([api<CaseDetailDto>(`/recruitment/cases/${no}`).catch(notFoundOn404), api<FlowInfoDto>("/recruitment/flow"), currentRole()])
  // What this role sees of a case (features/shell/role-views.ts): the applicant sees no other applicant.
  const show = ROLE_VIEWS[role].caseView
  const back = can(role, "cases") ? { href: "/recruitment/cases", label: "งานสรรหาจากบัญชีทั้งหมด" } : { href: "/tasks", label: "งานของฉัน" }
  // Nobody is being called while currentRank is null (without the guard the first unranked candidate matched), nor once
  // someone has been appointed, whom the head of the page names.
  const current = k.currentRank === null || k.appointee ? undefined : k.candidates.find((c) => c.rank === k.currentRank)
  // a case that runs the competitive exam shows its applicants with the marks of parts ข and ค
  const exam = k.channel === "exam"
  /** Appointed, then ordered out at the check of the qualification or after the probation. */
  const left = k.appointee?.status === "ออกจากราชการ"
  const total = exam ? "รวม (300)" : k.rules ? "คะแนน (100)" : "คะแนนประเมิน"
  // choosing among the lists and marking the applicants take the page's whole width: the history goes below them, and
  // the card that would say the same again steps aside
  const choosing = k.active.some((s) => s.canAct && s.lists)
  const marking = k.active.some((s) => s.canAct && s.sheet)
  const wide = choosing || marking
  // the agency that owns a list is not shown the lists of the others
  const lists = k.lists.map((l, i) => ({ ...l, chosen: k.listIdx === i })).filter((l) => role !== "owner" || l.chosen)
  return (
    <>
      <PageHeader
        crumbs={can(role, "cases") ? [{ label: "สรรหาและบรรจุ", href: "/recruitment" }, exam ? { label: "สรรหา โดยสอบแข่งขัน", href: "/recruitment/exams" } : { label: "สรรหา โดยคัดเลือกจากบัญชี", href: back.href }, { label: k.no }] : [{ label: "งานของฉัน", href: back.href }, { label: k.no }]}
        back={back}
        eyebrow={`งานสรรหา ${k.no} · ${exam ? "สอบแข่งขัน" : "คัดเลือกจากบัญชีผู้สอบแข่งขันได้"}`}
        title={k.position.fullTitle}
        meta={
          <>
            <span>เลขที่ตำแหน่ง {k.position.no}</span>
            <span>{k.position.unitName}</span>
            <span>เปิดเมื่อ {thDate(k.openedAt)}</span>
            {/* one for each party: after the appointment up to three wait at once, too long for one line on a phone */}
            {k.status === "open" ? k.waitingFor.map((who) => <Pill key={who} tone="warn">รอ {who}</Pill>) : <Pill tone="neutral">ปิดแล้ว</Pill>}
            {k.status === "open" && !k.position.occupant && can(role, "matching") ? (
              <Link href={`/insight/matching?position=${k.position.no}`} className="text-primary font-semibold underline-offset-2 hover:underline" data-tip="ดูผู้ที่เหมาะกับตำแหน่งนี้ ใน สป.กค. และข้ามกรม พร้อมเหตุผล">
                ผู้เหมาะสมกับตำแหน่งนี้ ›
              </Link>
            ) : null}
          </>
        }
      />
      <StageStepper stages={k.stages} />

      <div className={cn("grid items-start gap-4", show.history && !wide && "xl:grid-cols-[minmax(0,1fr)_400px]")}>
        <div className="flex min-w-0 flex-col gap-4">
          {k.appointee ? (
            <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-2 rounded-card px-5 py-3.5", left ? "bg-surface-muted" : "bg-ok-bg")}>
              <Avatar name={k.appointee.name} src={k.appointee.avatarUrl} className="size-10 text-sm" />
              <span className={cn("font-semibold", !left && "text-ok")}>บรรจุแล้ว: {k.appointee.name}</span>
              <Pill tone={statusTone(k.appointee.status)}>{k.appointee.status}</Pill>
              {can(role, "profile") ? <Link href={`/people/${k.appointee.id}`} className="text-primary font-semibold underline-offset-2 hover:underline">ดูโปรไฟล์ ›</Link> : null}
              {can(role, "org") ? <Link href="/org" className="text-primary font-semibold underline-offset-2 hover:underline">ดูในผังองค์กร ›</Link> : null}
            </div>
          ) : null}

          {k.outcome ? (
            <Card>
              <CardHeader title="งานสรรหานี้ปิดแล้ว" />
              {k.outcome.note ? <p className="text-[14px] leading-[1.7]">{k.outcome.note}</p> : null}
              {/* the flow's own words for its end stand with the details, as those of a step do */}
              <details className={cn("text-[13px]", k.outcome.note && "mt-3")} open={!k.outcome.note}>
                <summary className="text-primary font-semibold">รายละเอียดขั้นตอน</summary>
                <p className="text-ink-2 mt-2">
                  <span className="text-muted">ขั้นตอนตามผังกระบวนการ:</span> <span className="flow-text" dangerouslySetInnerHTML={{ __html: k.outcome.text }} />
                </p>
              </details>
            </Card>
          ) : null}

          {k.active.length ? (
            <h2 className="text-ink-2 -mb-1 flex items-center gap-2 text-[13px] font-semibold">
              สิ่งที่ต้องทำตอนนี้
              {k.active.length > 1 ? <span className="text-muted font-normal">· {k.active.length} งานที่ทำพร้อมกัน</span> : null}
            </h2>
          ) : null}
          {k.active.map((s) => (
            <StepCard key={s.id} caseNo={k.no} step={s} lists={k.lists} channels={flow.channels} role={role} inside={show.history} />
          ))}

          {k.listsSearched && show.lists && !choosing && lists.length ? (
            <Card>
              <CardHeader title={role === "owner" ? "บัญชีที่ขอใช้" : "บัญชีผู้สอบแข่งขันได้ที่ค้นพบ"} subtitle="ผลค้นหาจากระบบของสำนักงาน ก.พ." aside={<MockTag>จำลองผลค้นหา</MockTag>} />
              <div className="pill-sheet overflow-x-auto max-sm:rounded-none! max-sm:border-0! max-sm:p-0!">
                <table className="pill-table pill-tight pill-stack min-w-[520px]">
                  <thead>
                    <tr>
                      <th>ส่วนราชการเจ้าของบัญชี</th>
                      <th>ตำแหน่ง</th>
                      <th className="text-right!">คงเหลือ</th>
                      <th>บัญชีหมดอายุ</th>
                      <th>ผล</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lists.map((l) => (
                      <tr key={l.agency} data-lit={(l.chosen && !l.refused) || undefined}>
                        <td className="px-3 py-2.5 font-medium whitespace-nowrap">{l.agency}</td>
                        <td data-label="ตำแหน่ง" className="px-3 py-2.5">
                          {l.title}
                        </td>
                        <td data-label="คงเหลือ" className="px-3 py-2.5 tabular-nums whitespace-nowrap sm:text-right">
                          {l.remain} คน
                        </td>
                        <td data-label="บัญชีหมดอายุ" className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                          {thDate(l.expires)}
                        </td>
                        <td data-label="ผล" className="px-3 py-2.5">
                          <span>
                            <ListState list={l} chosen={l.chosen} />
                            {l.why && !l.refused && !l.chosen ? <span className="text-muted mt-0.5 block text-xs">{l.why}</span> : null}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : null}

          {k.candidates.length && show.candidates && !marking ? (
            <Card>
              <CardHeader
                title={exam ? `ผู้สมัครสอบแข่งขัน ${k.candidates.length} คน` : `รายชื่อจากเจ้าของบัญชี ${k.candidates.length} คน`}
                subtitle={current ? `${current.status === "ขึ้นบัญชี" ? "ลำดับถัดไปที่จะเรียกรายงานตัว" : "อยู่ระหว่างเรียกรายงานตัว"}: ลำดับที่ ${current.rank} ${current.name}` : exam ? "ผู้สอบได้ต้องได้ไม่ต่ำกว่าร้อยละ 60 ทั้งภาค ข (เต็ม 200) และภาค ค (เต็ม 100)" : k.rules ? undefined : "5 เท่าของตำแหน่งว่าง แต่ไม่น้อยกว่า 15 คน"}
                aside={<MockTag>ชื่อและคะแนนสมมติ</MockTag>}
              />
              <div className="pill-sheet overflow-x-auto max-sm:rounded-none! max-sm:border-0! max-sm:p-0!">
                <table className="pill-table pill-tight pill-stack min-w-[560px]">
                  <thead>
                    {/* the exam's seven columns fit beside the history only when their headings may break */}
                    <tr className={cn(exam && "[&>th]:whitespace-normal!")}>
                      <th>{exam ? "เลขประจำตัวสอบ" : "ลำดับในบัญชีเดิม"}</th>
                      <th>ชื่อ-นามสกุล</th>
                      {exam ? (
                        <>
                          <th className="text-right!">ภาค ข (200)</th>
                          <th className="text-right!">ภาค ค (100)</th>
                        </>
                      ) : null}
                      <th className="text-right!">{total}</th>
                      <th className="text-right!">ลำดับที่ขึ้นบัญชี</th>
                      <th>สถานะ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* on a phone each person is a card: the number goes before the name, and what is not there yet is left out */}
                    {k.candidates.map((c) => (
                      <tr key={c.no} data-lit={(c.rank !== null && c.rank === k.currentRank) || undefined}>
                        <td className="tabular-nums max-sm:hidden!">{c.no}</td>
                        <td className="font-medium whitespace-nowrap">
                          <span className="text-muted mr-2 text-xs font-normal tabular-nums sm:hidden">{c.no}</span>
                          {c.name}
                        </td>
                        {exam ? (
                          <>
                            <td data-label="ภาค ข (200)" className={cn("tabular-nums sm:text-right", c.b == null && "max-sm:hidden!")}>
                              {c.b ?? "—"}
                            </td>
                            <td data-label="ภาค ค (100)" className={cn("tabular-nums sm:text-right", c.c == null && "max-sm:hidden!")}>
                              {c.c ?? "—"}
                            </td>
                          </>
                        ) : null}
                        <td data-label={total} className={cn("whitespace-nowrap tabular-nums sm:text-right", c.score === null && "max-sm:hidden!")}>
                          {c.score ?? "—"}
                          {c.marks ? <span className="text-muted text-xs sm:block">{c.marks.join(" + ")}</span> : null}
                        </td>
                        <td data-label="ลำดับที่ขึ้นบัญชี" className={cn("tabular-nums sm:text-right", c.rank === null && "max-sm:hidden!")}>
                          {c.rank ?? "—"}
                        </td>
                        <td data-label="สถานะ">
                          <Pill tone={statusTone(c.status)}>{c.status}</Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {k.rules ? (
                <p className="text-ink-2 mt-3 text-[13px]">
                  คะแนนมาจาก {k.rules.criteria.map((c) => `${c.name} ${c.full}`).join(" + ")} ผ่านเมื่อรวมได้ {k.rules.pass} ขึ้นไป
                </p>
              ) : null}
            </Card>
          ) : null}
        </div>

        {/* On a wide screen the history stays beside the work and scrolls on its own, newest first. */}
        {show.history ? (
        <Card className={cn(!wide && "xl:sticky xl:top-[88px] xl:flex xl:max-h-[calc(100dvh-112px)] xl:flex-col")}>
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
                  {e.said ? <Pill tone="info" className="mt-1 whitespace-normal!">ผล: {e.said}</Pill> : null}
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
      {late ? <SentDock k={k} sent={late} late /> : sent ? <SentDock k={k} sent={sent} /> : null}
    </>
  )
}
