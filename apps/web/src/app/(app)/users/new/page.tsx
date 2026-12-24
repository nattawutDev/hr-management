import type { AccountListDto, PositionDto, RecordDto, StageDto } from "@mofhr/contracts"
import { ArrowRight, CircleCheckBig, FileText, MailCheck, Plus, UserPlus, Users } from "lucide-react"
import Link from "next/link"
import { redirect } from "next/navigation"
import { AccountFacts } from "@/features/profile/account-facts"
import { NewRecordForm } from "@/features/profile/new-record-form"
import { RecordTask } from "@/features/profile/record-task"
import { StageStepper } from "@/features/recruitment/stage-stepper"
import { api, currentRole } from "@/shared/lib/api"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { buttonClass } from "@/shared/ui/button"
import { Card, CardHeader } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { PersonName } from "@/shared/ui/person-name"
import { MockTag, Pill } from "@/shared/ui/pill"

/**
 * Making the user account of the owner of a record: the first step of an e-record (the SA's M1A box 02; ว 8/2567
 * หลักเกณฑ์ ข้อ 7 (1) "ให้ผู้จัดทำทะเบียนประวัติจัดทำข้อมูลผู้ใช้งานให้แก่เจ้าของประวัติ"). The screen walks three things:
 * choose the person, fill in what they sign in with, and see that they were told. The form itself is the record's
 * own task, so the same step done from the record's page lands in the same place.
 */
