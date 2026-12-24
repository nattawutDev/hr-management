"use client"

// MFA shows a unit's people in a list under the chart (connect-explorer / org-results); this is HR's version: the
// selected unit's own positions, each one a filled seat (the occupant) or a vacant slot that says where it stands —
// ready to recruit, being recruited, or not open yet — with the next thing to do right on the row.

import { type PositionDto, type RoleKey, type UnitDto, holdLabel } from "@mofhr/contracts"
import { ChevronRight, GitCompareArrows, Lock, Replace } from "lucide-react"
import Link from "next/link"
import { can, mayOpen } from "@/features/shell/role-views"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { buttonClass } from "@/shared/ui/button"
import { PersonName } from "@/shared/ui/person-name"
import { Pill, statusTone } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { fundPost } from "./actions"
import { VACANCY_TONE } from "./vacancy"

const MAY_START: RoleKey[] = ["div", "hr"]
/** The unit asks for a change of its post (M2B box 02); สบค. records that a post has its budget (A03's lane). */
const MAY_REQUEST: RoleKey[] = ["div"]
const MAY_FUND: RoleKey[] = ["hr"]
const LINK = "text-primary font-medium underline-offset-2 hover:underline"

/** One figure of the unit's summary: what it counts, the number, and a line under it. */
function Figure({ label, value, note, tip }: { label: string; value: string | number; note?: string; tip: string }) {
  return (
    <div className="bg-surface-muted/70 rounded-control flex max-w-[220px] min-w-[104px] flex-1 flex-col px-3 py-2" data-tip={tip}>
      <span className="text-muted text-xs">{label}</span>
      <span className="text-[19px] leading-tight font-semibold tabular-nums">{value}</span>
      {note ? <span className="text-muted text-[12px]">{note}</span> : null}
    </div>
  )
}

