import type { AccountDto } from "@mofhr/contracts"
import { KeyRound } from "lucide-react"
import { thDate } from "@/shared/lib/format"
import { Pill } from "@/shared/ui/pill"

/**
 * An account as its owner signs in with it: the national id is the user name (ว 8/2567 คู่มือ ข้อ 1.1), shown masked;
 * the staff code is this prototype's own handle for the account.
 */
export function AccountFacts({ account }: { account: AccountDto }) {
  const facts: [string, string][] = [
    ["รหัสบัญชีในระบบนี้", account.username],
    ...(account.email ? ([["อีเมล", account.email]] as [string, string][]) : []),
    ...(account.phone ? ([["โทรศัพท์มือถือ", account.phone]] as [string, string][]) : []),
    ...(account.notifiedVia ? ([["แจ้งเจ้าของประวัติทาง", account.notifiedVia]] as [string, string][]) : []),
    ["สร้างเมื่อ", `${thDate(account.createdAt)} โดย ${account.createdByName}`],
  ]
  return (
    <div className="min-w-0 text-[13.5px]">
      <p className="text-muted text-xs">ชื่อผู้ใช้งาน (เลขประจำตัวประชาชน)</p>
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        <KeyRound className="text-primary size-4" aria-hidden />
        <span className="font-mono">{account.loginId ?? "ตามทะเบียนประวัติเดิม"}</span>
        <Pill tone={account.status === "active" ? "ok" : "warn"}>{account.statusLabel}</Pill>
      </p>
      <dl className="mt-2 flex flex-col gap-1">
        {facts.map(([label, value]) => (
          <div key={label} className="grid grid-cols-[132px_1fr] gap-x-2 text-[13px]">
            <dt className="text-muted text-xs leading-[1.7]">{label}</dt>
            <dd className={label === "รหัสบัญชีในระบบนี้" ? "font-mono font-semibold" : "min-w-0 break-words"}>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
