import type { PositionDto, UpkeepDetailDto } from "@mofhr/contracts"
import type { CSSProperties } from "react"
import { thDate } from "@/shared/lib/format"
import { docDate, docDateTime, docText, thaiDigits } from "@/shared/lib/thai-doc"
import { Paper, PaperPage } from "@/shared/ui/paper"

const cm = (n: number): string => `calc(var(--cm) * ${n})`
const gap = (n: number): CSSProperties => ({ marginTop: cm(n) })
const idText = (id: string): string => (/^\d{13}$/.test(id) ? `${id[0]}-${id.slice(1, 5)}-${id.slice(5, 10)}-${id.slice(10, 12)}-${id[12]}` : id)

/**
 * The list of a retirement round as the paper it is: "บัญชีรายชื่อข้าราชการพลเรือนผู้มีสิทธิได้รับบำเหน็จบำนาญซึ่งจะมีอายุครบ
 * ๖๐ ปีบริบูรณ์ และที่ได้รับการต่อเวลาราชการ", laid out after the form at the end of the OCSC's handbook (ว 8/2567
 * สิ่งที่ส่งมาด้วย 3): seven columns, then who made the file, the committee's meeting and who certified the list.
 * [mock] Made from this prototype's data; the real list is made only by the OCSC's SEIS, and the sheet says so.
 */
export function RetireListDocument({ k, posts }: { k: UpkeepDetailDto; posts: Map<string, PositionDto> }) {
  const r = k.retire!
  return (
    <Paper className="paper-landscape">
      <PaperPage>
        <div className="text-center font-bold">
          <p>บัญชีรายชื่อข้าราชการพลเรือนผู้มีสิทธิได้รับบำเหน็จบำนาญซึ่งจะมีอายุครบ ๖๐ ปีบริบูรณ์</p>
          <p>และที่ได้รับการต่อเวลาราชการ ในปีงบประมาณ พ.ศ. {thaiDigits(String(r.fiscalBe))}</p>
          <p>สังกัดกรม สำนักงานปลัดกระทรวงการคลัง กระทรวง การคลัง</p>
        </div>
        <table className="paper-table" style={{ ...gap(0.5), tableLayout: "fixed", fontSize: "0.92em" }}>
          <thead>
            <tr>
              <th style={{ width: "6%" }}>ลำดับ</th>
              <th style={{ width: "19%" }}>
                เลขประจำตัว
                <br />
                ประชาชน
              </th>
              <th style={{ width: "18%" }}>ชื่อ - นามสกุล</th>
              <th style={{ width: "24%" }}>ตำแหน่ง/ส่วนราชการ</th>
              <th style={{ width: "10%" }}>ระดับ</th>
              <th style={{ width: "12%" }}>
                เกิด
                <br />
                วัน เดือน ปี
              </th>
              <th style={{ width: "11%" }}>หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>
            {r.rows.map((row, i) => {
              const post = posts.get(row.id)
              return (
                <tr key={row.id}>
                  <td className="text-center">{thaiDigits(String(i + 1))}</td>
                  <td className="text-center whitespace-nowrap">{thaiDigits(idText(row.nationalId))}</td>
                  <td>{row.name}</td>
                  <td>
                    {post ? (
                      <>
                        {post.title}
                        <br />
                        {post.unitName}
                      </>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="text-center">{post?.level ?? "-"}</td>
                  <td className="text-center whitespace-nowrap">{row.bornAt ? thaiDigits(thDate(row.bornAt)) : "-"}</td>
                  <td>{row.note}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="paper-note" style={gap(0.6)}>
          {r.preparedBy ? (
            <p>
              - {r.preparedBy.name} สร้างไฟล์วันที่ {docText(docDateTime(r.preparedBy.at))}
            </p>
          ) : (
            <p>- ฉบับร่าง ยังไม่ได้เสนอ อ.ก.พ. กรม</p>
          )}
          {r.signedBy && r.meeting && r.resolvedAt ? (
            <p>
              - อ.ก.พ. กรม ประชุมครั้งที่ {thaiDigits(r.meeting)} วันที่ {docText(docDate(r.resolvedAt))} ผู้ยืนยันบัญชีคือ {r.signedBy.name} วันที่ {docText(docDateTime(r.signedBy.at))}
            </p>
          ) : r.refused && r.meeting && r.resolvedAt ? (
            <p>
              - อ.ก.พ. กรม ประชุมครั้งที่ {thaiDigits(r.meeting)} วันที่ {docText(docDate(r.resolvedAt))} ไม่เห็นชอบบัญชีฉบับนี้ จึงไม่มีการลงลายมือชื่ออิเล็กทรอนิกส์รับรองบัญชี
            </p>
          ) : (
            <p>- ยังไม่มีมติ อ.ก.พ. กรม และยังไม่ได้ลงลายมือชื่ออิเล็กทรอนิกส์รับรองบัญชี</p>
          )}
          <p>- เอกสารอิเล็กทรอนิกส์ฉบับนี้ลงนามด้วยลายมือชื่ออิเล็กทรอนิกส์ สามารถใช้อ้างอิงได้ตามกฎหมายว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์และกฎหมายที่เกี่ยวข้อง โดยไม่จำเป็นต้องพิมพ์และลงนามรับรองเอกสารในรูปแบบกระดาษ</p>
          <p>- ใช้เอกสารอิเล็กทรอนิกส์ฉบับนี้ที่สมบูรณ์แล้วเท่านั้น ในการยื่นบัญชีรายชื่อฯ ต่อเจ้ากระทรวงและกระทรวงการคลัง โดยเอกสารจะสมบูรณ์เมื่อมีการยืนยันบัญชีรายชื่อเรียบร้อยแล้วเท่านั้น</p>
          <p>- จัดทำจากต้นแบบ MOF-HR ตามแบบท้ายคู่มือ ว ๘/๒๕๖๗ บัญชีรายชื่อฉบับจริงจัดทำด้วยระบบทะเบียนประวัติอิเล็กทรอนิกส์ (SEIS) ของสำนักงาน ก.พ. เท่านั้น</p>
        </div>
      </PaperPage>
    </Paper>
  )
}
