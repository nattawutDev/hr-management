import { type PositionDto, type RecordDto } from "@mofhr/contracts"
import { CircleCheckBig, FileText, MailCheck } from "lucide-react"
import Link from "next/link"
import { AccountFacts } from "@/features/profile/account-facts"
import { PersonalForm } from "@/features/profile/personal-form"
import { PersonalItems } from "@/features/profile/personal-items"
import { ProfileSetupTask } from "@/features/profile/profile-setup-task"
import { RecordTask } from "@/features/profile/record-task"
import { VerifyCard } from "@/features/profile/verify-card"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { siteOrigin } from "@/shared/lib/origin"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { buttonClass } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * One person's e-record being made (the SA's M1A, 12 boxes): the step that waits as a task, the nine items of personal
 * data, the account, and what has been done. The owner fills the nine items in here at box 05.
 */
export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [r, positions, role, origin] = await Promise.all([api<RecordDto>(`/profile/records/${id}`).catch(notFoundOn404), api<PositionDto[]>("/org/positions"), currentRole(), siteOrigin()])
  const pos = positions.find((x) => x.occupant?.id === id) ?? null
  const filled = Object.values(r.items).filter(Boolean).length
  const p = r.person
  // the profile's steps come after the record's own, so they stand first in a history that reads newest first
  const history = [...(r.profile?.log ?? []), ...r.log]
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ข้อมูลบุคลากร" }, { label: "จัดทำทะเบียนประวัติ", href: "/records" }, { label: p.name }]}
        back={{ href: "/records", label: "ทะเบียนประวัติที่กำลังจัดทำ" }}
        eyebrow="ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1"
        title={p.name}
        meta={
          <>
            <span>{pos ? `${pos.fullTitle} · ${pos.unitName}` : "ยังไม่ได้ครองตำแหน่ง"}</span>
            <span>วันบรรจุ {thDate(r.appointedAt)}</span>
            {r.done ? <Pill tone="ok">ทะเบียนประวัติสมบูรณ์</Pill> : <Pill tone="warn">รอ {r.task?.laneName}</Pill>}
            {r.profile ? r.profile.active ? <Pill tone="ok">โปรไฟล์เปิดใช้งานแล้ว</Pill> : <Pill tone="warn">โปรไฟล์รอ {r.profile.task?.laneName}</Pill> : null}
            {r.linked ? <Pill tone="info" data-tip="บุคคลนี้เคยมีโปรไฟล์ในระบบและออกจากราชการไปแล้ว ทะเบียนประวัติใหม่จึงผูกกับโปรไฟล์เดิม ประวัติเดิมยังอยู่ครบ">ผูกกับโปรไฟล์เดิม</Pill> : null}
          </>
        }
      />
      <StageStepper stages={r.stages} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {r.done ? (
            <div className="bg-ok-bg text-ok flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleCheckBig className="size-5" aria-hidden />
              <span className="min-w-0 flex-1">ทะเบียนประวัติ ส่วนที่ 1 สมบูรณ์ เจ้าของประวัติ ผู้จัดทำ และผู้ควบคุมทะเบียนประวัติลงนามครบแล้ว ตรวจสอบเอกสารได้ด้วย QR Code</span>
              <Link href={`/records/${p.id}/document`} className={buttonClass("primary", "sm")}>
                <FileText className="size-4" aria-hidden />
                เปิดแบบรับรองทะเบียนประวัติ
              </Link>
              {can(role, "profile") ? (
                <Link href={`/people/${p.id}`} className="text-primary underline-offset-2 hover:underline">
                  ดูโปรไฟล์ ›
                </Link>
              ) : null}
            </div>
          ) : null}
          {r.account && r.task?.step === "03" ? (
            <div className="bg-ok-bg text-ok flex items-start gap-3 rounded-card px-5 py-3.5 text-[14px]">
              <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
              <span className="min-w-0">
                <span className="block font-semibold">สร้างผู้ใช้งานให้ {p.name} แล้ว</span>
                <span className="block text-[13px]">
                  {r.account.notifiedVia ? `ระบบแจ้งเจ้าของประวัติทาง${r.account.notifiedVia}${r.account.notifiedVia === "อีเมล" && r.account.email ? ` (${r.account.email})` : ""}แล้ว ` : ""}
                  ขั้นถัดไป เจ้าของประวัติเข้าระบบด้วยเลขประจำตัวประชาชน และยืนยันตัวตนด้วย Digital ID
                </span>
              </span>
            </div>
          ) : null}
          {r.returned ? (
            <Banner tone="warn">
              <span className="font-semibold">สบค. ส่งข้อมูลกลับให้แก้ไข: </span>
              {r.returned}
            </Banner>
          ) : null}
          {r.task || r.profile?.task ? (
            <h2 className="text-ink-2 -mb-1 text-[13px] font-semibold">สิ่งที่ต้องทำตอนนี้</h2>
          ) : null}
          <RecordTask r={r} />
          {/* once part 1 is complete the profile is made ready: the owner confirms, the registrar opens it */}
          {r.profile ? <ProfileSetupTask id={p.id} profile={r.profile} /> : null}

          <Card>
            <CardHeader
              title="ข้อมูลส่วนบุคคล 9 รายการ"
              subtitle="รายการที่เจ้าของประวัติบันทึกเอง ตามคู่มือ ว 8/2567 ข้อ 2.2.1–2.2.9"
              aside={<Pill tone={filled === 9 ? "ok" : "warn"}>บันทึกแล้ว {filled} / 9 รายการ</Pill>}
            />
            {r.canEdit && r.personal ? (
              <PersonalForm key={r.log.length} id={p.id} personal={r.personal} name={p.name} portrait={p.avatarUrl} />
            ) : r.personal ? (
              <PersonalItems personal={r.personal} items={r.items} name={p.name} seesId={role === "hr" || role === "cand"} />
            ) : (
              <p className="text-muted text-[13.5px]">ยังไม่มีข้อมูล เมื่อเจ้าของประวัติยืนยันตัวตนแล้ว ระบบจะดึงชื่อ เลขประจำตัวประชาชน วันเกิด และที่อยู่ตามทะเบียนบ้านมาให้ แล้วเจ้าของประวัติบันทึกส่วนที่เหลือ</p>
            )}
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-[88px]">
          <Card>
            <CardHeader title="ผู้ใช้งานของเจ้าของประวัติ" aside={<MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบจริง ระบบจริงเข้าใช้งานด้วยเลขประจำตัวประชาชน และยืนยันตัวตนครั้งแรกด้วย Digital ID">จำลอง</MockTag>} />
            <div className="flex items-start gap-3">
              <Avatar name={p.name} src={p.avatarUrl} className="size-11 text-sm" />
              {r.account ? <AccountFacts account={r.account} /> : <p className="text-muted min-w-0 text-[13.5px]">ยังไม่มีผู้ใช้งาน ผู้จัดทำทะเบียนประวัติเป็นผู้สร้างให้ในขั้นแรก</p>}
            </div>
            <dl className="border-line mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t pt-4 text-[13px]">
              <div>
                <dt className="text-muted text-xs">วันบรรจุ</dt>
                <dd className="font-semibold">{thDate(r.appointedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted text-xs">วันเกิด</dt>
                <dd className="font-semibold">{p.bornAt ? thDate(p.bornAt) : "รอข้อมูลจากทะเบียนราษฎร"}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-muted text-xs">วันครบเกษียณอายุราชการ</dt>
                <dd className="font-semibold" data-tip="สิ้นปีงบประมาณ (30 กันยายน) ของปีที่อายุครบ 60 ปีบริบูรณ์ ผู้เกิดตั้งแต่ 2 ตุลาคม จะครบในปีงบประมาณถัดไป">
                  {p.bornAt ? thDate(p.retireAt) : "คำนวณได้เมื่อมีวันเกิด"}
                </dd>
              </div>
            </dl>
          </Card>

          {r.verify ? <VerifyCard verify={r.verify} url={`${origin}/verify/${r.verify.code}`} documentHref={`/records/${p.id}/document`} /> : null}

          <Card className="xl:flex xl:max-h-[calc(100dvh-420px)] xl:min-h-64 xl:flex-col">
            <CardHeader title="ประวัติการดำเนินการ" subtitle={`${history.length} ขั้น · ใหม่สุดอยู่บน`} />
            <ol className="relative -mr-3 flex flex-col overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]">
              {history.map((e, i) => (
                <li key={`${e.step}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < history.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                  <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                  <span className="min-w-0 text-[13px]">
                    <span className="text-muted block text-xs">
                      {thDate(e.at)} · {e.byName}
                    </span>
                    <span className="mt-0.5 block leading-[1.55] font-medium" data-tip={`ขั้น ${e.step} ของ${e.step.startsWith("P") ? "ขั้นตอนเตรียมโปรไฟล์" : "ขั้นตอนจัดทำทะเบียนประวัติ"}\n${e.text}`}>
                      {e.title}
                    </span>
                    {e.note ? <span className="text-ink-2 mt-0.5 block text-xs">{e.note}</span> : null}
                    {e.data.length ? (
                      <span className="bg-surface-muted mt-1 block rounded-control px-2.5 py-1.5 text-xs leading-[1.6]">
                        {e.data.map((d) => (
                          <span key={d.label} className="block">
                            <span className="text-muted">{d.label}: </span>
                            <span className="font-medium">{d.value}</span>
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
      {/* [mock] which demo role plays which party: ผู้รับผิดชอบแต่ละขั้น: the registrar ใช้บทบาท สบค. · the owner ใช้บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก · the controller ใช้บทบาท ผู้บริหาร. Not shown on the page (lead, 21 Dec 2026: "ห้ามมีสลับบทบาท ในหน้าจอการทำงานเด็ดขาด ยกเว้นมุมบนขวาที่เดิม"). */}
      <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก จึงใช้แทนเจ้าของประวัติทุกคน ในระบบจริงเจ้าของประวัติเห็นเฉพาะทะเบียนของตนเอง">บทบาทจำลอง</MockTag>
    </>
  )
}
