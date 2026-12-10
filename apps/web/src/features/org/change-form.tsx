"use client"

import { ORG_CHANGE_KINDS, type OrgChangeFormDto, type OrgChangeInput, type OrgChangeKind } from "@mofhr/contracts"
import { ArrowRight, Send } from "lucide-react"
import { useMemo, useState, useTransition } from "react"
import { cn } from "@/shared/lib/cn"
import { Button } from "@/shared/ui/button"
import { createChange } from "./actions"

const INPUT = "border-line-strong bg-surface focus:border-accent focus:ring-selected h-10 w-full min-w-0 rounded-control border px-3 text-sm outline-none transition-shadow focus:ring-4 disabled:bg-surface-muted disabled:text-muted"
const KINDS = ORG_CHANGE_KINDS.filter((k) => k.key !== "restructure") as { key: Exclude<OrgChangeKind, "restructure">; label: string; hint: string }[]
const LADDERS = [
  ["ปฏิบัติการ", "ชำนาญการ", "ชำนาญการพิเศษ", "เชี่ยวชาญ", "ทรงคุณวุฒิ"],
  ["ปฏิบัติงาน", "ชำนาญงาน", "อาวุโส", "ทักษะพิเศษ"],
]
const written = (title: string, level: string): string => (/^(ปฏิบัติ|ชำนาญ|เชี่ยวชาญ|ทรงคุณวุฒิ|อาวุโส|ทักษะพิเศษ)/.test(level) ? `${title}${level}` : title)

/**
 * The unit's request to change one of its posts (the SA's M2B boxes 01–02): which post, what it should become, and
 * why. The right-hand side shows the post before and after, so the unit sees what it is asking for.
 */
