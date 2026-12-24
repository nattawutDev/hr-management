import type { AccountListDto } from "@mofhr/contracts"
import { ChevronRight, ShieldCheck, UserPlus } from "lucide-react"
import Link from "next/link"
import { AccountsTable } from "@/features/profile/accounts-table"
import { setAccountPolicy } from "@/features/profile/actions"
import { can } from "@/features/shell/role-views"
import { api, currentRole } from "@/shared/lib/api"
import { ActionForm } from "@/shared/ui/action-form"
import { Avatar } from "@/shared/ui/avatar"
import { Card, CardHeader, StatCard } from "@/shared/ui/card"
import { PageHeader } from "@/shared/ui/page-header"
import { buttonClass } from "@/shared/ui/button"
import { PersonName } from "@/shared/ui/person-name"
import { MockTag, Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

/**
 * User accounts and who may make them. An account is made for the owner of a record as the first step of their
 * e-record (the SA's M1A box 02, the registrar's); this page says who holds that right and lets it be widened.
 */
export default async function UsersPage() {
  const [d, role] = await Promise.all([api<AccountListDto>("/profile/accounts"), currentRole()])
  const active = d.accounts.filter((a) => a.status === "active").length
  const invited = d.accounts.filter((a) => a.status === "invited").length
  return (
    <>
      <PageHeader
        crumbs={[{ label: "ตั้งค่าระบบ" }, { label: "ผู้ใช้งานและสิทธิ์" }]}
        title="ผู้ใช้งานและสิทธิ์"
        meta={
          <>
            <span>หนึ่งคน หนึ่งบัญชี บัญชีเกิดขึ้นเมื่อผู้จัดทำทะเบียนประวัติสร้างให้เจ้าของประวัติ</span>
            <MockTag tip="ต้นแบบยังไม่มีการเข้าสู่ระบบจริง บัญชีในหน้านี้แสดงว่าใครมีบัญชี ใครสร้าง และอยู่ในสถานะใด ระบบจริงเข้าใช้งานด้วยเลขประจำตัวประชาชน และยืนยันตัวตนครั้งแรกด้วย Digital ID">ยังไม่มีการเข้าสู่ระบบจริง</MockTag>
          </>
        }
        actions={
          d.canCreate ? (
            <Link href="/users/new" className={buttonClass("primary")}>
              <UserPlus className="size-4" aria-hidden />
              สร้างผู้ใช้งานให้เจ้าของประวัติ
            </Link>
          ) : null
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="ผู้ใช้งานทั้งหมด" value={d.accounts.length} caption="บัญชี" />
        <StatCard label="ใช้งานอยู่" value={active} caption="ยืนยันตัวตนแล้ว" />
        <StatCard label="รอยืนยันตัวตน" value={invited} caption="สร้างแล้ว เจ้าของยังไม่เข้าระบบ" />
        <StatCard label="ยังไม่มีผู้ใช้งาน" value={d.waiting.length} caption="รอสร้างให้เจ้าของประวัติ">
          {d.waiting.length ? <Pill tone="warn">ต้องดำเนินการ</Pill> : null}
        </StatCard>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-4">
          {d.waiting.length ? (
            <Card className="border-lavender-300">
              <CardHeader title={`รอสร้างผู้ใช้งาน ${d.waiting.length} คน`} subtitle="ผู้ที่บรรจุหรือรับโอนผ่านระบบ และยังไม่มีบัญชี กดที่ชื่อเพื่อกรอกข้อมูลและสร้างผู้ใช้งาน" />
              <ul className="divide-line flex flex-col divide-y">
                {d.waiting.map((w) => (
                  <li key={w.person.id}>
                    <Link href={d.canCreate ? `/users/new?person=${w.person.id}` : `/records/${w.person.id}`} className="group hover:bg-selected -mx-3 flex items-center gap-3 rounded-control px-3 py-2.5 transition-colors">
                      <Avatar name={w.person.name} src={w.person.avatarUrl} className="size-9 text-[13px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold"><PersonName name={w.person.name} /></span>
                        <span className="text-muted block text-xs">{w.person.status}</span>
                      </span>
                      <span className="text-primary flex items-center gap-1 text-[13px] font-semibold whitespace-nowrap">
                        <UserPlus className="size-4" aria-hidden />
                        {d.canCreate ? "สร้างผู้ใช้งาน" : "เปิดดู"}
                        <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
          <Card>
            <CardHeader title="ผู้ใช้งาน" subtitle="บัญชีของบุคลากรที่มีทะเบียนประวัติเดิมถูกนำเข้ามาพร้อมกัน บัญชีใหม่แสดงอยู่บนสุด" />
            <AccountsTable accounts={d.accounts} canOpenPeople={can(role, "profile")} />
          </Card>
        </div>

        <Card className="xl:sticky xl:top-[88px]">
          <CardHeader title="ใครสร้างผู้ใช้งานได้" subtitle="กำหนดว่าบทบาทใดสร้างผู้ใช้งานให้เจ้าของประวัติได้" />
          <ActionForm action={setAccountPolicy} className="flex flex-col gap-3">
            {d.options.map((o) => {
              const on = d.creators.includes(o.role)
              return (
                <label key={o.role} className="border-line flex items-start gap-3 rounded-control border p-3 has-[:checked]:border-lavender-300 has-[:checked]:bg-selected/50">
                  {/* a fixed right still travels with the form: a disabled box is not submitted */}
                  {o.fixed ? <input type="hidden" name="creators" value={o.role} /> : null}
                  <input type="checkbox" name="creators" value={o.role} defaultChecked={on} disabled={o.fixed || !d.canSetPolicy} className="mt-1 size-4" />
                  <span className="min-w-0 text-[13.5px]">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {o.name}
                      {o.fixed ? (
                        <Pill tone="info" dot={false}>
                          <ShieldCheck className="size-3" aria-hidden />
                          ปิดไม่ได้
                        </Pill>
                      ) : null}
                    </span>
                    <span className="text-muted block text-xs leading-[1.5]">{o.note}</span>
                  </span>
                </label>
              )
            })}
            {d.canSetPolicy ? (
              <div className="flex flex-wrap items-center gap-2">
                <SubmitButton>บันทึกสิทธิ์</SubmitButton>
                <MockTag tip="ในระบบจริง การกำหนดสิทธิ์เป็นงานของผู้ดูแลระบบ ต้นแบบให้บทบาท สบค. ทำแทน">สบค. ทำแทนผู้ดูแลระบบ</MockTag>
              </div>
            ) : (
              <p className="text-muted text-xs">บทบาทนี้ดูได้อย่างเดียว การกำหนดสิทธิ์เป็นของ ส่วนบริหารงานบุคคล (สบค.)</p>
            )}
          </ActionForm>
          <p className="text-muted border-line mt-4 border-t pt-3 text-xs leading-[1.6]">
            บทบาทอื่น (คณะกรรมการ ส่วนราชการเจ้าของบัญชี สำนักงาน ก.พ. ผู้สมัคร) สร้างผู้ใช้งานไม่ได้ และตั้งให้ได้ไม่ได้ สิทธิ์นี้ระบบตรวจทุกครั้งที่มีการสร้างผู้ใช้งาน
          </p>
        </Card>
      </div>
    </>
  )
}
