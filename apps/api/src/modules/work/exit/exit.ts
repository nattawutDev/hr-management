import { type Ask, WorkError } from "../engine"
import { type PaperCtx, longDate, shift } from "../papers/paper"

/**
 * การออกจากราชการ: what each step asks to be filled in, and the day the person leaves. The file's screens for this system
 * list the parts of whole pages (a card, a table of orders, a tab that works the rules out), which came out as boxes to
 * type in ("หน้ารายละเอียด: ข้อมูลบุคคล ขั้นตอน 8 ขั้น …"), and nothing asked for the day of leaving or the reason, though
 * the order and the record turn on them (24 Dec 2026). What is asked here is what the box's own text says is written down.
 * Pure: `exit.spec.ts`.
 */

/** The names the values are kept under. */
export const X = {
  type: "ประเภทการลาออก (ลาออกทั่วไป / ไปดำรงตำแหน่งทางการเมือง / ไปสมัครรับเลือกตั้ง)",
  day: "วันขอลาออก",
  why: "เหตุผลที่ขอลาออก",
  soon: "เหตุผลเมื่อยื่นน้อยกว่า 30 วัน",
  opinion: "ความเห็นผู้บังคับบัญชา",
  until: "ยับยั้งถึงวันที่",
  whyHold: "เหตุผลที่ยับยั้ง",
  hospital: "สถานพยาบาลที่ส่งตรวจ (โรงพยาบาลราชวิถี / โรงพยาบาลรามาธิบดี / โรงพยาบาลศิริราช)",
  agency: "หน่วยงานปลายทาง",
  abolished: "วันที่ยุบเลิกตำแหน่ง",
} as const
const PLAIN = "ลาออกทั่วไป"
/** What an officer writes down at A06 for someone who corrected their letter, or who did not. */
export const A06_WAYS = ["ยื่นหนังสือที่ระบุวันแล้ว", "ไม่แก้ไข ถือวันถัดจากวันครบ 30 วัน"]

/** How long a resignation may be withheld, once, and the notice it should be given with. */
const HOLD = 90
const NOTICE = 30

/** What each step asks; an empty list is a step that decides, signs or acknowledges and writes nothing down. */
export const EXIT_ASKS: Record<string, (string | Ask)[]> = {
  A01: [
    X.type,
    { key: X.day, label: "ขอลาออกตั้งแต่วันที่", hint: "ไม่ระบุก็ได้ จะถือวันถัดจากวันที่ครบ 30 วันนับแต่วันยื่น" },
    X.why,
    { key: X.soon, hint: "กรอกเมื่อวันที่ขอลาออกห่างจากวันนี้ไม่ถึง 30 วัน" },
    { key: "แนบเอกสารภาระผูกพัน", hint: "ทุนการศึกษา หนี้สวัสดิการ ทรัพย์สินของทางราชการ ถ้าลาออกเพราะป่วยให้แนบใบตรวจโรคด้วย" },
  ],
  A04: [{ key: "วันที่รับหนังสือ", today: true }],
  A05: [],
  A06: [{ key: X.day, label: "ขอลาออกตั้งแต่วันที่", hint: "ถ้าไม่แก้ไข จะถือวันถัดจากวันที่ครบ 30 วันนับแต่วันยื่น" }],
  A07: [X.opinion],
  A08: ["ความเห็นเจ้าหน้าที่"],
  A09: [],
  A10: [
    { key: X.until, hint: `ไม่เกิน ${HOLD} วันนับแต่วันขอลาออก และสั่งได้ครั้งเดียว`, required: true },
    { key: X.whyHold, hint: "ต้องเป็นประโยชน์แก่ราชการ จะอ้างเรื่องหนี้ ทุน หรือวินัยไม่ได้", required: true },
  ],
  A11: [],
  A13: [],
  A14: [],
  A15: [],
  B05: [{ key: "จำนวนวันลาป่วยในปีงบประมาณนี้ (วันทำการ)" }, "แนบใบลาและใบรับรองแพทย์"],
  B06: [],
  B07: [],
  B08: [],
  B09: [X.hospital],
  B11: [],
  B12: [{ key: "วันที่เริ่มพักรักษาตัว", hint: "ให้ได้ไม่เกิน 60 วันทำการ", today: true }],
  B13: [],
  B15: [],
  B16: [{ key: "วันกลับมาปฏิบัติราชการ", today: true }],
  B17: [],
  C02: [{ key: "วันที่แจ้งผล", today: true }, "รายละเอียดที่ต้องพัฒนาปรับปรุง"],
  C03: [{ key: "เหตุผลที่คัดค้าน", label: "คำคัดค้าน (ถ้ามี)", hint: "กรอกเมื่อเห็นว่าผลการประเมินไม่เป็นธรรม" }],
  C04: [{ key: "เป้าหมายที่ต้องทำให้ได้", kind: "long", hint: "ในระดับที่ทางราชการพอใจ" }],
  C05: [],
  C06: [{ key: "ชื่อพยาน", hint: "ข้าราชการพลเรือนสามัญอย่างน้อย 1 คน" }],
  C08: [{ key: "คะแนนผลการประเมินตามคำมั่น", hint: "คะแนนเต็ม 100" }],
  C09: [],
  C11: ["สรุปผลการประเมิน"],
  C12: [],
  C13: [],
  C14: [{ key: "วันที่ประชุม อ.ก.พ. กระทรวง", today: true }],
  C15: [],
  C16: ["รายละเอียดการปฏิบัติตามมติ"],
  C17: [{ key: "วันที่แจ้งให้ทราบ", today: true }],
  D02: [X.agency, { key: "ประเภทหน่วยงาน", hint: "หนึ่งใน 6 ประเภทที่กฎกำหนด" }, { key: "วันที่จัดตั้งหน่วยงาน", hint: "ต้องไม่เกิน 5 ปี" }],
  D03: [],
  D07: ["เหตุผลที่ขอยกเว้น"],
  D09: [X.opinion],
  D10: [],
  D11: [],
  E04: [X.abolished],
  E05: [],
  E06: ["ตำแหน่งหรือหน่วยงานที่ขอย้ายหรือโอนไป"],
  E07: ["ความเห็นผลการปฏิบัติงานและคุณลักษณะ"],
  E10: [],
  F01: [],
  F02: [{ key: "วันที่แจ้งคำสั่งให้ทราบ", today: true }],
  F03: [],
  F05: [{ key: "รายละเอียดสิ่งของที่ส่งมอบ", hint: "เช่น บัตรประจำตัว กุญแจ คอมพิวเตอร์ เอกสารราชการในความครอบครอง" }],
  F06: ["ผลการรับมอบ (ครบถ้วน / ยังไม่ครบ)"],
  F07: [],
  F12: ["ผลการส่งข้อมูล (สำเร็จทุกระบบ / ส่งซ้ำแล้วสำเร็จ)"],
}

