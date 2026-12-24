import { type MatchChannelDto, type MatchChannelKey, type PositionDto, holdLabel } from "@mofhr/contracts"
import { ArrowRight, ArrowRightLeft, Globe2, ListChecks } from "lucide-react"
import { startCase } from "@/features/recruitment/actions"
import { circulars } from "@/features/recruitment/channels"
import { cn } from "@/shared/lib/cn"
import { LinkButton } from "@/shared/ui/button"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"

const ICON: Record<MatchChannelKey, typeof Globe2> = { move: ArrowRightLeft, transfer: Globe2, list: ListChecks }

/**
 * The three ways to fill the post side by side, the recommended one marked, with the reason. The eligible-list
 * channel is the one the POC walks end to end, so it carries the real action: open the running case, or start one.
 */
export function ChannelTiles({ channels, position, canStart }: { channels: MatchChannelDto[]; position: PositionDto; canStart: boolean }) {
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {channels.map((c) => {
        const Icon = ICON[c.key]
        return (
          <li
            key={c.key}
            className={cn("relative flex flex-col gap-2 rounded-control border p-4", c.recommended ? "border-primary bg-selected" : "border-line bg-surface")}
            data-tip={c.rule ? `${c.name}\nอ้างอิง ${circulars(c.rule)}` : c.name}
          >
            {c.recommended ? <span className="bg-primary text-primary-fg absolute -top-2.5 right-3 rounded-full px-2 py-0.5 text-[12px] font-bold">แนะนำ</span> : null}
            <span className="flex items-center gap-2">
              <Icon className="text-primary size-4 shrink-0" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{c.name}</span>
            </span>
            {c.key === "list" ? (
              <span className="text-ink-2 text-[13px]">ใช้บัญชีผู้สอบแข่งขันได้ของหน่วยงานอื่น ระบบค้นหาบัญชีที่ใช้ได้ให้ในขั้นตอนสรรหา</span>
            ) : (
              <span>
                <span className="flex items-baseline gap-2">
                  <b className="text-[22px] leading-none tabular-nums">{c.best !== null ? `${c.best}%` : "—"}</b>
                  <span className="text-muted text-xs">คะแนนสูงสุด</span>
                </span>
                {c.bestName ? (
                  <span className="text-ink-2 mt-1 block truncate text-xs">
                    {c.bestName} · เข้าเกณฑ์เหมาะสม {c.fits} คน
                  </span>
                ) : null}
              </span>
            )}
            <span className="text-muted text-xs">{c.why}</span>
            <span className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
              {c.inFlow ? <Pill tone="ok">ทำต่อได้จนสั่งบรรจุ</Pill> : c.key === "list" ? null : <Pill tone="neutral" data-tip="ใช้ปุ่มยืนยันตำแหน่ง (คัดสรร) ด้านล่างแทนได้">ผ่านปุ่มยืนยันตำแหน่ง</Pill>}
              {c.key === "list" ? <ListAction position={position} canStart={canStart} /> : null}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function ListAction({ position, canStart }: { position: PositionDto; canStart: boolean }) {
  if (position.caseNo)
    return (
      <LinkButton href={`/recruitment/${position.caseNo}`} variant="primary" size="sm" tip={`${holdLabel(position.caseNo)} ของตำแหน่งนี้เปิดอยู่แล้ว`}>
        ไปที่{holdLabel(position.caseNo)}
        <ArrowRight className="size-4" aria-hidden />
      </LinkButton>
    )
  if (!canStart)
    return (
      <span className="text-muted cursor-help text-xs" data-tip="เริ่มสรรหาได้เฉพาะบทบาท กอง / สำนัก หรือ สบค.">
        เริ่มได้โดย กอง / สำนัก หรือ สบค.
      </span>
    )
  return (
    <form action={startCase.bind(null, position.no)} data-tip={`เปิดงานสรรหาใหม่สำหรับตำแหน่ง ${position.no}\nเริ่มจากตรวจตำแหน่งว่างและงบประมาณ`}>
      <SubmitButton size="sm" pendingLabel="กำลังเปิดงาน…">
        เริ่มสรรหาตำแหน่งนี้
      </SubmitButton>
    </form>
  )
}
