import { MATCH_MIN, type MatchDto, type PositionDto, holdLabel } from "@mofhr/contracts"
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { Banner } from "@/shared/ui/banner"
import { ChannelTiles } from "./match-channels"
import { NOMINATION, isListed, personHref } from "./match-ui"

/**
 * The post being filled (the SANHA guide's "ตำแหน่งเป้าหมาย", screen 01 ①): what it is, what it asks for, its
 * numbers as a strip of figures, the recommended way to fill it, and anything that holds it up. Another post is
 * picked from the row above it (`vacancy-rail.tsx`; until 22 Dec 2026 a menu behind "เปลี่ยนตำแหน่ง", which the lead
 * found old-fashioned).
 */
export function MatchTarget({ m, position, canStart }: { m: MatchDto; position: PositionDto; canStart: boolean }) {
  const fits = m.candidates.filter((c) => c.score >= 65).length
  const pick = m.channels.find((c) => c.recommended)
  return (
    <section aria-label="ตำแหน่งเป้าหมาย" className="bg-surface border-line shadow-soft rounded-card border p-5 sm:p-6">
      <div className="flex flex-wrap items-start gap-x-8 gap-y-5">
        <div className="min-w-0 flex-1 basis-[22rem]">
          <p className="text-primary text-xs font-semibold">ตำแหน่งที่กำลังจับคู่</p>
          <h2 className="mt-1 text-[22px] leading-snug font-bold">{position.fullTitle}</h2>
          <p className="text-ink-2 mt-1 text-[13.5px]">
            {position.unitName} · เลขที่ {position.no}
            {m.need ? ` · ${m.need.kind}` : ""}
          </p>
          {m.need?.core.length ? (
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <span className="text-muted mr-1 text-xs">ทักษะหลักที่ต้องการ</span>
              {m.need.core.map((k) => (
                <span key={k} className="border-primary/25 text-primary bg-surface rounded-full border px-2.5 py-0.5 text-xs font-medium">
                  {k}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <dl className="border-line bg-line grid w-full grid-cols-3 gap-px overflow-hidden rounded-card border sm:w-auto">
          {(
            [
              ["อัตราว่าง", 1, "ยืนยันได้ 1 คน"],
              [`ตรงตั้งแต่ ${MATCH_MIN}%`, m.candidates.filter(isListed).length, "เลือกได้จากรายชื่อ"],
              ["เหมาะสม 65%+", fits, "คะแนน 65 ขึ้นไป"],
            ] as const
          ).map(([label, value, note], i) => (
            <div key={label} className="bg-surface flex flex-col px-3.5 py-3 sm:min-w-[8.5rem] sm:px-5">
              <dt className="text-muted text-xs">{label}</dt>
              <dd className={cn("mt-1 text-[26px] leading-none font-bold tabular-nums", i === 2 && "text-primary")}>{value}</dd>
              <span className="text-muted mt-1.5 text-xs max-sm:hidden">{note}</span>
            </div>
          ))}
        </dl>
      </div>

      {m.active ? (
        <Banner className="mt-4">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              อยู่ระหว่างยืนยันตำแหน่ง <b>{m.active.name}</b> · {NOMINATION[m.active.status].label}
            </span>
            <Link href={`${personHref(position.no, m.active.key)}#status`} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
              ติดตามสถานะ <ArrowRight className="size-4" aria-hidden />
            </Link>
          </span>
        </Banner>
      ) : m.blocked ? (
        <Banner tone="warn" className="mt-4">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>{m.blocked} · ดูผลจับคู่ประกอบการตัดสินใจได้ แต่ยังยืนยันตำแหน่งนี้ไม่ได้</span>
            {position.caseNo ? (
              <Link href={`/recruitment/${position.caseNo}`} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                ไปที่{holdLabel(position.caseNo)} <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : null}
          </span>
        </Banner>
      ) : null}

      {pick ? (
        <details className="group bg-bg mt-5 rounded-[14px] px-4 py-3">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 text-[13px] [&::-webkit-details-marker]:hidden">
            <Sparkles className="text-primary size-4" aria-hidden />
            <span className="font-semibold">
              ช่องทางที่แนะนำ: <span className="text-primary">{pick.name}</span>
            </span>
            <span className="text-muted order-last w-full sm:order-none sm:w-auto sm:min-w-0 sm:flex-1">{pick.why}</span>
            <span className="text-primary inline-flex items-center gap-1 font-semibold">
              ดูทุกช่องทาง
              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
            </span>
          </summary>
          <div className="pt-4 pb-1">
            <ChannelTiles channels={m.channels} position={position} canStart={canStart} />
          </div>
        </details>
      ) : null}
    </section>
  )
}
