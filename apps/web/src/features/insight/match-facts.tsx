import type { MatchCandidateDto, MatchFactorKey } from "@mofhr/contracts"
import { BookOpen, Check, CircleCheck, Search, Target, TriangleAlert, X } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { Card } from "@/shared/ui/card"
import { Pill, Tag } from "@/shared/ui/pill"
import { CHECK } from "./match-ui"

type Weights = { key: MatchFactorKey; label: string; max: number; how: string }[]

/**
 * How the score is made (SANHA 01b ⑧ "องค์ประกอบคะแนน"): each side as a score out of 100 with its weight, and the
 * weighted total. Our four sides and weights; the points are the same ones the list and the rings show.
 */
export function Breakdown({ c, weights, bare }: { c: MatchCandidateDto; weights: Weights; bare?: boolean }) {
  const rows = (
    <ul className="flex flex-col gap-3">
      {c.factors.map((f) => {
        const pct = Math.round((f.points / f.max) * 100)
        const w = weights.find((x) => x.key === f.key)
        return (
          <li key={f.key} data-tip={w?.how}>
            <span className="flex items-center gap-2 text-[13px]">
              <span className="min-w-0 flex-1 leading-[1.4] font-medium">{f.label}</span>
              <span className="bg-surface-muted text-muted rounded-full px-1.5 py-px text-[12px] tabular-nums">{f.max}%</span>
              <span className="bg-surface-muted relative h-2 w-[38%] overflow-hidden rounded-full">
                <span className="bg-primary absolute inset-y-0 left-0 rounded-full" style={{ width: `${pct}%` }} />
              </span>
              <b className="w-8 text-right tabular-nums">{pct}</b>
            </span>
            <span className="text-muted block text-xs">{f.note}</span>
          </li>
        )
      })}
    </ul>
  )
  if (bare) return rows
  return (
    <Card>
      <h2 className="flex items-center gap-2 text-[16px]">
        <Target className="text-primary size-4" aria-hidden />
        องค์ประกอบคะแนนความเหมาะสม
      </h2>
      <p className="text-muted mt-0.5 mb-4 text-[13px]">คะแนนแต่ละด้าน (เต็ม 100) × น้ำหนัก แล้วรวมเป็นคะแนนเดียว</p>
      {rows}
      <p className="bg-selected text-primary mt-4 flex items-center justify-between rounded-control px-4 py-2.5 font-semibold">
        คะแนนรวมถ่วงน้ำหนัก
        <span className="text-[18px] tabular-nums">{c.score} / 100</span>
      </p>
    </Card>
  )
}

/**
 * The ก.พ. criteria (SANHA 01b ⑧): what this system can tell from its data passes or fails; what it cannot see is
 * marked for a person to check before the order. Any fail blocks the import.
 */
export function Checks({ c }: { c: MatchCandidateDto }) {
  const pass = c.checks.filter((x) => x.state === "pass").length
  const fail = c.checks.filter((x) => x.state === "fail").length
  return (
    <Card>
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[16px]">
          <CircleCheck className="text-primary size-4" aria-hidden />
          คุณสมบัติตามหลักเกณฑ์ ก.พ.
        </h2>
        <span className="flex gap-1.5">
          <Pill tone="ok">ผ่าน {pass}/{c.checks.length}</Pill>
          {fail ? <Pill tone="danger">ไม่ผ่าน {fail}</Pill> : null}
        </span>
      </header>
      <ul className="divide-line divide-y">
        {c.checks.map((x) => (
          <li key={x.label} className="flex items-start gap-3 py-2.5">
            <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", x.state === "pass" ? "bg-ok-bg text-ok" : x.state === "fail" ? "bg-danger-bg text-danger" : "bg-warn-bg text-warn")}>
              {x.state === "pass" ? <Check className="size-3.5" aria-hidden /> : x.state === "fail" ? <X className="size-3.5" aria-hidden /> : <TriangleAlert className="size-3" aria-hidden />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium">{x.label}</span>
              <span className="text-muted block text-xs">{x.note}</span>
            </span>
            <Pill tone={CHECK[x.state].tone} dot={false}>
              {CHECK[x.state].label}
            </Pill>
          </li>
        ))}
      </ul>
      <p className="text-muted mt-2 text-xs">{fail ? "มีข้อที่ไม่ผ่าน จึงยืนยันตำแหน่งนี้ไม่ได้" : "ไม่มีข้อที่ไม่ผ่าน ยืนยันตำแหน่งได้ · ข้อที่ต้องตรวจเพิ่ม ให้ตรวจก่อนออกคำสั่ง"}</p>
    </Card>
  )
}

/**
 * What to develop (SANHA 01b "แนะนำการพัฒนา", worded "ทักษะที่ควรพัฒนา" at the reviewers' request of 10 Dec 2569): the post's skills the person lacks, core first, and who in สป.กค. holds
 * each one: possible mentors, found through the talent search.
 */
export function Develop({ c, canTalent, id }: { c: MatchCandidateDto; canTalent: boolean; id?: string }) {
  return (
    <Card>
      <div id={id} className="scroll-mt-24" />
      <h2 className="mb-3 flex items-center gap-2 text-[16px]">
        <BookOpen className="text-primary size-4" aria-hidden />
        ทักษะที่ควรพัฒนา
      </h2>
      {c.develop.length ? (
        <ul className="flex flex-col gap-2.5">
          {c.develop.slice(0, 4).map((d) => (
            <li key={d.skill} className="bg-surface-muted/60 rounded-control px-4 py-3">
              <span className="flex items-center justify-between gap-2">
                <b className="text-[14px]">{d.skill}</b>
                <Tag tone={d.core ? "danger" : "warn"}>{d.core ? "ทักษะหลัก · ต้องพัฒนาเร่งด่วน" : "ทักษะเสริม · ควรพัฒนา"}</Tag>
              </span>
              <span className="text-ink-2 mt-1 block text-[13px]">{d.how}</span>
              {canTalent && d.mentors ? (
                <Link href={`/talent?scope=org&skills=${encodeURIComponent(d.skill)}`} className="text-primary mt-1.5 inline-flex items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline">
                  <Search className="size-3.5" aria-hidden />
                  มีผู้เชี่ยวชาญทักษะนี้ใน สป.กค. {d.mentors} คน · ดูรายชื่อ
                </Link>
              ) : (
                <span className="text-muted mt-1.5 block text-xs">{d.mentors ? `มีผู้เชี่ยวชาญทักษะนี้ใน สป.กค. ${d.mentors} คน` : "ยังไม่มีบุคลากรใน สป.กค. ที่มีทักษะนี้ ต้องใช้หลักสูตรภายนอก"}</span>
              )}
            </li>
          ))}
          {c.develop.length > 4 ? <li className="text-muted text-xs">และอีก {c.develop.length - 4} ทักษะ</li> : null}
        </ul>
      ) : (
        <p className="text-ok flex items-center gap-2 text-[13px] font-semibold">
          <Check className="size-4" aria-hidden />
          มีทักษะครบตามที่ตำแหน่งต้องการ
        </p>
      )}
    </Card>
  )
}
