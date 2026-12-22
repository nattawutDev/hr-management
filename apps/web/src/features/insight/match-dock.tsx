import type { MatchCandidateDto, MatchPersonDto, PositionDto } from "@mofhr/contracts"
import { Avatar } from "@/shared/ui/avatar"
import { Dock } from "@/shared/ui/dock"
import { SubmitButton } from "@/shared/ui/submit-button"
import { importNomination, replyNomination, withdrawNomination } from "./actions"
import { ImportButton } from "./match-import"
import { NOMINATION, consentFrom, importBlock, isLive } from "./match-ui"

/** Put the person in view forward for the post, or follow them when they already are (01b, and 01c before the request). */
export function ConfirmDock({ position, c, block }: { position: PositionDto; c: MatchCandidateDto; block: string | null }) {
  const n = c.nomination
  const note = isLive(n?.status)
    ? NOMINATION[n!.status].label
    : (block ?? (n?.status === "declined" ? `${consentFrom(c)}ไม่ยินยอม เสนอชื่อใหม่ได้ หรือเลือกคนอื่นจากรายชื่อ` : `ขั้นต่อไป: ยืนยันตำแหน่ง${position.fullTitle} ระบบจะส่งคำขอความยินยอมถึง${consentFrom(c)}`))
  return (
    <Dock key={`${c.key}-${n?.status ?? "new"}`} visual={<Avatar name={c.name} src={c.avatarUrl} className="size-10 text-sm" />} title={c.name} note={note}>
      <ImportButton position={position} c={c} block={block} variant="inverse" />
    </Dock>
  )
}

/**
 * What waits on this person's nomination (01c): the home agency's answer, then the post. Until 22 Dec 2026 these
 * buttons sat at the foot of the status card, below the fold; the card now only tells where things stand.
 */
export function StatusDock({ p }: { p: MatchPersonDto }) {
  const c = p.candidate
  const n = c.nomination
  if (!p.canNominate || n?.status === "imported") return null
  if (!n || !isLive(n.status)) return <ConfirmDock position={p.position} c={c} block={importBlock(p, c)} />
  const face = <Avatar name={c.name} src={c.avatarUrl} className="size-10 text-sm" />
  const withdraw = (
    <form action={withdrawNomination.bind(null, n.id)}>
      <SubmitButton variant="inverse-quiet" pendingLabel="กำลังยกเลิก…">
        ยกเลิกคำขอ
      </SubmitButton>
    </form>
  )
  if (n.status === "consent")
    return (
      <Dock key="consent" visual={face} title={`รอความยินยอมจาก${consentFrom(c)}`} note={`${c.name} · ระบบจริงจะรับคำตอบผ่าน Integration Hub ต้นแบบให้ตอบแทนที่นี่`}>
        {withdraw}
        <form action={replyNomination.bind(null, n.id, false)}>
          <SubmitButton variant="inverse-outline">ไม่ยินยอม</SubmitButton>
        </form>
        <form action={replyNomination.bind(null, n.id, true)}>
          <SubmitButton variant="inverse">ต้นสังกัดยินยอม</SubmitButton>
        </form>
      </Dock>
    )
  return (
    <Dock
      key="approved"
      visual={face}
      title={`ต้นสังกัดยินยอมแล้ว ยืนยันให้ ${c.name} ดำรงตำแหน่งนี้`}
      note={c.inOrg ? `ตำแหน่งเดิมที่${c.unitName}จะกลายเป็นตำแหน่งว่าง และบันทึกการย้ายในทะเบียนประวัติ` : `ระบบสร้างทะเบียนประวัติรับโอนจาก${c.deptName} (ข้อมูลจำลอง)`}
    >
      {withdraw}
      <form action={importNomination.bind(null, n.id)}>
        <SubmitButton variant="inverse" pendingLabel="กำลังยืนยัน…">
          ยืนยันตำแหน่ง
        </SubmitButton>
      </form>
    </Dock>
  )
}