export default async function NewUserPage({ searchParams }: { searchParams: Promise<{ person?: string; new?: string; sample?: string }> }) {
  const { person, new: fresh, sample } = await searchParams
  // a new owner, not yet in the system: the form that begins their record and makes their account together
  const adding = !person && fresh === "1"
  const [d, positions, role] = await Promise.all([api<AccountListDto>("/profile/accounts"), api<PositionDto[]>("/org/positions"), currentRole()])
  const waiting = d.waiting.filter((w) => w.recordStep === "02")
  // the only person waiting is chosen for the visitor; the address must name them, so that the page still shows
  // them once their account is made and they have left the waiting list
  if (!person && !adding && waiting.length === 1) redirect(`/users/new?person=${waiting[0]!.person.id}`)
  const chosen = person ?? null
  const r = chosen ? await api<RecordDto>(`/profile/records/${chosen}`).catch(() => null) : null
  const postOf = (id: string): PositionDto | null => positions.find((x) => x.occupant?.id === id) ?? null
  const made = !!r?.account
  const stages: StageDto[] = [
    { name: "เลือกเจ้าของประวัติ", note: "ผู้ที่รออยู่ หรือเจ้าของประวัติรายใหม่", state: r || adding ? "done" : "now" },
    { name: "กรอกข้อมูลและสร้างผู้ใช้งาน", note: "เลขประจำตัวประชาชน อีเมล โทรศัพท์", state: made ? "done" : r || adding ? "now" : "todo" },
    { name: "แจ้งเจ้าของประวัติ", note: "รอยืนยันตัวตนด้วย Digital ID", state: made ? "now" : "todo" },
  ]
  const others = waiting.filter((w) => w.person.id !== r?.person.id)
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ตั้งค่าระบบ" }, { label: "ผู้ใช้งานและสิทธิ์", href: "/users" }, { label: "สร้างผู้ใช้งาน" }]}
        back={{ href: "/users", label: "ผู้ใช้งานและสิทธิ์" }}
        title="สร้างผู้ใช้งานให้เจ้าของประวัติ"
        meta={
          <>
            <span>ขั้นแรกของการจัดทำทะเบียนประวัติ หนึ่งคน หนึ่งบัญชี</span>
            <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบจริง และไม่ได้ส่งอีเมลหรือ SMS จริง บัญชีที่สร้างแสดงว่าใครมีบัญชี ใครสร้าง และอยู่ในสถานะใด">ยังไม่มีการเข้าสู่ระบบจริง</MockTag>
          </>
        }
      />
      <StageStepper stages={stages} />
      {d.canCreate ? null : <Banner tone="warn">บทบาทนี้ไม่มีสิทธิ์สร้างผู้ใช้งาน ผู้ที่สร้างได้กำหนดไว้ที่หน้า ผู้ใช้งานและสิทธิ์</Banner>}

      <div className="grid items-start gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        <Card>
          <CardHeader title={`รอสร้างผู้ใช้งาน ${waiting.length} คน`} subtitle="ผู้ที่คำสั่งบรรจุ บรรจุกลับ หรือรับโอน มีผลแล้ว" />
          {waiting.length ? (
            <ul className="flex flex-col gap-2">
              {waiting.map((w) => {
                const on = w.person.id === r?.person.id
                const post = postOf(w.person.id)
                return (
                  <li key={w.person.id}>
                    <Link
                      href={`/users/new?person=${w.person.id}`}
                      aria-current={on ? "true" : undefined}
                      className={cn("flex items-center gap-3 rounded-control border px-3 py-2.5 transition-colors", on ? "border-lavender-300 bg-selected" : "border-line hover:bg-surface-muted")}
                    >
                      <Avatar name={w.person.name} src={w.person.avatarUrl} className="size-10 text-[13px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold"><PersonName name={w.person.name} /></span>
                        <span className="text-muted block truncate text-xs">{post ? `${post.fullTitle} · ${post.unitName}` : w.person.status}</span>
                        <span className="text-muted block text-xs">คำสั่งมีผล {thDate(w.person.startedAt)}</span>
                      </span>
                      {on ? <Pill tone="info">กำลังสร้าง</Pill> : <ArrowRight className="text-faint size-4" aria-hidden />}
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-muted text-[13.5px] leading-[1.65]">
              ตอนนี้ไม่มีผู้ที่รอสร้างผู้ใช้งาน รายชื่อจะขึ้นที่นี่เมื่อมีคำสั่งบรรจุ บรรจุกลับ หรือรับโอน จากงานสรรหาและบรรจุ บุคลากรที่มีทะเบียนประวัติเดิมมีผู้ใช้งานอยู่แล้ว
            </p>
          )}
          {d.canCreate ? (
            <Link
              href="/users/new?new=1"
              scroll={false}
              aria-current={adding ? "true" : undefined}
              className={cn("mt-3 flex items-center gap-3 rounded-control border border-dashed px-3 py-2.5 transition-colors", adding ? "border-lavender-300 bg-selected" : "border-line-strong hover:bg-surface-muted")}
            >
              <span className="bg-info-bg text-primary grid size-10 shrink-0 place-items-center rounded-full">
                <Plus className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">เจ้าของประวัติรายใหม่</span>
                <span className="text-muted block text-xs">ยังไม่มีชื่อในระบบ กรอกข้อมูลเพื่อเริ่มทะเบียนประวัติใหม่</span>
              </span>
              {adding ? <Pill tone="info">กำลังกรอก</Pill> : <ArrowRight className="text-faint size-4" aria-hidden />}
            </Link>
          ) : null}
          <p className="border-line text-muted mt-4 border-t pt-3 text-xs leading-[1.6]">
            ผู้ที่สร้างผู้ใช้งานได้: {d.options.filter((o) => d.creators.includes(o.role)).map((o) => o.name).join(" · ")}
          </p>
        </Card>

        <div className="flex min-w-0 flex-col gap-4">
          {adding ? (
            <NewRecordForm today={new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10)} sample={sample === "1"} />
          ) : r ? (
            <>
              <Card>
                <div className="flex flex-wrap items-center gap-4">
                  <Avatar name={r.person.name} src={r.person.avatarUrl} className="size-14 text-lg" />
                  <div className="min-w-0 flex-1">
                    <p className="text-muted text-xs">เจ้าของประวัติ</p>
                    <p className="text-[18px] font-bold"><PersonName name={r.person.name} /></p>
                    <p className="text-ink-2 text-[13.5px]">{postOf(r.person.id) ? `${postOf(r.person.id)!.fullTitle} · ${postOf(r.person.id)!.unitName}` : "ยังไม่ได้ครองตำแหน่ง"}</p>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-6 gap-y-1 text-[13px]">
                    <div>
                      <dt className="text-muted text-xs">วันที่คำสั่งมีผล</dt>
                      <dd className="font-semibold">{thDate(r.appointedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted text-xs">สถานะ</dt>
                      <dd className="font-semibold">{r.person.status}</dd>
                    </div>
                  </dl>
                </div>
              </Card>

              {made ? (
                <Card className="border-lavender-300">
                  <div className="bg-ok-bg text-ok flex items-start gap-3 rounded-control px-4 py-3.5">
                    <CircleCheckBig className="mt-0.5 size-6 shrink-0" aria-hidden />
                    <div>
                      <p className="text-[17px] font-bold">สร้างผู้ใช้งานแล้ว</p>
                      <p className="text-[13.5px]">หนึ่งบัญชีสำหรับ {r.person.name} สถานะ {r.account!.statusLabel}</p>
                    </div>
                  </div>
                  {r.linked ? (
                    <p className="bg-info-bg text-primary mt-3 rounded-control px-4 py-3 text-[13.5px] font-medium">
                      พบโปรไฟล์เดิมของเลขประจำตัวประชาชนนี้ ซึ่งออกจากราชการไปแล้ว ระบบจึงผูกทะเบียนประวัติใหม่กับโปรไฟล์เดิม ประวัติการรับราชการเดิมยังอยู่ครบ และใช้บัญชีผู้ใช้งานเดิม
                    </p>
                  ) : null}
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <AccountFacts account={r.account!} />
                    <div className="border-line rounded-control border text-[13px]">
                      <p className="bg-surface-muted text-ink-2 flex flex-wrap items-center gap-2 rounded-t-control px-3 py-2 font-semibold">
                        <MailCheck className="text-primary size-4" aria-hidden />
                        แจ้งเจ้าของประวัติแล้ว{r.account!.notifiedVia ? `ทาง${r.account!.notifiedVia}` : ""}
                        <MockTag tip="ต้นแบบไม่ได้ส่งอีเมลหรือ SMS จริง">ไม่ได้ส่งจริง</MockTag>
                      </p>
                      <p className="px-3 py-2.5 leading-[1.65]">
                        เจ้าของประวัติเข้าระบบด้วยเลขประจำตัวประชาชน ยืนยันตัวตนด้วย Digital ID แล้วบันทึกข้อมูลส่วนบุคคล 9 รายการภายใน 5 วันทำการ งานนี้ขึ้นในงานของเจ้าของประวัติแล้ว
                      </p>
                    </div>
                  </div>
                  <div className="border-line mt-4 flex flex-wrap gap-2 border-t pt-4">
                    <Link href={`/records/${r.person.id}`} className={buttonClass("primary")}>
                      <FileText className="size-4" aria-hidden />
                      เปิดทะเบียนประวัติของ {r.person.name}
                    </Link>
                    {others.length ? (
                      <Link href={`/users/new?person=${others[0]!.person.id}`} className={buttonClass("outline")}>
                        <UserPlus className="size-4" aria-hidden />
                        สร้างผู้ใช้งานคนถัดไป
                      </Link>
                    ) : null}
                    <Link href="/users" className={buttonClass("outline")}>
                      <Users className="size-4" aria-hidden />
                      ดูผู้ใช้งานทั้งหมด
                    </Link>
                  </div>
                </Card>
              ) : (
                <RecordTask r={r} />
              )}
            </>
          ) : (
            <Card>
              <p className="text-ink-2 flex items-center gap-2 text-[14px] font-semibold">
                <UserPlus className="text-primary size-5" aria-hidden />
                {waiting.length ? "เลือกเจ้าของประวัติจากรายชื่อ หรือกด เจ้าของประวัติรายใหม่ เพื่อกรอกข้อมูลและสร้างผู้ใช้งาน" : "ไม่มีผู้ที่รอสร้างผู้ใช้งาน กด เจ้าของประวัติรายใหม่ เพื่อเริ่มทะเบียนประวัติใหม่"}
              </p>
              <ol className="text-muted mt-3 flex list-decimal flex-col gap-1.5 pl-5 text-[13.5px] leading-[1.65]">
                <li>ผู้จัดทำทะเบียนประวัติสร้างผู้ใช้งานให้เจ้าของประวัติ ทันทีที่มารายงานตัว</li>
                <li>ชื่อผู้ใช้งานคือเลขประจำตัวประชาชน เจ้าของประวัติเข้าระบบครั้งแรกโดยยืนยันตัวตนด้วย Digital ID</li>
                <li>เมื่อยืนยันตัวตนแล้ว เจ้าของประวัติบันทึกข้อมูลส่วนบุคคล 9 รายการภายใน 5 วันทำการ</li>
              </ol>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
