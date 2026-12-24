import type { WorkDetailDto } from "@mofhr/contracts"
import { CircleCheckBig, X } from "lucide-react"
import Link from "next/link"
import { LinkButton, buttonClass } from "@/shared/ui/button"
import { Dock } from "@/shared/ui/dock"

/**
 * What pressing a step's button did, as the toast that stays at the foot (`Dock`): saved, and whom the work went to (the
 * lead, 22 Dec 2026, of การดำเนินการทางวินัย: "กดแล้วไม่แจ้งเตือนถึงผู้เกี่ยวข้อง"). Until then the message sat in the step's
 * card, which leaves the page together with the step. Put it last on the page.
 */
export function SentDock({ w }: { w: WorkDetailDto }) {
  const here = `/work/${w.system}/${w.no}`
  const next = w.waiting.filter((x) => x.mine)
  const others = w.waiting.filter((x) => !x.mine)
  return (
    <Dock
      key={w.log.length}
      visual={<CircleCheckBig className="size-6 shrink-0" aria-hidden />}
      title={w.status === "done" ? "บันทึกแล้ว เรื่องนี้เสร็จสิ้น" : others.length ? "บันทึกแล้ว และแจ้งผู้รับผิดชอบขั้นต่อไปแล้ว" : "บันทึกแล้ว ขั้นต่อไปเป็นของคุณ"}
      note={
        w.status === "done" ? (
          (w.outcome?.title ?? w.ended)
        ) : (
          <>
            {others.map((x) => (
              <span key={x.box} className="block">
                แจ้ง{x.to ?? x.laneName}: {x.title}
              </span>
            ))}
            {next.map((x) => (
              <span key={x.box} className="block">
                {others.length ? "รอคุณ: " : ""}
                {x.title}
              </span>
            ))}
          </>
        )
      }
    >
      <LinkButton href="/tasks" variant="inverse-outline">
        งานของฉัน
      </LinkButton>
      <Link href={here} replace scroll={false} aria-label="ปิดข้อความนี้" data-tip="ปิดข้อความนี้" className={buttonClass("inverse-quiet", "md", "px-2.5!")}>
        <X className="size-4" aria-hidden />
      </Link>
    </Dock>
  )
}
