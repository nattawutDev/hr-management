import { type PositionDto, RECORD_LANES, type RecordDto } from "@mofhr/contracts"
import { CircleCheckBig, KeyRound, Undo2 } from "lucide-react"
import Link from "next/link"
import { PersonalForm } from "@/features/profile/personal-form"
import { PersonalItems } from "@/features/profile/personal-items"
import { RecordTask } from "@/features/profile/record-task"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { can } from "@/features/shell/role-views"
import { api, currentRole, notFoundOn404 } from "@/shared/lib/api"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * One person's e-record being made (the SA's M1A, 12 boxes): the step that waits as a task, the nine items of personal
 * data, the account, and what has been done. The owner fills the nine items in here at box 05.
 */
export default async function RecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [r, positions, role] = await Promise.all([api<RecordDto>(`/profile/records/${id}`).catch(notFoundOn404), api<PositionDto[]>("/org/positions"), currentRole()])
  const pos = positions.find((x) => x.occupant?.id === id) ?? null
  const filled = Object.values(r.items).filter(Boolean).length
  const p = r.person
  return (
    <>
      <PageHeader
        crumbs={[{ label: "บุคลากร" }, { label: "จัดทำทะเบียนประวัติ", href: "/records" }, { label: p.name }]}
        back={{ href: "/records", label: "ทะเบียนประวัติที่กำลังจัดทำ" }}
        eyebrow="ทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ 1"
        title={p.name}
        meta={
          <>
            <span>{pos ? `${pos.fullTitle} · ${pos.unitName}` : "ยังไม่ได้ครองตำแหน่ง"}</span>
            <span>วันบรรจุ {thDate(r.appointedAt)}</span>
            {r.done ? <Pill tone="ok">ทะเบียนประวัติสมบูรณ์</Pill> : <Pill tone="warn">รอ {r.task?.laneName}</Pill>}
          </>
        }
      />
      <StageStepper stages={r.stages} />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          {r.done ? (
            <div className="bg-ok-bg text-ok flex flex-wrap items-center gap-3 rounded-card px-5 py-3.5 font-semibold">
              <CircleCheckBig className="size-5" aria-hidden />
              ทะเบียนประวัติ ส่วนที่ 1 สมบูรณ์ เจ้าของประวัติ ผู้จัดทำ และผู้ควบคุมทะเบียนประวัติลงนามครบแล้ว
              {can(role, "profile") ? (
                <Link href={`/people/${p.id}`} className="text-primary underline-offset-2 hover:underline">
                  ดูโปรไฟล์ ›
                </Link>
              ) : null}
            </div>
          ) : null}
          {r.returned ? (
            <Banner tone="warn">
              <span className="flex items-start gap-2">
                <Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span>
                  <span className="font-semibold">สบค. ส่งข้อมูลกลับให้แก้ไข: </span>
                  {r.returned}
                </span>
              </span>
            </Banner>
          ) : null}
          {r.task ? (
            <h2 className="text-ink-2 -mb-1 text-[13px] font-semibold">สิ่งที่ต้องทำตอนนี้</h2>
          ) : null}
          <RecordTask r={r} />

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
            <CardHeader title="ผู้ใช้งานของเจ้าของประวัติ" aside={<MockTag tip="ระบบจริงเข้าใช้งานด้วย Digital ID ชื่อผู้ใช้ในต้นแบบเป็นรหัสที่ระบบออกให้">จำลอง</MockTag>} />
            <div className="flex items-center gap-3">
              <Avatar name={p.name} src={p.avatarUrl} className="size-11 text-sm" />
              <div className="min-w-0 text-[13.5px]">
                {r.account ? (
                  <>
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      <KeyRound className="text-primary size-4" aria-hidden />
                      <span className="font-mono">{r.account.username}</span>
                      <Pill tone={r.account.status === "active" ? "ok" : "warn"}>{r.account.statusLabel}</Pill>
                    </p>
                    <p className="text-muted text-xs">
                      สร้างเมื่อ {thDate(r.account.createdAt)} โดย {r.account.createdByName}
                    </p>
                  </>
                ) : (
                  <p className="text-muted">ยังไม่มีผู้ใช้งาน ผู้จัดทำทะเบียนประวัติเป็นผู้สร้างให้ในขั้นแรก</p>
                )}
              </div>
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

          <Card className="xl:flex xl:max-h-[calc(100dvh-420px)] xl:min-h-64 xl:flex-col">
            <CardHeader title="ประวัติการดำเนินการ" subtitle={`${r.log.length} ขั้น · ใหม่สุดอยู่บน`} />
            <ol className="relative -mr-3 flex flex-col overflow-y-auto overscroll-contain pr-3 [scrollbar-width:thin]">
              {r.log.map((e, i) => (
                <li key={`${e.step}-${i}`} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < r.log.length - 1 ? <span className="bg-line absolute top-3 bottom-0 left-[5px] w-px" aria-hidden /> : null}
                  <span className="bg-accent relative mt-1.5 size-[11px] shrink-0 rounded-full" aria-hidden />
                  <span className="min-w-0 text-[13px]">
                    <span className="text-muted block text-xs">
                      {thDate(e.at)} · {e.byName}
                    </span>
                    <span className="mt-0.5 block leading-[1.55]">{e.text}</span>
                    {e.note ? <span className="text-ink-2 mt-0.5 block text-xs">{e.note}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
      <p className="text-muted flex flex-wrap items-center gap-2 text-xs">
        <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบ บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก จึงใช้แทนเจ้าของประวัติทุกคน ในระบบจริงเจ้าของประวัติเห็นเฉพาะทะเบียนของตนเอง">บทบาทจำลอง</MockTag>
        ผู้รับผิดชอบแต่ละขั้น: {RECORD_LANES.hr} ใช้บทบาท สบค. · {RECORD_LANES.cand} ใช้บทบาท ผู้สมัคร / ผู้ได้รับการคัดเลือก · {RECORD_LANES.head} ใช้บทบาท ผู้บริหาร
      </p>
    </>
  )
}
