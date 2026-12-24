import type { ScholarDto, ScholarState, SpecialDto } from "@mofhr/contracts"
import { CircleCheck, Clock3, GraduationCap, Send, UserRoundCheck, Users } from "lucide-react"
import Link from "next/link"
import { ScoreRing } from "@/features/insight/score-ring"
import { cn } from "@/shared/lib/cn"
import { Avatar } from "@/shared/ui/avatar"
import { Banner } from "@/shared/ui/banner"
import { ConfirmButton } from "@/shared/ui/confirm-button"
import { PersonName } from "@/shared/ui/person-name"
import { MockTag, Tag } from "@/shared/ui/pill"
import { askSeat, placeScholar } from "./actions"
import { applicantPortrait } from "./applicant-portrait"
import { FigureCard } from "./figure-card"

const STATE: Record<ScholarState, { label: string; dot: string }> = {
  ready: { label: "พร้อมบรรจุ", dot: "bg-ok-dot" },
  busy: { label: "รอช่องทางอื่นของตำแหน่ง", dot: "bg-warn-dot" },
  "no-seat": { label: "รอกรอบอัตรา", dot: "bg-warn-dot" },
  asked: { label: "ส่งคำขออัตราแล้ว", dot: "bg-primary" },
  placed: { label: "บรรจุแล้ว", dot: "bg-ok-dot" },
}

/**
 * Government scholars who have graduated, on the SANHA guide's screen 03b: each is matched to a vacant post of the
 * unit their contract names, in the line of work their degree leads to. A free post can be filled at once; with no
 * post, the unit is told to ask for one.
 */
export function SpecialScholars({ d, canProfile }: { d: SpecialDto; canProfile: boolean }) {
  const s = d.scholarStats
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <FigureCard icon={<Users />} label="สำเร็จการศึกษาปี 2569" value={s.graduated} unit="คน" caption="ทุน ก.พ. และทุนกระทรวงการคลัง" />
        <FigureCard icon={<CircleCheck />} tone="ok" label="จับคู่ตำแหน่งได้" value={s.ready} unit="คน" caption="ตำแหน่งว่าง พร้อมบรรจุ" />
        <FigureCard icon={<Clock3 />} tone="warn" label="รอตำแหน่งหรือกรอบอัตรา" value={s.waiting} unit="คน" caption="ตำแหน่งยังไม่ว่าง หรือยังไม่มี" />
        <FigureCard icon={<UserRoundCheck />} label="บรรจุแล้ว" value={s.placed} unit="คน" caption="ผ่านหน้านี้" />
      </div>
      <Banner>หลักการจับคู่: 1) หน่วยงานตรงตามสัญญาทุน 2) สาขาที่จบตรงกับสายงานของตำแหน่ง 3) ตำแหน่งต้องว่างและไม่มีช่องทางสรรหาอื่นเดินอยู่ ถ้าไม่มีตำแหน่ง ให้แจ้งต้นสังกัดขออัตราเพิ่ม</Banner>
      <div className="grid gap-4 lg:grid-cols-2">
        {d.scholars.map((x) => (
          <ScholarCard key={x.id} x={x} canManage={d.canManage} canProfile={canProfile} />
        ))}
      </div>
      <p className="text-muted flex items-center gap-2 text-xs">
        <MockTag tip="รายชื่อนักเรียนทุน วุฒิ และสถาบันเป็นข้อมูลสมมติ ตำแหน่งที่จับคู่เป็นตำแหน่งว่างจริงของผังองค์กรสาธิต">นักเรียนทุนจำลอง</MockTag>
        รายชื่อนักเรียนทุนมาจากสำนักงาน ก.พ.
      </p>
    </div>
  )
}

