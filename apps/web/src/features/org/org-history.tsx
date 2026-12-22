import type { OrgChartDto, OrgOrderDto } from "@mofhr/contracts"
import { FileClock, History } from "lucide-react"
import Link from "next/link"
import { cn } from "@/shared/lib/cn"
import { thDate } from "@/shared/lib/format"
import { Tag } from "@/shared/ui/pill"

/** The day before `iso`: the last day the structure stood as it did before a change took effect. */
function dayBefore(iso: string): string {
  const d = new Date(`${iso}T00:00:00.000Z`)
  d.setUTCDate(d.getUTCDate() - 1)
  return d.toISOString().slice(0, 10)
}

/**
 * Every change of the structure on record, newest first: what changed, by which resolution and order, from which day.
 * The reviewers asked for this on 9 Dec 2569: the structure changes by resolutions of the อ.ก.พ. and orders of the
 * office, each with a day it takes effect, so the system keeps the structure by period and can say which order a
 * period rests on. A change whose "before" is known exactly offers the chart as it stood until that day.
 */
export function OrgHistory({ chart, requests = false }: { chart: OrgChartDto; requests?: boolean }) {
  const { orders, basis, asOf } = chart
  return (
    <section aria-label="ประวัติการเปลี่ยนโครงสร้าง">
      <h3 className="flex items-center gap-2 text-[15px]">
        <History className="text-primary size-4" aria-hidden />
        ประวัติการเปลี่ยนโครงสร้าง <span className="text-muted font-normal">· {orders.length} ครั้ง</span>
      </h3>
      <p className="text-muted mt-1 text-xs leading-[1.6]">แต่ละช่วงของโครงสร้างเกิดจากมติ อ.ก.พ. และคำสั่ง สป.กค. ที่มีวันที่มีผล เลือกดูผังย้อนหลังได้สำหรับรายการที่รู้สภาพเดิมของตำแหน่ง</p>
      <ol className="mt-3 flex flex-col">
        {orders.map((o, i) => (
          <OrderRow key={o.no} o={o} last={i === orders.length - 1} inForce={basis?.no === o.no} future={o.effectiveAt > asOf} requests={requests} />
        ))}
      </ol>
    </section>
  )
}

function OrderRow({ o, last, inForce, future, requests }: { o: OrgOrderDto; last: boolean; inForce: boolean; future: boolean; requests: boolean }) {
  return (
    <li className="flex gap-3">
      <span className="flex w-2.5 shrink-0 flex-col items-center pt-1.5" aria-hidden>
        <span className={cn("size-2.5 shrink-0 rounded-full", inForce ? "bg-primary ring-selected ring-4" : future ? "border-line-strong border bg-transparent" : "bg-accent")} />
        {last ? null : <span className="bg-line w-0.5 flex-1" />}
      </span>
      <div className={cn("flex min-w-0 flex-1 flex-col items-start gap-1 text-[13px]", last ? "" : "pb-4")}>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <time dateTime={o.effectiveAt} className="font-semibold tabular-nums" data-tip={o.source === "chart" ? "แผนภูมิให้วันที่ของมติและของคำสั่ง ไม่ได้ให้วันที่มีผล ระบบจึงนับช่วงจากวันที่ลงคำสั่ง (หรือวันที่มีมติ เมื่อไม่ได้ระบุคำสั่ง)" : "วันที่มีผลตามที่กำหนดตอนแจ้งมติ ต้องไม่ก่อนวันที่ อ.ก.พ. กระทรวงมีมติ"}>
            {o.source === "chart" ? "ตั้งแต่" : "มีผล"} {thDate(o.effectiveAt)}
          </time>
          <Tag tone={o.source === "request" ? "accent" : "neutral"}>{o.kindLabel}</Tag>
          {inForce ? <Tag tone="info">โครงสร้างที่แสดงอยู่</Tag> : null}
          {future ? <Tag tone="warn">ยังไม่มีผล ณ วันที่ดู</Tag> : null}
        </span>
        <p className="leading-[1.55]">{o.subject}</p>
        <p className="text-muted text-xs leading-[1.6]">
          {o.resolution}
          {o.order ? (
            <>
              <br />
              {o.order}
            </>
          ) : null}
        </p>
        <p className="text-muted flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
          <span>{o.source === "request" ? `จากคำขอ ${o.no} ในระบบ` : "ตามหมายเหตุในแผนภูมิของ สป.กค."}</span>
          {o.source === "request" && requests ? (
            <Link href={`/org/changes/${o.no}`} className="text-primary font-semibold underline-offset-2 hover:underline">
              ดูคำขอ ›
            </Link>
          ) : null}
          {o.reversible ? (
            <Link href={`/org?at=${dayBefore(o.effectiveAt)}`} scroll={false} className="text-primary inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline" data-tip={`ดูผังตามที่เป็นอยู่ ณ ${thDate(dayBefore(o.effectiveAt))} ซึ่งเป็นวันสุดท้ายก่อนการเปลี่ยนแปลงนี้มีผล`}>
              <FileClock className="size-3.5" aria-hidden />
              ดูผังก่อนคำสั่งนี้
            </Link>
          ) : (
            <span data-tip="แผนภูมิบอกเพียงว่ามีการจัดโครงสร้างภายใน ไม่ได้บอกสภาพเดิมของแต่ละตำแหน่ง จึงวาดผังย้อนหลังไม่ได้">วาดผังย้อนหลังไม่ได้</span>
          )}
        </p>
      </div>
    </li>
  )
}
