import type { OrgBo1Dto, OrgBo2Dto, OrgHalfYearDto, PostOnFormDto } from "@mofhr/contracts"
import type { CSSProperties, ReactNode } from "react"
import { num } from "@/shared/lib/format"
import { docDate, docText, thaiDigits } from "@/shared/lib/thai-doc"
import { Paper, PaperPage } from "@/shared/ui/paper"

// The report forms of the OCSC's ว 2/2558 (หนังสือสำนักงาน ก.พ. ที่ นร 1008/ว 2 ลงวันที่ 19 กุมภาพันธ์ 2558) as the papers
// they are, A4 landscape: แบบ บอ. 1 and แบบ บอ. 2 after เอกสารแนบ 8, and the half-yearly report of ข้อ 12.3, for which the
// circular gives no form. [mock] Made from this prototype's data; the posts, their holders and the numbers are demo data.
const cm = (n: number): string => `calc(var(--cm) * ${n})`
const gap = (n: number): CSSProperties => ({ marginTop: cm(n) })
const baht = (n: number | null): string => (n === null ? "-" : thaiDigits(num(n)))
const count = (n: number): string => thaiDigits(num(n))
const FOOT = "จัดทำจากระบบต้นแบบ MOF-HR ค่าตอบแทนเฉลี่ยตามตารางในเอกสารแนบ ๖ ของหนังสือสำนักงาน ก.พ. ที่ นร ๑๐๐๘/ว ๒ ลงวันที่ ๑๙ กุมภาพันธ์ ๒๕๕๘ หน่วยเป็นบาทต่อเดือน ตำแหน่งที่กำหนดเป็นกรอบระดับใช้ค่าของระดับสูงสุดในกรอบ ยังไม่รวมเงินเพิ่มสำหรับตำแหน่งที่มีเหตุพิเศษ"

function FormMark({ children }: { children: ReactNode }) {
  return <p className="text-right font-bold">{children}</p>
}

function PostCells({ p }: { p: PostOnFormDto | undefined }) {
  if (!p) return <td colSpan={6} />
  return (
    <>
      <td className="text-center">{thaiDigits(p.no)}</td>
      <td>{p.roleTitle || "-"}</td>
      <td>
        {p.title}
        <br />
        <span style={{ fontSize: "0.9em" }}>
          {p.unitName} · {p.note}
        </span>
      </td>
      <td className="text-center">{p.type}</td>
      <td className="text-center">
        {/* a range of levels is written on two lines, each kept whole */}
        {p.level.split("หรือ").map((part, i) => (
          <span key={part} className="block whitespace-nowrap">
            {i ? `หรือ${part}` : part}
          </span>
        ))}
      </td>
      <td className="text-right whitespace-nowrap">{baht(p.pay)}</td>
    </>
  )
}

