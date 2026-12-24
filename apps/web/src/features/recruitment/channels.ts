import type { ChannelKey, ExamTone, HoldRef } from "@mofhr/contracts"
import { ArrowLeftRight, Award, GitCompareArrows, ListChecks, type LucideIcon, Trophy } from "lucide-react"
import type { PageKey } from "@/features/shell/role-views"

// The five ways to fill a vacant post, as the recruitment menu shows them and by the menu's names, less the "สรรหา
// โดย" they all begin with. The split follows the SANHA guide's menu; "คัดเลือกจากบัญชี" is the SA's channel (ก), the
// only one the SA's flow draws. Where each comes from is for the team (docs/design-reference.md §8), not for the
// screen: the reviewers asked on 9 Dec 2569 that no label on a page say "SA".
export interface ChannelMeta {
  key: ChannelKey
  name: string
  href: string
  page: PageKey
  icon: LucideIcon
  blurb: string
}

export const CHANNELS: ChannelMeta[] = [
  { key: "select", name: "จับคู่ตำแหน่งว่าง", href: "/insight/matching", page: "matching", icon: GitCompareArrows, blurb: "คัดจากข้าราชการที่มีอยู่แล้ว ค้นตามสายงาน อายุ เพศ ทักษะ แล้วดูผลจับคู่กับตำแหน่ง" },
  { key: "list", name: "คัดเลือกจากบัญชี", href: "/recruitment/cases", page: "cases", icon: ListChecks, blurb: "ขอใช้บัญชีผู้สอบแข่งขันได้ของส่วนราชการอื่น ทำทีละงานตามผู้รับผิดชอบ จนสั่งบรรจุ" },
  { key: "exam", name: "สอบแข่งขัน", href: "/recruitment/exams", page: "exams", icon: Trophy, blurb: "สร้างตำแหน่งสอบแข่งขัน เปิดรับสมัคร ติดตามผู้สมัคร คะแนน และประกาศผล" },
  { key: "special", name: "คัดเลือกพิเศษ", href: "/recruitment/special", page: "special", icon: Award, blurb: "ผู้เชี่ยวชาญเฉพาะทาง และนักเรียนทุนรัฐบาล ตามเกณฑ์จำเป็น" },
  { key: "transfer", name: "รับโอน", href: "/recruitment/transfer", page: "transfer", icon: ArrowLeftRight, blurb: "รับโอนข้าราชการจากกรมอื่นในกระทรวง เพื่อเติมตำแหน่งที่ว่าง" },
]

/** The circulars a channel stands on, as the flow file gives them, less that file's own index of documents ("(D4)"). */
export const circulars = (rule: string): string => rule.replace(/\s*\(D\d[^)]*\)/g, "")

export const CHANNEL = Object.fromEntries(CHANNELS.map((c) => [c.key, c])) as Record<ChannelKey, ChannelMeta>

/** The page a hold opens on: a link is shown only to a role that may open it. */
export function refPage(ref: HoldRef, channel?: ChannelKey | null): PageKey {
  if (ref.kind === "exam") return "exams"
  if (ref.kind === "special") return "special"
  if (ref.kind === "match") return channel === "transfer" ? "transfer" : "matching"
  return "case"
}

/** Where to follow what holds a post. A nomination from the matching opens on the screen of its channel. */
export function refHref(ref: HoldRef, channel?: ChannelKey | null): string {
  if (ref.kind === "exam") return `/recruitment/exams/${ref.no}`
  if (ref.kind === "special") return ref.no.startsWith("G") ? "/recruitment/special?type=scholar" : "/recruitment/special"
  if (ref.kind === "match") return channel === "transfer" ? `/recruitment/transfer?position=${ref.no}` : `/insight/matching?position=${ref.no}`
  return `/recruitment/${ref.no}`
}

/** The dot beside an exam's status line. Kept in a plain module: server pages and client lists both read it. */
export const EXAM_DOT: Record<ExamTone, string> = { ok: "bg-ok-dot", info: "bg-primary", warn: "bg-warn-dot", neutral: "bg-faint" }