export function ChangeForm({ form, preset }: { form: OrgChangeFormDto; preset: string | null }) {
  const open = useMemo(() => form.posts.filter((p) => !p.blocked), [form.posts])
  const [no, setNo] = useState(() => (preset && open.some((p) => p.position.no === preset) ? preset : ""))
  const [kind, setKind] = useState<Exclude<OrgChangeKind, "restructure">>("improve")
  const [toLevel, setToLevel] = useState("")
  const [toTitle, setToTitle] = useState("")
  const [toUnitId, setToUnitId] = useState("")
  const [reason, setReason] = useState("")
  const [duty, setDuty] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, start] = useTransition()

  const post = form.posts.find((p) => p.position.no === no)?.position ?? null
  const presetBlocked = preset ? (form.posts.find((p) => p.position.no === preset)?.blocked ?? null) : null
  const ladder = post ? (LADDERS.find((l) => l.includes(post.level)) ?? []) : []
  const groups = useMemo(() => [...Map.groupBy(open, (p) => p.position.unitName)], [open])
  const after = post
    ? {
        title: kind === "retitle" && toTitle.trim() ? toTitle.trim() : post.title,
        level: kind === "improve" && toLevel ? toLevel : post.level,
        unitName: kind === "move" && toUnitId ? (form.units.find((u) => u.id === toUnitId)?.name ?? post.unitName) : post.unitName,
      }
    : null
  const changed = post && after && (after.title !== post.title || after.level !== post.level || after.unitName !== post.unitName)

  const send = (): void => {
    if (!post) return setError("เลือกตำแหน่งที่จะขอเปลี่ยน")
    if (!changed) return setError("ระบุสิ่งที่ขอเปลี่ยน ตำแหน่งที่ขอยังเหมือนตำแหน่งเดิม")
    if (reason.trim().length < 10) return setError("อธิบายเหตุผลความจำเป็นอย่างน้อย 10 ตัวอักษร")
    setError(null)
    const input: OrgChangeInput = { kind, positionNo: post.no, reason, duty, ...(kind === "improve" ? { toLevel } : kind === "retitle" ? { toTitle } : { toUnitId }) }
    start(async () => {
      const done = await createChange(input)
      if (done && "error" in done) setError(done.error)
    })
  }

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-5">
        {presetBlocked ? <p className="bg-sand text-warn rounded-control px-4 py-3 text-[13px] font-medium">ตำแหน่งเลขที่ {preset} ขอเปลี่ยนไม่ได้ในตอนนี้: {presetBlocked}</p> : null}
        <label className="flex flex-col gap-1.5 text-[13px]">
          <span className="font-semibold">1. ตำแหน่งที่ขอเปลี่ยน</span>
          <select value={no} onChange={(e) => { setNo(e.target.value); setToLevel(""); setError(null) }} className={INPUT}>
            <option value="">เลือกตำแหน่ง</option>
            {groups.map(([unit, list]) => (
              <optgroup key={unit} label={unit}>
                {list.map(({ position: p }) => (
                  <option key={p.no} value={p.no}>
                    เลขที่ {p.no} · {p.fullTitle} · {p.occupant ? p.occupant.name : "ว่าง"}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <span className="text-muted text-xs">แสดงเฉพาะตำแหน่งที่ขอเปลี่ยนได้: ไม่มีการสรรหาเปิดอยู่ และไม่มีคำขออื่นค้างอยู่ ({open.length} จาก {form.posts.length} ตำแหน่ง)</span>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-semibold">2. ต้องการเปลี่ยนอะไร</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {KINDS.map((k) => (
              <label key={k.key} className={cn("border-line flex cursor-pointer flex-col gap-0.5 rounded-control border p-3 text-[13px] transition-colors", kind === k.key ? "border-primary bg-selected/60" : "hover:bg-surface-muted")}>
                <span className="flex items-center gap-2 font-semibold">
                  <input type="radio" name="kind" checked={kind === k.key} onChange={() => { setKind(k.key); setError(null) }} />
                  {k.label}
                </span>
                <span className="text-muted text-xs leading-[1.5]">{k.hint}</span>
              </label>
            ))}
          </div>
          {kind === "improve" ? (
            <label className="mt-1 flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 text-xs font-medium">ระดับที่ขอ</span>
              <select value={toLevel} onChange={(e) => setToLevel(e.target.value)} disabled={!post} className={cn(INPUT, "sm:max-w-xs")}>
                <option value="">{post ? "เลือกระดับ" : "เลือกตำแหน่งก่อน"}</option>
                {ladder.filter((l) => l !== post?.level).map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
          ) : kind === "retitle" ? (
            <label className="mt-1 flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 text-xs font-medium">ชื่อตำแหน่งในสายงานที่ขอเปลี่ยนเป็น</span>
              <input list="change-titles" value={toTitle} onChange={(e) => setToTitle(e.target.value)} disabled={!post} placeholder="เช่น นักจัดการงานทั่วไป" className={cn(INPUT, "sm:max-w-md")} />
              <datalist id="change-titles">
                {form.titles.filter((t) => t !== post?.title).map((t) => (
                  <option key={t} value={t} />
                ))}
              </datalist>
            </label>
          ) : (
            <label className="mt-1 flex flex-col gap-1 text-[13px]">
              <span className="text-ink-2 text-xs font-medium">ย้ายตำแหน่งไปสังกัด</span>
              <select value={toUnitId} onChange={(e) => setToUnitId(e.target.value)} disabled={!post} className={cn(INPUT, "sm:max-w-md")}>
                <option value="">{post ? "เลือกหน่วยงาน" : "เลือกตำแหน่งก่อน"}</option>
                {form.units.filter((u) => u.id !== post?.unitId).map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </fieldset>

        <label className="flex flex-col gap-1.5 text-[13px]">
          <span className="font-semibold">3. เหตุผลความจำเป็น</span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={600} placeholder="เช่น ภารกิจเปลี่ยน ปริมาณงานเพิ่มขึ้น หรือได้รับอัตราใหม่" className="border-line-strong bg-surface focus:border-accent focus:ring-selected w-full rounded-control border px-3 py-2 text-sm outline-none transition-shadow focus:ring-4" />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px]">
          <span className="font-semibold">
            4. สรุปแบบบรรยายลักษณะงานของตำแหน่งที่ขอ <span className="text-muted font-normal">(ถ้ามี)</span>
          </span>
          <textarea value={duty} onChange={(e) => setDuty(e.target.value)} rows={3} maxLength={600} placeholder="หน้าที่ความรับผิดชอบหลักของตำแหน่งหลังเปลี่ยน" className="border-line-strong bg-surface focus:border-accent focus:ring-selected w-full rounded-control border px-3 py-2 text-sm outline-none transition-shadow focus:ring-4" />
          <span className="text-muted text-xs">ในระบบจริงแนบแบบบรรยายลักษณะงานและบันทึกเสนอ อ.ก.พ. กระทรวง เป็นไฟล์</span>
        </label>

        <div className="border-line flex flex-wrap items-center gap-3 border-t pt-4">
          <Button onClick={send} disabled={sending || !form.canCreate}>
            <Send className="size-4" aria-hidden />
            {sending ? "กำลังส่ง…" : "ส่งคำขอให้ส่วนบริหารอัตรากำลัง"}
          </Button>
          {error ? (
            <span role="alert" className="text-danger text-[13px] font-medium">
              {error}
            </span>
          ) : !form.canCreate ? (
            <span className="text-muted text-[13px]">บทบาทนี้ดูแบบคำขอได้ แต่ส่งไม่ได้ ผู้ส่งคือหน่วยงานเจ้าของตำแหน่ง (กอง / สำนัก)</span>
          ) : (
            <span className="text-muted text-[13px]">เมื่อส่งแล้ว ตำแหน่งนี้จะเปิดสรรหาไม่ได้จนกว่าจะมีมติ</span>
          )}
        </div>
      </div>

      <aside className="bg-surface-muted/70 border-line rounded-card flex flex-col gap-3 border p-4 xl:sticky xl:top-[88px]">
        <h3 className="text-[14px] font-semibold">ตำแหน่งก่อนและหลังเปลี่ยน</h3>
        {post && after ? (
          <div className="flex flex-col gap-2 text-[13.5px]">
            <div className="bg-surface border-line rounded-control border p-3">
              <p className="text-muted text-xs">ปัจจุบัน · เลขที่ {post.no}</p>
              <p className="font-semibold">{post.fullTitle}</p>
              <p className="text-ink-2">{post.unitName}</p>
              <p className="text-muted mt-1 text-xs">{post.occupant ? `ผู้ครอง: ${post.occupant.name}` : "ตำแหน่งว่าง"}</p>
            </div>
            <ArrowRight className="text-primary mx-auto size-5 rotate-90" aria-hidden />
            <div className={cn("rounded-control border p-3", changed ? "bg-info-bg border-lavender-300" : "bg-surface border-line")}>
              <p className="text-muted text-xs">ที่ขอ</p>
              <p className="font-semibold">{written(after.title, after.level)}</p>
              <p className="text-ink-2">{after.unitName}</p>
              {changed ? null : <p className="text-muted mt-1 text-xs">ยังไม่ได้ระบุสิ่งที่ขอเปลี่ยน</p>}
            </div>
          </div>
        ) : (
          <p className="text-muted text-[13px]">เลือกตำแหน่ง แล้วระบุสิ่งที่ขอเปลี่ยน ระบบจะแสดงตำแหน่งก่อนและหลังให้ตรวจ</p>
        )}
        <ol className="text-muted border-line mt-1 flex flex-col gap-1 border-t pt-3 text-xs leading-[1.6]">
          <li>1. หน่วยงานที่ขอ จัดทำคำขอ (หน้านี้)</li>
          <li>2. ส่วนบริหารอัตรากำลัง ตรวจและประเมินค่างาน</li>
          <li>3. อ.ก.พ. กระทรวง พิจารณาและมีมติ</li>
          <li>4. แจ้งมติ ปรับผัง และส่งสำเนาให้หน่วยงานกลาง</li>
        </ol>
      </aside>
    </div>
  )
}