function ScholarCard({ x, canManage, canProfile }: { x: ScholarDto; canManage: boolean; canProfile: boolean }) {
  const st = STATE[x.state]
  const waiting = x.state === "busy" || x.state === "no-seat" || x.state === "asked"
  return (
    <article className="bg-surface border-line shadow-soft rounded-card flex min-w-0 flex-col gap-4 border p-5">
      <header className="flex items-start justify-between gap-x-3 gap-y-2 max-sm:flex-col">
        <div className="flex min-w-0 items-center gap-3">
          {/* once placed they have a record, and its picture */}
          <Avatar name={x.name} src={x.person?.avatarUrl ?? applicantPortrait(x.id, x.name, "graduate")} className="size-12" />
          <div className="min-w-0">
            <h3 className="text-[17px] font-bold"><PersonName name={x.name} /></h3>
            <p className="mt-1 flex flex-wrap gap-1.5">
              <Tag tone="info">
                <GraduationCap className="size-3.5" aria-hidden />
                {x.fund}
              </Tag>
              <Tag>ต้นสังกัด: {x.unitName}</Tag>
            </p>
          </div>
        </div>
        <span className="text-ink-2 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold whitespace-nowrap">
          <span className={cn("size-2 rounded-full", st.dot)} aria-hidden />
          {st.label}
        </span>
      </header>

      <dl className="bg-surface-muted grid grid-cols-2 gap-x-4 gap-y-3 rounded-control px-4 py-3 text-[13px] sm:grid-cols-[1.1fr_1.6fr_0.9fr_0.7fr]">
        {[
          ["วุฒิที่ได้รับ", x.degree],
          ["สถาบัน", x.school],
          ["สำเร็จการศึกษา", x.graduated],
          ["ชดใช้ทุน", `${x.bondYears} ปี`],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-muted text-xs">{k}</dt>
            <dd className="font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      <div className={cn("mt-auto flex flex-wrap items-center gap-4 rounded-control border px-4 py-3", waiting ? "bg-sand/50 border-warn-dot/50" : "border-line")}>
        {x.match ? (
          <span data-tip={x.match.why.join("\n")} className="inline-flex cursor-help">
            <ScoreRing value={x.match.fit} size={56} label="ความเหมาะสมกับตำแหน่ง" />
          </span>
        ) : null}
        <div className="min-w-[180px] flex-1">
          <p className="text-muted text-xs">ตำแหน่งที่จับคู่ตามเงื่อนไขทุน</p>
          <p className="font-bold">{x.match ? x.match.position.fullTitle : `${x.line} (ยังไม่มีตำแหน่งว่าง)`}</p>
          <p className="text-muted text-xs">{x.match ? `${x.match.position.unitName} · เลขที่ ${x.match.position.no} · ` : ""}{x.note}</p>
        </div>
        {x.state === "ready" && x.match && canManage ? (
          <ConfirmButton action={placeScholar.bind(null, x.id)} label="บรรจุเข้าตำแหน่ง" title="บรรจุนักเรียนทุนเข้าตำแหน่ง" confirm="บรรจุเข้าตำแหน่ง" tip="สร้างทะเบียนประวัติ และให้ตำแหน่งมีผู้ครอง">
            <p>
              บรรจุ <b>{x.name}</b> ({x.fund}) เข้าตำแหน่ง <b>{x.match.position.fullTitle}</b> {x.match.position.unitName} เลขที่ {x.match.position.no}
            </p>
            <ul className="text-muted list-disc pl-5 text-xs">
              {x.match.why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <p className="text-muted text-xs">การบรรจุต้องมีคำสั่งของผู้มีอำนาจตามมาตรา 57 ผู้ได้รับการบรรจุเริ่มที่สถานะทดลองปฏิบัติหน้าที่ราชการ</p>
          </ConfirmButton>
        ) : null}
        {x.state === "no-seat" && canManage ? (
          <ConfirmButton action={askSeat.bind(null, x.id)} label={<><Send className="size-4" aria-hidden />แจ้งต้นสังกัดขออัตรา</>} title="แจ้งต้นสังกัดขออัตรา" confirm="บันทึกคำขอ" variant="outline" tip={`แจ้ง${x.unitName}ให้ขออัตรา${x.line}เพิ่ม`}>
            <p>
              แจ้ง <b>{x.unitName}</b> ว่ายังไม่มีตำแหน่ง{x.line}ที่ว่างสำหรับ <b>{x.name}</b> ซึ่งต้องบรรจุตามสัญญา{x.fund}
            </p>
            <p className="text-muted text-xs">ระบบบันทึกคำขอไว้ ไม่ได้ส่งหนังสือให้ ต้องส่งหนังสือถึงหน่วยงานเอง</p>
          </ConfirmButton>
        ) : null}
        {x.state === "asked" ? <span className="text-muted text-[13px] font-semibold">บันทึกคำขอแล้ว</span> : null}
        {x.state === "placed" && x.person && canProfile ? (
          <Link href={`/people/${x.person.id}`} className="text-primary text-[13px] font-semibold underline-offset-2 hover:underline">
            ดูโปรไฟล์ ›
          </Link>
        ) : null}
      </div>
    </article>
  )
}