/** แบบ บอ. 1: the posts brought to a change, what they become, and what is left of their average pay. */
export function Bo1Document({ f }: { f: OrgBo1Dto }) {
  const rows = Array.from({ length: Math.max(f.part1.length, f.part2.length) }, (_, i) => i)
  const over = f.part2Sum > f.part1Sum
  return (
    <Paper className="paper-landscape">
      <PaperPage>
        <FormMark>แบบ บอ. ๑</FormMark>
        <div className="text-center font-bold">
          <p>แบบรายงานการปรับปรุงการกำหนดตำแหน่งภายในกรอบมูลค่ารวมของตำแหน่ง</p>
          <p>
            จากผลการประชุม อ.ก.พ. {f.ministry} ครั้งที่ {f.meeting ? thaiDigits(f.meeting) : "-"} วันที่ {f.resolvedAt ? docText(docDate(f.resolvedAt, true)) : "-"}
          </p>
          <p>ส่วนราชการ {f.agency}</p>
        </div>
        {/* twelve columns on one sheet, as the form has them: small type, and widths that hold the longest word of each */}
        <table className="paper-table" style={{ ...gap(0.5), tableLayout: "fixed", fontSize: "0.72em" }}>
          <colgroup>
            {[0, 1].flatMap((part) => [6, 7.5, 12, 6.5, 10, 8].map((w, i) => <col key={`${part}-${i}`} style={{ width: `${w}%` }} />))}
          </colgroup>
          <thead>
            <tr>
              <th colSpan={6}>ส่วนที่ ๑ : ส่วนราชการ / ตำแหน่งที่นำมาปรับปรุงการกำหนดตำแหน่ง</th>
              <th colSpan={6}>ส่วนที่ ๒ : ส่วนราชการ / ตำแหน่งที่เป็นผลของการปรับปรุงการกำหนดตำแหน่ง</th>
            </tr>
            <tr>
              {[0, 1].flatMap((part) =>
                [["ตำแหน่ง", "เลขที่"], ["ชื่อตำแหน่ง", "ในการ", "บริหาร"], ["ชื่อตำแหน่ง", "ในสายงาน"], ["ประเภท", "ตำแหน่ง"], ["ระดับ", "ตำแหน่ง"], ["ค่าตอบแทน", "เฉลี่ย"]].map((lines) => (
                  <th key={`${part}-${lines.join("")}`}>
                    {lines.map((line) => (
                      <span key={line} className="block whitespace-nowrap">
                        {line}
                      </span>
                    ))}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i}>
                <PostCells p={f.part1[i]} />
                <PostCells p={f.part2[i]} />
              </tr>
            ))}
            <tr>
              <td colSpan={5}>ผลรวมของค่าตอบแทนเฉลี่ยของแต่ละตำแหน่งที่นำมาปรับปรุงการกำหนดตำแหน่ง</td>
              <td className="text-right whitespace-nowrap">{baht(f.part1Sum)}</td>
              <td colSpan={6} />
            </tr>
            <tr>
              <td colSpan={5}>บวก ค่าตอบแทนเฉลี่ยของตำแหน่งที่เหลือจากการดำเนินการครั้งที่แล้ว</td>
              <td className="text-right">-</td>
              <td colSpan={6} />
            </tr>
            <tr className="font-bold">
              <td colSpan={5}>กรอบมูลค่ารวมของตำแหน่ง (ผลรวมส่วนที่ ๑)</td>
              <td className="text-right whitespace-nowrap">{baht(f.part1Sum)}</td>
              <td colSpan={5}>ผลรวมของค่าตอบแทนเฉลี่ยของตำแหน่งที่เป็นผลของการปรับปรุงการกำหนดตำแหน่ง (ผลรวมส่วนที่ ๒)</td>
              <td className="text-right whitespace-nowrap">{baht(f.part2Sum)}</td>
            </tr>
          </tbody>
        </table>
        <div style={gap(0.5)}>
          <p className="font-bold">ส่วนที่ ๓ : สรุปค่าตอบแทนเฉลี่ยของตำแหน่งในส่วนที่เหลือยกไปใช้ในการปรับปรุงการกำหนดตำแหน่งครั้งต่อไป</p>
          <p>
            (ผลรวมส่วนที่ ๑) - (ผลรวมส่วนที่ ๒) = {baht(f.part1Sum)} - {baht(f.part2Sum)} = {over ? "-" : baht(f.remainder)} บาท
          </p>
          <p>หัก ค่าตอบแทนเฉลี่ยของตำแหน่งในส่วนที่เหลือ ซึ่ง อ.ก.พ. กระทรวงมีมติให้ส่วนราชการอื่น = - บาท</p>
          <p className="font-bold">คงเหลือ ค่าตอบแทนเฉลี่ยของตำแหน่งในส่วนที่เหลือยกไปใช้ในการดำเนินการครั้งต่อไป = {baht(f.remainder)} บาท</p>
        </div>
        <div className="paper-note" style={gap(0.5)}>
          <p>หมายเหตุ : ผลรวมของค่าตอบแทนเฉลี่ยของตำแหน่งที่เป็นผลของการปรับปรุงการกำหนดตำแหน่ง (ผลรวมส่วนที่ ๒) จะต้องไม่เกินกว่ากรอบมูลค่ารวมของตำแหน่ง (ผลรวมส่วนที่ ๑)</p>
          {f.exempt ? <p>- การกำหนดตำแหน่งครั้งนี้ไม่ต้องนำตำแหน่งว่างที่มีเงินมายุบเลิก เพราะ{docText(f.exempt)} ผลรวมส่วนที่ ๒ จึงสูงกว่าส่วนที่ ๑ ได้</p> : null}
          <p>- {FOOT}</p>
        </div>
      </PaperPage>
    </Paper>
  )
}

function StaffingTable({ f, asOf }: { f: Pick<OrgBo2Dto, "rows" | "totals">; asOf: string }) {
  return (
    <table className="paper-table" style={{ ...gap(0.3), tableLayout: "fixed", fontSize: "0.92em" }}>
      <thead>
        <tr>
          <th colSpan={2}>ประเภท / กรอบระดับตำแหน่ง</th>
          <th rowSpan={2} style={{ width: "20%" }}>
            จำนวนตำแหน่ง
            <br />
            ที่กำหนดไว้เดิม
          </th>
          <th colSpan={2}>จำนวนตำแหน่งจากผลการปรับปรุงการกำหนดตำแหน่ง {asOf}</th>
        </tr>
        <tr>
          <th style={{ width: "18%" }}>ประเภทตำแหน่ง</th>
          <th style={{ width: "26%" }}>ระดับตำแหน่ง</th>
          <th style={{ width: "18%" }}>ตำแหน่งมีเงิน</th>
          <th style={{ width: "18%" }}>ตำแหน่งมีคนครอง</th>
        </tr>
      </thead>
      <tbody>
        {f.rows.map((r) => (
          <tr key={`${r.type}-${r.level}`}>
            <td>{r.type}</td>
            <td>{r.level}</td>
            <td className="text-center">{count(r.before)}</td>
            <td className="text-center">{count(r.after)}</td>
            <td className="text-center">{count(r.occupied)}</td>
          </tr>
        ))}
        <tr className="font-bold">
          <td colSpan={2} className="text-center">
            รวม
          </td>
          <td className="text-center">{count(f.totals.before)}</td>
          <td className="text-center">{count(f.totals.after)}</td>
          <td className="text-center">{count(f.totals.occupied)}</td>
        </tr>
      </tbody>
    </table>
  )
}

