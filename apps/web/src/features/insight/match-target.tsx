import { type MatchDto, type PositionDto, holdLabel } from "@mofhr/contracts"
import { ArrowRight, ChevronDown, Sparkles, Target } from "lucide-react"
import Link from "next/link"
import { Banner } from "@/shared/ui/banner"
import { Tag } from "@/shared/ui/pill"
import { ChannelTiles } from "./match-channels"
import { NOMINATION, personHref } from "./match-ui"
import { VacancyPicker } from "./vacancy-picker"

/**
 * The post being filled (the SANHA guide's "ตำแหน่งเป้าหมาย", screen 01 ①): what it is, what it asks for, its
 * numbers, the switch to another post, the recommended way to fill it, and anything that holds it up.
 */
export function MatchTarget({ m, position, canStart }: { m: MatchDto; position: PositionDto; canStart: boolean }) {
  const fits = m.candidates.filter((c) => c.score >= 65).length
  const pick = m.channels.find((c) => c.recommended)
  return (
    <section aria-label="ตำแหน่งเป้าหมาย" className="bg-surface border-line shadow-soft rounded-card border p-5">
      <div className="flex flex-wrap items-start gap-4">
        <span className="bg-primary text-primary-fg grid size-12 shrink-0 place-items-center rounded-control">
          <Target className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-muted text-xs">ตำแหน่งเป้าหมายที่กำลังจับคู่</p>
          <h2 className="text-[20px] leading-snug font-bold">{position.fullTitle}</h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Tag tone="info">{position.unitName}</Tag>
            <Tag tone="neutral">เลขที่ {position.no}</Tag>
            {m.need ? <Tag tone="neutral">{m.need.kind}</Tag> : null}
            {m.need?.core.map((k) => (
              <Tag key={k} tone="accent" data-tip="ทักษะหลักที่ตำแหน่งนี้ต้องการ">
                {k}
              </Tag>
            ))}
          </div>
        </div>
        <dl className="flex items-stretch gap-5 text-center">
          {(
            [
              ["อัตราว่าง", 1, "ตำแหน่งนี้มี 1 อัตรา นำเข้าได้ทีละ 1 คน"],
              ["ผู้เข้าเกณฑ์", m.candidates.length, "ผ่านเงื่อนไขพื้นฐานและได้คะแนน"],
              ["เหมาะสม 65%+", fits, "คะแนนตั้งแต่ 65 ขึ้นไป"],
            ] as const
          ).map(([label, value, tip]) => (
            <div key={label} data-tip={tip} className="flex min-w-[72px] flex-col-reverse">
              <dt className="text-muted mt-1 text-xs">{label}</dt>
              <dd className="text-[26px] leading-none font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <VacancyPicker vacancies={m.vacancies} at={position.no} />
      </div>

      {m.active ? (
        <Banner className="mt-4">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>
              อยู่ระหว่างนำเข้า <b>{m.active.name}</b> · {NOMINATION[m.active.status].label}
            </span>
            <Link href={`${personHref(position.no, m.active.key)}#status`} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
              ติดตามสถานะ <ArrowRight className="size-4" aria-hidden />
            </Link>
          </span>
        </Banner>
      ) : m.blocked ? (
        <Banner tone="warn" className="mt-4">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span>{m.blocked} · ดูผลจับคู่ประกอบการตัดสินใจได้ แต่ยังนำเข้าตำแหน่งนี้ไม่ได้</span>
            {position.caseNo ? (
              <Link href={`/recruitment/${position.caseNo}`} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                ไปที่{holdLabel(position.caseNo)} <ArrowRight className="size-4" aria-hidden />
              </Link>
            ) : null}
          </span>
        </Banner>
      ) : null}

      {pick ? (
        <details className="group border-line mt-4 border-t pt-3">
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
          <div className="pt-4">
            <ChannelTiles channels={m.channels} position={position} canStart={canStart} />
          </div>
        </details>
      ) : null}
    </section>
  )
}
