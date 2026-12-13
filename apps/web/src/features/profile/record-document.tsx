import { type AddressDto, type RecordDto, nameText } from "@mofhr/contracts"
import type { CSSProperties, ReactNode } from "react"
import { docDate, docDateTime, docText, thaiDigits } from "@/shared/lib/thai-doc"
import { Paper, PaperPage } from "@/shared/ui/paper"
import { QrCode } from "@/shared/ui/qr-code"

const cm = (n: number): string => `calc(var(--cm) * ${n})`
const gap = (n: number): CSSProperties => ({ marginTop: cm(n) })
const address = (a: AddressDto): string => [a.line, a.subdistrict && `ตำบล/แขวง ${a.subdistrict}`, a.district && `อำเภอ/เขต ${a.district}`, a.province && `จังหวัด ${a.province}`, a.postcode].filter(Boolean).join(" ")
const idText = (id: string): string => (/^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}` : id)
/** The years a study ran from and to, in the Buddhist era: "2017-06", "2021-03" → "2560 - 2564". */
const span = (from: string, to: string): string =>
  [from, to]
    .filter(Boolean)
    .map((x) => Number(x.slice(0, 4)))
    .map((y) => (y < 2400 ? y + 543 : y))
    .join(" - ")

/**
 * A numbered line of the form: the label, then the value on dots to the end of the line. Two items share a line
 * while both fit, each taking the room its own text needs; when they do not, the second goes to a line of its own.
 */
function Line({ items }: { items: [string, ReactNode][] }) {
  const pair = items.length > 1
  return (
    <dl className={pair ? "paper-form flex flex-wrap items-baseline" : "paper-form flex items-baseline"} style={{ columnGap: cm(0.35), rowGap: cm(0.12) }}>
      {items.map(([label, value]) => (
        <span key={label} className={pair ? "flex flex-auto items-baseline" : "flex min-w-0 flex-1 items-baseline"} style={{ columnGap: cm(0.2) }}>
          <dt>{label} :</dt>
          <dd className={pair ? "flex-1 whitespace-nowrap" : "flex-1"}>{value || "\u00a0"}</dd>
        </span>
      ))}
    </dl>
  )
}

/**
 * The certified e-record, part 1 of 2 ("แบบรับรองทะเบียนประวัติข้าราชการพลเรือน"), laid out after the form at the end
 * of the OCSC's handbook (ว 8/2567, สิ่งที่ส่งมาด้วย 3): fifteen numbered items on page 1, the two signatures, the order
 * and the QR code on page 2. [mock] A picture of the form made from this prototype's data; the real one is made only
 * by the OCSC's SEIS, and the sheet says so.
 */
export function RecordDocument({ r, verifyUrl }: { r: RecordDto; verifyUrl: string | null }) {
  const p = r.personal
  const owner = r.signatures.find((s) => s.box === "08")
  const head = r.signatures.find((s) => s.box === "10")
  const registrar = r.signatures.find((s) => s.box === "09")
  const name = p ? [p.prefix + p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ") : r.person.name
  const title = (
    <div className="text-center font-bold">
      <p>แบบทะเบียนประวัติอิเล็กทรอนิกส์ ส่วนที่ ๑/๒</p>
      <p>แบบรับรองทะเบียนประวัติข้าราชการพลเรือน</p>
      <span className="mx-auto block" style={{ width: cm(6), marginTop: cm(0.2), borderBottom: "1px solid var(--paper-ink)" }} aria-hidden />
    </div>
  )
  return (
    <Paper>
      <PaperPage>
        {title}
        <div className="flex flex-col" style={{ ...gap(0.5), rowGap: cm(0.12) }}>
          <Line items={[["๑. กระทรวง", "กระทรวงการคลัง"], ["๒. กรม", "สำนักงานปลัดกระทรวงการคลัง"]]} />
          <Line items={[["๓. ชื่อ-นามสกุล", name], ["๔. เลขประจำตัวประชาชน", p ? thaiDigits(idText(p.nationalId)) : ""]]} />
          <Line items={[["๕. วัน เดือน ปีเกิด", p?.bornAt ? docText(docDate(p.bornAt)) : ""], ["๖. วันครบเกษียณอายุราชการ", r.person.bornAt ? docText(docDate(r.person.retireAt)) : ""]]} />
          <Line items={[["๗. วันบรรจุ/บรรจุกลับ/รับโอน เป็นข้าราชการพลเรือนสามัญ", docText(docDate(r.appointedAt))]]} />
          <p>๘. ที่อยู่</p>
          <div style={{ paddingLeft: cm(0.6) }}>
            <Line items={[["๘.๑ ทะเบียนบ้าน", p ? docText(address(p.homeAddress)) : ""]]} />
            <Line items={[["๘.๒ ปัจจุบัน", p ? docText(address(p.currentAddress)) : ""]]} />
          </div>
          <Line items={[["๙. ชื่อ-นามสกุลบิดา", nameText(p?.father)]]} />
          <Line items={[["๑๐. ชื่อ-นามสกุลมารดา", nameText(p?.mother)]]} />
          <Line items={[["๑๑. ชื่อ-นามสกุลคู่สมรส", nameText(p?.spouse) || "-"]]} />
          <p>๑๒. ชื่อ-นามสกุลบุตร :</p>
          <div style={{ paddingLeft: cm(0.6) }}>
            {(p?.children.length ? p.children.map(nameText) : ["-"]).map((child, i) => (
              <Line key={`${child}-${i}`} items={[[thaiDigits(`12.${i + 1}`), child]]} />
            ))}
          </div>
          <Line items={[["๑๓. ความพิการ", p?.disability ?? ""]]} />
        </div>
        <p style={gap(0.3)}>๑๔. ประวัติการศึกษา :</p>
        <table className="paper-table" style={gap(0.1)}>
          <thead>
            <tr>
              <th>สถานศึกษา</th>
              <th style={{ width: "22%" }}>ตั้งแต่ - ถึง</th>
              <th style={{ width: "40%" }}>วุฒิ (สาขาวิชาเอก)</th>
            </tr>
          </thead>
          <tbody>
            {(p?.education.length ? p.education : [null]).map((e, i) => (
              <tr key={e ? `${e.school}-${e.degree}` : i}>
                <td>{e?.school ?? " "}</td>
                <td className="text-center">{e ? thaiDigits(span(e.from, e.to)) : ""}</td>
                <td>{e ? `${e.degree}${e.major ? ` (${e.major})` : ""}` : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p style={gap(0.3)}>๑๕. ใบอนุญาตประกอบวิชาชีพ :</p>
        <table className="paper-table" style={gap(0.1)}>
          <thead>
            <tr>
              <th>ชื่อใบอนุญาต</th>
              <th style={{ width: "24%" }}>หน่วยงาน</th>
              <th style={{ width: "22%" }}>เลขที่ใบอนุญาต</th>
              <th style={{ width: "20%" }}>ตั้งแต่วันที่</th>
            </tr>
          </thead>
          <tbody>
            {(p?.licences.length ? p.licences : [null]).map((l, i) => (
              <tr key={l ? `${l.name}-${l.no}` : i}>
                <td>{l?.name ?? "-"}</td>
                <td className="text-center">{l ? "-" : ""}</td>
                <td className="text-center">{l ? thaiDigits(l.no) : ""}</td>
                <td className="text-center">{l?.issuedAt ? docText(docDate(l.issuedAt)) : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="absolute text-center" style={{ left: 0, right: 0, bottom: cm(1) }}>
          หน้าที่ ๑/๒
        </p>
      </PaperPage>

      <PaperPage>
        {title}
        <p className="text-center" style={gap(1.2)}>
          ขอรับรองว่า ข้อมูลที่ข้าพเจ้ากรอกเป็นความจริงทุกประการ
        </p>
        <div className="grid grid-cols-2" style={{ ...gap(1), columnGap: cm(1) }}>
          {[
            { who: owner, name, role: "เจ้าของประวัติ" },
            { who: head, name: head?.name ?? "", role: "หัวหน้าส่วนราชการหรือผู้ที่ได้รับมอบหมาย" },
          ].map((s) => (
            <div key={s.role} className="text-center">
              {s.who ? (
                <p className="paper-esign">
                  ลงลายมือชื่ออิเล็กทรอนิกส์
                  <br />
                  {docText(docDateTime(s.who.at))}
                </p>
              ) : (
                <div style={{ height: cm(1.2) }} aria-hidden />
              )}
              <p style={gap(0.25)}>({s.name || "........................................"})</p>
              <p style={{ textWrap: "balance" }}>{s.role}</p>
            </div>
          ))}
        </div>
        <p style={gap(1.2)}>
          คำสั่งบรรจุเลขที่&nbsp;&nbsp;<b>{r.order ? docText(r.order.no) : "................"}</b>&nbsp;&nbsp;ลงวันที่&nbsp;&nbsp;<b>{r.order ? docText(docDate(r.order.date)) : "................"}</b>
        </p>
        {registrar ? (
          <p className="paper-note" style={gap(0.2)}>
            ผู้จัดทำทะเบียนประวัติ: {registrar.name} บันทึกคำสั่งเมื่อ {docText(docDateTime(registrar.at))}
          </p>
        ) : null}

        <div className="absolute flex items-end" style={{ left: cm(3), right: cm(2), bottom: cm(2), columnGap: cm(0.6) }}>
          <div className="paper-note min-w-0 flex-1">
            <p>- เอกสารอิเล็กทรอนิกส์ฉบับนี้ลงนามด้วยลายมือชื่ออิเล็กทรอนิกส์ สามารถใช้อ้างอิงได้ตามกฎหมายว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์และกฎหมายที่เกี่ยวข้อง โดยไม่จำเป็นต้องพิมพ์และลงนามรับรองเอกสารในรูปแบบกระดาษ ทั้งนี้ สามารถตรวจสอบเอกสารอิเล็กทรอนิกส์ได้จาก QR code</p>
            <p>- ภาพตัวอย่างจากต้นแบบ MOF-HR จัดหน้าตามแบบท้ายคู่มือ ว ๘/๒๕๖๗ ทะเบียนประวัติอิเล็กทรอนิกส์ฉบับจริงจัดทำด้วยระบบทะเบียนประวัติอิเล็กทรอนิกส์ (SEIS) ของสำนักงาน ก.พ. เท่านั้น</p>
            {r.verify ? (
              <p style={gap(0.15)}>
                รหัสตรวจสอบ <b>{r.verify.code}</b> ออกเมื่อ {docText(docDateTime(r.verify.issuedAt))}
              </p>
            ) : null}
            <p className="text-center" style={gap(0.5)}>
              หน้าที่ ๒/๒
            </p>
          </div>
          {verifyUrl ? (
            <div className="shrink-0 text-center">
              <QrCode value={verifyUrl} label="QR Code สำหรับตรวจสอบทะเบียนประวัติอิเล็กทรอนิกส์" className="block" />
              <p className="paper-note">QR Code ตรวจสอบ</p>
            </div>
          ) : null}
        </div>
      </PaperPage>
    </Paper>
  )
}