function OtherStaff({ f }: { f: OrgBo2Dto }) {
  return (
    <>
      <table className="paper-table" style={{ ...gap(0.3), tableLayout: "fixed", fontSize: "0.92em" }}>
        <thead>
          <tr>
            <th rowSpan={2} style={{ width: "24%" }}>
              ประเภทเงินงบประมาณ
            </th>
            <th colSpan={2}>จำนวนพนักงานราชการ</th>
            <th rowSpan={2}>จำนวนลูกจ้างประจำ (คน)</th>
            <th rowSpan={2}>จำนวนลูกจ้างชั่วคราว (คน)</th>
          </tr>
          <tr>
            <th>กรอบตำแหน่ง (ตำแหน่ง)</th>
            <th>พนักงานราชการ (คน)</th>
          </tr>
        </thead>
        <tbody>
          {["ใช้เงินงบประมาณ", "ใช้เงินนอกงบประมาณ"].map((label) => (
            <tr key={label}>
              <td>{label}</td>
              <td className="text-center">-</td>
              <td className="text-center">-</td>
              <td className="text-center">-</td>
              <td className="text-center">-</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td className="text-center">รวม</td>
            <td className="text-center">{count(f.staff.emp)}</td>
            <td className="text-center">-</td>
            <td className="text-center">{count(f.staff.perm)}</td>
            <td className="text-center">{count(f.staff.temp)}</td>
          </tr>
        </tbody>
      </table>
    </>
  )
}

/** แบบ บอ. 2: the office's staffing as a whole, before and after a change. */
export function Bo2Document({ f }: { f: OrgBo2Dto }) {
  return (
    <Paper className="paper-landscape">
      <PaperPage>
        <FormMark>แบบ บอ. ๒</FormMark>
        <div className="text-center font-bold">
          <p>แบบรายงานอัตรากำลังในภาพรวมของส่วนราชการ</p>
          <p>ส่วนราชการ {f.agency}</p>
        </div>
        <p className="font-bold" style={gap(0.4)}>
          ส่วนที่ ๑ : ตำแหน่งข้าราชการพลเรือนสามัญ
        </p>
        <StaffingTable f={f} asOf={f.resolvedAt ? `ณ วันที่ ${docText(docDate(f.resolvedAt, true))}` : "ณ วันที่ อ.ก.พ. กระทรวงมีมติ"} />
        <p className="font-bold" style={gap(0.5)}>
          ส่วนที่ ๒ : ตำแหน่งพนักงานราชการ ลูกจ้างประจำ ลูกจ้างชั่วคราว
        </p>
        <OtherStaff f={f} />
        <div className="paper-note" style={gap(0.5)}>
          <p>
            - จำนวนตำแหน่งนับเฉพาะตำแหน่งที่มีเงิน ตำแหน่งว่างที่ไม่มีงบประมาณจ้าง {count(f.unfunded)} ตำแหน่งไม่ได้นับ ตำแหน่งที่นำมายุบเลิกนับอยู่ในจำนวนที่กำหนดไว้เดิม และไม่นับในจำนวนหลังการปรับปรุง
          </p>
          <p>- ส่วนที่ ๒ ใช้จำนวนตามแผนภูมิโครงสร้างและอัตรากำลังของ{f.agency} ซึ่งให้เฉพาะจำนวนรวม จึงยังไม่ได้แยกตามการใช้เงินงบประมาณ และไม่มีจำนวนพนักงานราชการที่ทำสัญญาจ้างแล้ว</p>
          <p>- จัดทำจากระบบต้นแบบ MOF-HR ตามแบบ บอ. ๒ ในเอกสารแนบ ๘ ของหนังสือสำนักงาน ก.พ. ที่ นร ๑๐๐๘/ว ๒ ลงวันที่ ๑๙ กุมภาพันธ์ ๒๕๕๘</p>
        </div>
      </PaperPage>
    </Paper>
  )
}

/** The half-yearly report of the definitions of posts to the OCSC (ว 2/2558 ข้อ 12.3; M2B box 13). */
export function HalfYearDocument({ f }: { f: OrgHalfYearDto }) {
  const r = f.round
  return (
    <Paper className="paper-landscape">
      <PaperPage>
        <div className="text-center font-bold">
          <p>รายงานผลการกำหนดตำแหน่ง เสนอ ก.พ. {docText(r.label)}</p>
          <p>
            การกำหนดตำแหน่งที่มีผลระหว่างวันที่ {docText(docDate(r.from, true))} ถึงวันที่ {docText(docDate(r.to, true))}
          </p>
          <p>ส่วนราชการ {f.staffing?.agency ?? "สำนักงานปลัดกระทรวงการคลัง"} กระทรวงการคลัง</p>
        </div>
        <table className="paper-table" style={{ ...gap(0.5), tableLayout: "fixed", fontSize: "0.86em" }}>
          <thead>
            <tr>
              <th style={{ width: "6%" }}>ลำดับ</th>
              <th style={{ width: "21%" }}>มติ อ.ก.พ. กระทรวง และคำสั่ง</th>
              <th style={{ width: "27%" }}>การกำหนดตำแหน่ง</th>
              <th style={{ width: "12%" }}>วันที่มีผล</th>
              <th style={{ width: "17%" }}>
                ค่าตอบแทนเฉลี่ย
                <br />
                เดิม → ใหม่ (บาทต่อเดือน)
              </th>
              <th style={{ width: "17%" }}>ตำแหน่งว่างมีเงินที่ยุบเลิก</th>
            </tr>
          </thead>
          <tbody>
            {f.rows.length ? (
              f.rows.map((x, i) => (
                <tr key={x.no}>
                  <td className="text-center">{count(i + 1)}</td>
                  <td>
                    {docText(x.resolution)}
                    <br />
                    {docText(x.order)}
                  </td>
                  <td>
                    {docText(x.subject)}
                    <br />
                    <span style={{ fontSize: "0.9em" }}>{x.unitName}</span>
                  </td>
                  <td className="text-center">{docText(docDate(x.effectiveAt))}</td>
                  <td className="text-center">
                    {x.fromPay === null || x.toPay === null ? "-" : `${baht(x.fromPay)} → ${baht(x.toPay)}`}
                    {x.exempt ? (
                      <>
                        <br />
                        <span style={{ fontSize: "0.9em" }}>ได้รับยกเว้นไม่ต้องยุบเลิก</span>
                      </>
                    ) : null}
                  </td>
                  <td className="text-center">{x.offsets.length ? `เลขที่ ${thaiDigits(x.offsets.join(", "))} (${baht(x.offsetSum)})` : "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="text-center">
                  ไม่มีการกำหนดตำแหน่งที่มีผลในรอบนี้
                </td>
              </tr>
            )}
            <tr className="font-bold">
              <td colSpan={4} className="text-center">
                รวม {count(f.rows.length)} รายการ
              </td>
              <td className="text-center">เพิ่มขึ้น {baht(f.totals.increase)}</td>
              <td className="text-center">
                {count(f.totals.givenUp)} ตำแหน่ง ({baht(f.totals.offsetSum)})
              </td>
            </tr>
          </tbody>
        </table>
        {f.staffing ? (
          <>
            <p className="font-bold" style={gap(0.5)}>
              อัตรากำลังข้าราชการพลเรือนสามัญในภาพรวม ก่อนและหลังการกำหนดตำแหน่งของรอบนี้
            </p>
            <StaffingTable f={f.staffing} asOf="ณ วันที่จัดทำรายงาน" />
          </>
        ) : null}
        <div className="paper-note" style={gap(0.5)}>
          <p>- หนังสือสำนักงาน ก.พ. ที่ นร ๑๐๐๘/ว ๒ ลงวันที่ ๑๙ กุมภาพันธ์ ๒๕๕๘ ข้อ ๑๒.๓ ให้จัดทำรายงานผลการกำหนดตำแหน่งเสนอ ก.พ. ปีละ ๒ ครั้ง ภายในเดือนเมษายนและตุลาคม รายงานฉบับนี้ต้องส่งภายในวันที่ {docText(docDate(r.dueBy, true))}</p>
          <p>- หนังสือดังกล่าวไม่ได้กำหนดแบบของรายงานนี้ ระบบต้นแบบ MOF-HR จัดรูปแบบเองจากข้อมูลของคำขอและประวัติโครงสร้าง รายการที่มาจากแผนภูมิโครงสร้างเดิมไม่มีข้อมูลค่าตอบแทนเฉลี่ย</p>
          {f.staffing ? null : <p>- ตารางอัตรากำลังในภาพรวมแสดงเฉพาะรอบปัจจุบัน เพราะระบบเก็บสถานะของตำแหน่ง ณ วันนี้เท่านั้น</p>}
          <p>- {FOOT}</p>
        </div>
      </PaperPage>
    </Paper>
  )
}