/** `below` are the units under this one that hold vacant posts, each a button to its own panel. */
export function UnitPanel({ unit, kids = 0, role, canMatch = false, past = false, below = [], onOpenUnit }: { unit: UnitDto; kids?: number; role: RoleKey; canMatch?: boolean; past?: boolean; below?: { id: string; name: string; vacant: number }[]; onOpenUnit?: (id: string) => void }) {
  const s = unit.staff
  return (
    <section aria-label={`ตำแหน่งใน ${unit.name}`} id="org-unit-panel" className="scroll-mt-20">
      <p className="text-muted text-xs font-semibold">หน่วยงานที่เลือก</p>
      <h3 className="text-[17px]">{unit.name}</h3>
      {/* what the card on the chart no longer carries: the establishment of the unit, by kind of staff */}
      <div className="mt-2 flex flex-wrap gap-2">
        <Figure label="ข้าราชการ" value={`${unit.filled}/${unit.total}`} note={unit.vacant ? `ว่าง ${unit.vacant} ตำแหน่ง` : "ครบทุกตำแหน่ง"} tip={`ข้าราชการ: ครองอยู่ ${unit.filled} จากกรอบ ${unit.total} ตำแหน่ง รวมหน่วยงานใต้สังกัด`} />
        {s ? (
          <>
            <Figure label="พนักงานราชการ" value={s.emp} tip="จำนวนตามแผนภูมิโครงสร้างและอัตรากำลังของ สป.กค. ระบบยังไม่มีข้อมูลรายคน" />
            <Figure label="ลูกจ้างประจำ" value={s.perm} tip="จำนวนตามแผนภูมิโครงสร้างและอัตรากำลังของ สป.กค. ระบบยังไม่มีข้อมูลรายคน" />
            <Figure label="ลูกจ้างชั่วคราว" value={s.temp} tip="จำนวนตามแผนภูมิโครงสร้างและอัตรากำลังของ สป.กค. ระบบยังไม่มีข้อมูลรายคน" />
          </>
        ) : null}
        {kids ? <Figure label="หน่วยงานย่อย" value={kids} tip="จำนวนหน่วยงานที่อยู่ใต้หน่วยงานนี้โดยตรง" /> : null}
      </div>
      {below.length && onOpenUnit ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-ink-2 text-[13px]">ตำแหน่งว่างอยู่ที่</span>
          {below.map((u) => (
            <button key={u.id} type="button" onClick={() => onOpenUnit(u.id)} className="border-line-strong bg-surface hover:border-accent hover:text-primary inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-left text-[13px] font-medium transition-colors">
              {u.name}
              <span className="bg-warn-bg text-warn rounded-full px-1.5 text-xs font-semibold tabular-nums">{u.vacant}</span>
            </button>
          ))}
        </div>
      ) : null}
      <h4 className="mt-4 text-[15px] font-semibold">
        ตำแหน่งข้าราชการของหน่วยงานนี้ <span className="text-muted font-normal">· {unit.positions.length} ตำแหน่ง</span>
      </h4>
      {unit.positions.length ? (
        <div className={cn(rowOf(role), "text-muted mt-3 hidden border-b border-line pb-1.5 text-xs font-semibold lg:grid")} aria-hidden>
          <span>เลขที่</span>
          <span>ตำแหน่ง</span>
          <span>ผู้ครองตำแหน่ง / สถานะตำแหน่งว่าง</span>
        </div>
      ) : null}
      {unit.positions.length ? (
        <ul className="divide-line divide-y max-lg:mt-2">
          {unit.positions.map((p) => (
            <PositionRow key={p.no} p={p} role={role} canMatch={canMatch} past={past} />
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-2 text-[13px]">หน่วยงานระดับนี้ไม่มีตำแหน่งของตัวเองในแผนภูมิ ตำแหน่งอยู่ที่หน่วยงานใต้ลงไป กดเลขบนการ์ดเพื่อเปิดดู</p>
      )}
    </section>
  )
}

/**
 * The columns every row of the list shares: number, post, holder or state, what can be asked for. The holder's name
 * starts on one line down the whole list (the reviewers found the names, pushed to the right edge, hard to read:
 * 10 Dec 2569). Below a laptop's width the row folds: the number beside the post, the rest under the post.
 */
const ROW = "grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 px-2"
/** The last column is for "ขอเปลี่ยนตำแหน่ง" alone, so it is there only for a role that has those requests. */
const rowOf = (role: RoleKey) => cn(ROW, can(role, "changes") ? "lg:grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1.15fr)_9.5rem]" : "lg:grid-cols-[2.25rem_minmax(0,1fr)_minmax(0,1.15fr)]")

/** One position: the holder when filled; when vacant, its state and what can be done about it now. */
function PositionRow({ p, role, canMatch, past }: { p: PositionDto; role: RoleKey; canMatch: boolean; past: boolean }) {
  const tone = p.vacancy ? VACANCY_TONE[p.vacancy] : null
  // a view of an earlier day is for reading: nothing is started from it
  const canStart = !past && MAY_START.includes(role)
  const requests = can(role, "changes")
  const canProfile = can(role, "profile")
  const work = p.heldFor ? `/work/relocate/${p.heldFor}` : p.abolishedBy?.startsWith("EX") ? `/work/exit/${p.abolishedBy}` : null
  const canRequest = !past && requests && MAY_REQUEST.includes(role) && !p.caseNo && !p.changeNo && /^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(p.level)
  return (
    <li className={cn(rowOf(role), "py-2.5", p.vacancy === "ready" && "bg-warn-bg/40 rounded-control", p.vacancy === "recruiting" && "bg-info-bg/50 rounded-control", p.vacancy === "blocked" && "bg-surface-muted/70 rounded-control")}>
      <span className="text-muted w-9 font-mono text-xs" data-tip="เลขที่ตำแหน่ง">
        {p.no}
      </span>
      <span className="min-w-0">
        {p.roleTitle ? <span className="block text-[13px] font-semibold">{p.roleTitle}</span> : null}
        <span className={cn(p.roleTitle ? "text-muted text-[13px]" : "font-medium")}>{p.fullTitle}</span>
      </span>
      {p.occupant && !canProfile ? (
        <span className="flex min-w-0 items-center gap-2.5 py-1 max-lg:col-start-2">
          <Avatar name={p.occupant.name} src={p.occupant.avatarUrl} className="size-8 shrink-0 text-xs" />
          <span className="min-w-0 font-medium">
            <PersonName name={p.occupant.name} />
          </span>
          {p.occupant.status !== "รับราชการ" ? <Pill tone={statusTone(p.occupant.status)}>{p.occupant.status}</Pill> : null}
        </span>
      ) : p.occupant ? (
        <Link href={`/people/${p.occupant.id}`} className="group hover:bg-selected -my-1 -ml-2 flex min-w-0 items-center gap-2.5 justify-self-start rounded-control px-2 py-1 transition-colors max-lg:col-start-2">
          <Avatar name={p.occupant.name} src={p.occupant.avatarUrl} className="size-8 shrink-0 text-xs" />
          <span className="group-hover:text-primary min-w-0 font-medium">
            <PersonName name={p.occupant.name} />
          </span>
          {p.occupant.status !== "รับราชการ" ? <Pill tone={statusTone(p.occupant.status)}>{p.occupant.status}</Pill> : null}
          <ChevronRight className="text-primary size-4 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
        </Link>
      ) : tone ? (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5 max-lg:col-start-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", tone.chip)} data-tip={tone.hint}>
            {p.vacancy === "blocked" ? <Lock className="size-3" aria-hidden /> : <span className={cn("size-1.5 rounded-full", tone.dot)} aria-hidden />}
            ว่าง · {tone.label}
          </span>
          {p.vacancy === "recruiting" && p.caseNo && mayOpen(role, `/recruitment/${p.caseNo}`) ? (
            <Link href={`/recruitment/${p.caseNo}`} className={LINK}>
              {holdLabel(p.caseNo)} ›
            </Link>
          ) : null}
          {p.vacancy === "blocked" ? (
            p.changeNo ? (
              requests ? (
                <Link href={`/org/changes/${p.changeNo}`} className={LINK}>
                  อยู่ระหว่างขอเปลี่ยนตำแหน่ง {p.changeNo} ›
                </Link>
              ) : (
                <span className="text-ink-2 text-[13px]">อยู่ระหว่างขอเปลี่ยนตำแหน่ง {p.changeNo}</span>
              )
            ) : work && mayOpen(role, work) ? (
              // kept for an approved move, or done away with as its holder left: the note names the matter it opens
              <Link href={work} className={LINK}>
                {p.blockNote} ›
              </Link>
            ) : work ? (
              <span className="text-ink-2 text-[13px]">{p.blockNote}</span>
            ) : p.blockKind === "abolished" ? (
              // given up by a resolution, not for want of money: no "has budget now" button, only the request behind it
              <>
                <span className="text-ink-2 text-[13px]">{p.blockNote}</span>
                {p.abolishedBy && requests ? (
                  <Link href={`/org/changes/${p.abolishedBy}`} className={LINK}>
                    ดูคำขอ {p.abolishedBy} ›
                  </Link>
                ) : null}
              </>
            ) : (
              <>
                <span className="text-ink-2 text-[13px]">{p.blockNote}</span>
                {!past && MAY_FUND.includes(role) ? (
                  <form action={fundPost.bind(null, p.no)} data-tip="บันทึกว่าตำแหน่งนี้ได้รับงบประมาณจ้างแล้ว ตำแหน่งจะกลับเป็น พร้อมสรรหา">
                    <SubmitButton variant="outline" size="sm" pendingLabel="กำลังบันทึก…">
                      มีงบประมาณแล้ว
                    </SubmitButton>
                  </form>
                ) : null}
              </>
            )
          ) : null}
          {p.vacancy === "ready" ? (
            canStart ? (
              <Link href={`/recruitment/cases/new?position=${p.no}`} className={buttonClass("primary", "sm")} data-tip={`แจ้งตำแหน่งว่างและแนบหนังสือ เพื่อเปิดงานสรรหาสำหรับตำแหน่ง ${p.no}`}>
                เริ่มสรรหา
              </Link>
            ) : past ? null : (
              <span className="text-muted cursor-help text-xs" data-tip="เริ่มสรรหาได้เฉพาะบทบาท กอง / สำนัก หรือ สบค.">
                เริ่มสรรหาได้โดย กอง / สำนัก หรือ สบค.
              </span>
            )
          ) : null}
          {canMatch && !past && p.vacancy !== "blocked" ? <MatchLink no={p.no} /> : null}
        </span>
      ) : null}
      {canRequest ? (
        <Link href={`/org/changes/new?position=${p.no}`} className="justify-self-end max-lg:col-start-2 max-lg:justify-self-start text-ink-2 hover:bg-selected hover:text-primary inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold transition-colors" data-tip="ขอปรับปรุง เกลี่ย หรือเปลี่ยนชื่อตำแหน่งนี้ เสนอ อ.ก.พ. กระทรวง">
          <Replace className="size-3.5" aria-hidden />
          ขอเปลี่ยนตำแหน่ง
        </Link>
      ) : null}
    </li>
  )
}

/** A vacant post opens the position matching on itself: who in the office or the ministry could fill it. */
function MatchLink({ no }: { no: string }) {
  return (
    <Link href={`/insight/matching?position=${no}`} className="text-primary hover:bg-selected inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[13px] font-semibold transition-colors" data-tip="ดูผู้ที่เหมาะกับตำแหน่งนี้ ใน สป.กค. และข้ามกรม พร้อมเหตุผล">
      <GitCompareArrows className="size-3.5" aria-hidden />
      หาผู้เหมาะสม
    </Link>
  )
}