const isDay = (v: string | undefined): v is string => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "")

/** The day a resignation asks to leave on: the one written, else the day after the thirtieth from its sending (A06). */
export const askedDay = (values: Record<string, string>, sent: string): string => (isDay(values[X.day]) ? values[X.day]! : shift(sent, NOTICE + 1))

/**
 * The day the person leaves, as the order, the record and the matter's page all say it: a resignation on the day asked,
 * or the day after it was withheld to (A10, A12); any other way the day after the order is signed (F01).
 */
export function exitDay(c: Pick<PaperCtx, "kind" | "values" | "day" | "passed">): string {
  if (c.kind !== "resign") return shift(c.day("F01"), 1)
  const until = c.values[X.until]
  return c.passed("A10") && isDay(until) ? shift(until, 1) : askedDay(c.values, c.day("A01"))
}
/** Withheld to its last day, a resignation takes effect by law: what is signed at A13 tells the day, it does not allow it. */
export const byLaw = (c: Pick<PaperCtx, "kind" | "passed">): boolean => c.kind === "resign" && c.passed("A10")

/** What the rules refuse as a step is sent: a day already gone, short notice with no reason, a hold past ninety days. */
export function exitProblem(box: string, sent: Record<string, string>, before: { values: Record<string, string>; sentAt?: string }, today: string): WorkError | null {
  const day = sent[X.day]
  // what was written and the day must say the same thing, for the order takes its day from here
  const told = box === "A06" ? A06_WAYS.indexOf(sent["ผลการแจ้ง"] ?? "") : -1
  if (told === 0 && !isDay(day)) return new WorkError("exit_day", "ระบุวันขอลาออกตามหนังสือที่แก้ไขแล้ว")
  if (told === 1 && isDay(day)) return new WorkError("exit_day", `เลือก "${A06_WAYS[1]}" แล้ว ให้เว้นวันขอลาออกไว้`)
  if (box === "A01" || box === "A06") {
    if (!isDay(day)) return null
    if (day <= today) return new WorkError("exit_day", "วันที่ขอลาออกต้องอยู่หลังวันนี้")
    if (box === "A01" && day < shift(today, NOTICE) && !sent[X.soon]?.trim()) return new WorkError("exit_notice", `ยื่นล่วงหน้าน้อยกว่า ${NOTICE} วัน ต้องระบุเหตุผลและความจำเป็น`)
  }
  if (box === "A10") {
    const from = askedDay(before.values, before.sentAt ?? today)
    const last = shift(from, HOLD)
    const until = sent[X.until]
    if (!isDay(until)) return new WorkError("hold_day", "ระบุว่ายับยั้งถึงวันที่เท่าใด")
    if (until < from || until > last) return new WorkError("hold_limit", `ยับยั้งได้ตั้งแต่วันที่ ${longDate(from)} ถึงไม่เกินวันที่ ${longDate(last)} (${HOLD} วัน)`)
    if (!sent[X.whyHold]?.trim()) return new WorkError("hold_reason", "ระบุเหตุผลที่ยับยั้ง")
  }
  return null
}

/** Why a resignation is made, as its letter opens: "" for the usual one. */
export const purposeOf = (values: Record<string, string>): string => {
  const type = values[X.type]
  return !type || type === PLAIN ? "" : `เพื่อ${type}`
}

/** [mock] What the seeded pieces of work wrote down as they began. */
export function exitSample(kind: string, box: string, day: string): Record<string, string> {
  switch (`${kind}/${box}`) {
    case "resign/A01":
      return { [X.type]: PLAIN, [X.day]: shift(day, 45), [X.why]: "จะไปประกอบอาชีพส่วนตัว" }
    case "sick/B05":
      return { "จำนวนวันลาป่วยในปีงบประมาณนี้ (วันทำการ)": "126", แนบใบลาและใบรับรองแพทย์: "ใบลาป่วยและใบรับรองแพทย์.pdf" }
    case "perf/C02":
      return { วันที่แจ้งผล: day, รายละเอียดที่ต้องพัฒนาปรับปรุง: "ส่งงานล่าช้ากว่ากำหนดเป็นประจำ และงานที่ส่งต้องแก้ไขหลายครั้ง" }
    case "second/D02":
      return { [X.agency]: "สำนักงานคณะกรรมการกำกับหลักทรัพย์และตลาดหลักทรัพย์", ประเภทหน่วยงาน: "หน่วยงานอื่นของรัฐ", วันที่จัดตั้งหน่วยงาน: shift(day, -700) }
  }
  return {}
}
