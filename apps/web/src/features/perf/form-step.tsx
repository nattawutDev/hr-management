import type { PerfFormDto, PerfStepDto } from "@mofhr/contracts"
import { formAct } from "@/features/perf/actions"
import { FileField } from "@/features/recruitment/file-field"
import { ActionForm } from "@/shared/ui/action-form"
import { LaneTag } from "@/shared/ui/lane"
import { Pill } from "@/shared/ui/pill"
import { SubmitButton } from "@/shared/ui/submit-button"
import { BoxDetails, CELL_INPUT, INPUT } from "./round-nav"

/**
 * One sitting of a form, as a task card: what to do, and the inputs of the boxes it answers (KPI-04 to KPI-16, CMP-04 to
 * CMP-08). A step waiting for someone else says whom it waits for; the role is changed only in the profile menu.
 */
export function FormStep({ f, w }: { f: PerfFormDto; w: PerfStepDto }) {
  return (
    <article className={w.mine ? "bg-surface border-lavender-300 shadow-raised ring-selected rounded-card flex flex-col gap-4 border p-5 ring-4" : "bg-surface border-line shadow-soft rounded-card flex flex-col gap-3 border p-5"}>
      <header className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-[17px]">{w.title}</h2>
          {w.mine ? <Pill tone="info">รอคุณ</Pill> : null}
        </div>
        <LaneTag lane={w.lane} name={w.laneName} />
        <p className="text-ink-2 text-[13.5px] leading-[1.6]">{w.purpose}</p>
        {f.returned && (w.key === "agree" || w.key === "report") ? <p className="bg-warn-bg text-warn rounded-control px-3 py-2 text-[13px]">ส่งกลับมาแก้ไข: {f.returned.reason}</p> : null}
      </header>
      {w.mine ? (
        <ActionForm action={formAct.bind(null, f.no, w.key)} className="flex flex-col gap-4">
          <Inputs f={f} w={w} />
        </ActionForm>
      ) : (
        <p className="text-muted text-[13px]">ขั้นนี้รอ{w.laneName}</p>
      )}
      <BoxDetails boxes={f.boxes} ids={w.boxes} />
    </article>
  )
}

const Note = ({ label = "หมายเหตุ (ถ้ามี)", value = "", rows = 2 }: { label?: string; value?: string; rows?: number }) => (
  <label className="flex flex-col gap-1.5 text-[13.5px]">
    <span className="text-ink-2 font-medium">{label}</span>
    <textarea name="note" rows={rows} defaultValue={value} className={INPUT} />
  </label>
)
const Level = ({ name, value, from = 1 }: { name: string; value: number | null; from?: number }) => (
  <select name={name} defaultValue={value ?? ""} className={`${CELL_INPUT} w-24`}>
    <option value="" disabled>
      เลือก
    </option>
    {[1, 2, 3, 4, 5].filter((n) => n >= from).map((n) => (
      <option key={n} value={n}>
        ระดับ {n}
      </option>
    ))}
  </select>
)
const Th = ({ children, className }: { children?: React.ReactNode; className?: string }) => <th className={`text-muted px-1 pb-1 text-left text-xs font-medium ${className ?? ""}`}>{children}</th>

function Inputs({ f, w }: { f: PerfFormDto; w: PerfStepDto }) {
  const has = (b: string) => w.boxes.includes(b)
  switch (w.key) {
    case "assign":
      return (
        <>
          <fieldset className="flex flex-col gap-2">
            <legend className="text-ink-2 mb-1 text-[13.5px] font-medium">ตัวชี้วัดที่มอบหมาย (ถ่ายทอดมาถึงหน่วยงานแล้ว)</legend>
            {f.choices.map((k) => (
              <label key={k.id} className="border-line hover:bg-surface-muted flex items-start gap-3 rounded-control border px-3 py-2 text-[13.5px]">
                <input type="checkbox" name="kpiIds" value={k.id} defaultChecked className="accent-primary mt-1 size-4" />
                <span className="min-w-0">
                  <span className="font-medium">{k.name}</span>
                  <span className="text-muted block text-xs">
                    เป้าหมาย {k.target} · น้ำหนักแนะนำ {k.weight}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <Note label="งานที่มอบหมาย" value="รับผิดชอบงานตามภารกิจของหน่วยงาน ตามตัวชี้วัดที่เลือก" rows={3} />
          <div>
            <SubmitButton>มอบหมายงานและส่งให้ผู้รับการประเมิน</SubmitButton>
          </div>
        </>
      )
    case "agree": {
      // the library's weights are suggestions: offered scaled to add up to 100, which the agreement must (KPI R3)
      const sum = f.rows.reduce((a, x) => a + x.weight, 0)
      const scaled = sum && sum !== 100 ? f.rows.map((x) => Math.round((x.weight * 100) / sum)) : f.rows.map((x) => x.weight)
      if (scaled.length) scaled[0]! += 100 - scaled.reduce((a, x) => a + x, 0)
      const rows = [...f.rows.map((x, i) => ({ ...x, weight: scaled[i]! })), { kpiId: null, name: "", target: "", weight: 0 }]
      return (
        <>
          {has("KPI-05") ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">ข้อตกลงผลสัมฤทธิ์ของงาน</h3>
              {f.assigned ? <p className="text-ink-2 text-[13px]">งานที่มอบหมาย: {f.assigned}</p> : null}
              <div className="-mx-1 overflow-x-auto">
                <table className="w-full min-w-[620px] border-separate border-spacing-x-1 border-spacing-y-1 text-[13.5px]">
                  <thead>
                    <tr>
                      <Th>ตัวชี้วัด</Th>
                      <Th className="w-36">ค่าเป้าหมาย</Th>
                      <Th className="w-24">น้ำหนัก</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((x, i) => (
                      <tr key={i}>
                        <td><input name={`rows.${i}.name`} defaultValue={x.name} placeholder={x.name ? undefined : "เพิ่มตัวชี้วัดของงาน (ถ้ามี)"} className={CELL_INPUT} /></td>
                        <td><input name={`rows.${i}.target`} defaultValue={x.target} className={CELL_INPUT} /></td>
                        <td><input name={`rows.${i}.weight`} type="number" min={0} max={100} defaultValue={x.weight || ""} className={CELL_INPUT} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-muted text-xs">น้ำหนักรวมต้องเท่ากับ 100 · แถวที่ไม่มีชื่อจะไม่ถูกบันทึก</p>
            </section>
          ) : null}
          {has("CMP-04") ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">ตรวจสอบแบบประเมินสมรรถนะ</h3>
              <ul className="border-line divide-line rounded-control divide-y border">
                {f.comps.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13.5px]">
                    <span>
                      {c.name}
                      <span className="text-muted block text-xs">{c.kind}</span>
                    </span>
                    <span className="text-ink-2 shrink-0 text-[13px]">คาดหวังระดับ {c.expected}</span>
                  </li>
                ))}
              </ul>
              <label className="flex flex-col gap-1.5 text-[13.5px]">
                <span className="text-ink-2 font-medium">ถ้าไม่ถูกต้อง บอกว่าส่วนไหน</span>
                <textarea name="comment" rows={2} className={INPUT} />
              </label>
            </section>
          ) : null}
          <div className="flex flex-wrap gap-2">
            {has("CMP-04") ? (
              <>
                <SubmitButton name="choice" value="ถูกต้อง">
                  {has("KPI-05") ? "สมรรถนะถูกต้อง ส่งข้อตกลง" : "ข้อมูลสมรรถนะถูกต้อง"}
                </SubmitButton>
                <SubmitButton name="choice" value="ไม่ถูกต้อง" variant="outline">
                  {has("KPI-05") ? "สมรรถนะไม่ถูกต้อง ส่งข้อตกลงและแจ้งแก้ไข" : "ข้อมูลสมรรถนะไม่ถูกต้อง"}
                </SubmitButton>
              </>
            ) : (
              <SubmitButton>ส่งข้อตกลงให้ผู้ประเมิน</SubmitButton>
            )}
          </div>
        </>
      )
    }
    case "approve":
      return (
        <>
          <p className="text-ink-2 text-[13px]">ดูข้อตกลงในใบประเมินด้านล่าง แล้วเลือกผลการพิจารณา</p>
          <Note label="เหตุผล (จำเป็นเมื่อไม่เห็นชอบ)" />
          <div className="flex flex-wrap gap-2">
            <SubmitButton name="choice" value="เห็นชอบ">
              เห็นชอบข้อตกลง
            </SubmitButton>
            <SubmitButton name="choice" value="ไม่เห็นชอบ" variant="outline">
              ส่งกลับให้แก้ไข
            </SubmitButton>
          </div>
        </>
      )
    case "fixcmp":
      return (
        <>
          <ul className="border-line divide-line rounded-control divide-y border">
            {f.comps.map((c, i) => (
              <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 text-[13.5px]">
                <span>{c.name}</span>
                <Level name={`comps.${i}.expected`} value={c.expected} />
              </li>
            ))}
          </ul>
          <Note />
          <div>
            <SubmitButton>บันทึกและส่งแบบใหม่ให้ตรวจ</SubmitButton>
          </div>
        </>
      )
    case "progress":
    case "report": {
      const kpi = w.key === "progress" || has("KPI-10")
      return (
        <>
          {kpi ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">{w.key === "progress" ? "ความก้าวหน้าของแต่ละตัวชี้วัด" : "ผลงานจริงเทียบค่าเป้าหมาย"}</h3>
              {f.rows.map((x, i) => (
                <div key={i} className="border-line rounded-control grid gap-2 border p-3 sm:grid-cols-[minmax(0,1fr)_7rem]">
                  <span className="text-[13.5px] font-medium sm:col-span-2">
                    {x.name} <span className="text-muted text-xs font-normal">· เป้าหมาย {x.target}</span>
                  </span>
                  <input name={`rows.${i}.${w.key === "progress" ? "progress" : "result"}`} defaultValue={w.key === "progress" ? x.progress || "ดำเนินการตามแผน" : x.result || "ตามรายงานผลที่แนบ"} className={CELL_INPUT} aria-label="ผลงาน" />
                  <label className="flex items-center gap-1.5 text-xs">
                    <input name={`rows.${i}.pct`} type="number" min={0} max={300} defaultValue={x.pct ?? ""} className={CELL_INPUT} aria-label="ร้อยละของค่าเป้าหมาย" />
                    %
                  </label>
                  <span className="sm:col-span-2">
                    <FileField name={`rows.${i}.evidence`} sample={x.evidence || `หลักฐาน ${x.name.slice(0, 24)}.pdf`} />
                  </span>
                </div>
              ))}
              <p className="text-muted text-xs">ช่อง % คือร้อยละของค่าเป้าหมายที่ทำได้แล้ว ใช้แสดงในภาพรวมของรอบ</p>
            </section>
          ) : null}
          {has("CMP-06") ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">ประเมินสมรรถนะของตนเอง</h3>
              {f.comps.map((c, i) => (
                <div key={c.id} className="border-line rounded-control grid items-center gap-2 border p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <span className="text-[13.5px]">
                    {c.name} <span className="text-muted text-xs">· คาดหวังระดับ {c.expected}</span>
                  </span>
                  <Level name={`comps.${i}.self`} value={c.self ?? c.expected} />
                  <input name={`comps.${i}.selfNote`} defaultValue={c.selfNote} placeholder="ตัวอย่างพฤติกรรมที่แสดงออก (ถ้ามี)" className={`${CELL_INPUT} sm:col-span-2`} />
                </div>
              ))}
            </section>
          ) : null}
          <div>
            <SubmitButton>{w.key === "progress" ? "รายงานความก้าวหน้า" : "ส่งรายงานผลงานและการประเมินตนเอง"}</SubmitButton>
          </div>
        </>
      )
    }
    case "follow":
      return (
        <>
          <Note label="คำแนะนำหรือข้อสังเกต" value="ทำงานได้ตามแผน" />
          <div className="flex flex-wrap gap-2">
            <SubmitButton name="choice" value="ไม่เปลี่ยน">
              งานที่มอบหมายไม่เปลี่ยน
            </SubmitButton>
            <SubmitButton name="choice" value="เปลี่ยน" variant="outline">
              งานเปลี่ยน ปรับข้อตกลงใหม่
            </SubmitButton>
          </div>
        </>
      )
    case "evaluate":
      return (
        <>
          {has("KPI-11") ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">ให้คะแนนผลสัมฤทธิ์ของงาน</h3>
              {f.rows.map((x, i) => (
                <div key={i} className="border-line rounded-control grid items-center gap-2 border p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <span className="text-[13.5px]">
                    <span className="font-medium">{x.name}</span>
                    <span className="text-muted block text-xs">
                      เป้าหมาย {x.target} · ผลงาน {x.result || "–"}
                      {x.pct !== null ? ` · ${x.pct}% ของเป้าหมาย` : ""} · น้ำหนัก {x.weight}
                    </span>
                  </span>
                  <select name={`rows.${i}.score`} defaultValue={x.score ?? ""} className={`${CELL_INPUT} w-28`} aria-label="คะแนน">
                    <option value="" disabled>
                      คะแนน
                    </option>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} คะแนน
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </section>
          ) : null}
          {has("CMP-07") ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-[14px]">ให้ระดับสมรรถนะ</h3>
              {f.comps.map((c, i) => (
                <div key={c.id} className="border-line rounded-control grid items-center gap-2 border p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <span className="text-[13.5px]">
                    {c.name}
                    <span className="text-muted block text-xs">
                      คาดหวังระดับ {c.expected} · ประเมินตนเองระดับ {c.self ?? "–"}
                    </span>
                  </span>
                  <Level name={`comps.${i}.level`} value={c.level ?? c.self} />
                  <input name={`comps.${i}.note`} defaultValue={c.note} placeholder="พฤติกรรมที่พบ (จำเป็นเมื่อต่ำกว่าระดับที่คาดหวัง)" className={`${CELL_INPUT} sm:col-span-2`} />
                </div>
              ))}
              <label className="flex flex-col gap-1.5 text-[13.5px]">
                <span className="text-ink-2 font-medium">แผนพัฒนารายบุคคล (IDP) ที่ตกลงร่วมกัน</span>
                <textarea name="idp" rows={2} defaultValue={f.idp} className={INPUT} />
              </label>
            </section>
          ) : null}
          <Note label={has("KPI-11") ? "หมายเหตุ (จำเป็นเมื่อส่งกลับแก้ไข)" : undefined} />
          <div className="flex flex-wrap gap-2">
            <SubmitButton>บันทึกผลการประเมิน</SubmitButton>
            {has("KPI-11") ? (
              <SubmitButton name="choice" value="ส่งกลับแก้ไข" variant="outline">
                ส่งกลับให้แก้ไขหลักฐาน
              </SubmitButton>
            ) : null}
          </div>
        </>
      )
    case "notify":
      return (
        <>
          <Note label="สิ่งที่แจ้งผู้รับการประเมิน" value="แจ้งผลการประเมินพร้อมเหตุผลเป็นรายบุคคลแล้ว" />
          <div>
            <SubmitButton>แจ้งผลแล้ว</SubmitButton>
          </div>
        </>
      )
    case "ack":
      return (
        <>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="text-ink-2 font-medium">ความเห็นของผู้รับการประเมิน (ถ้ามี)</span>
            <textarea name="comment" rows={2} className={INPUT} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="text-ink-2 font-medium">ขอให้ทบทวนผล (ถ้ามี)</span>
            <textarea name="review" rows={2} className={INPUT} placeholder="ระบุเรื่องที่ขอให้ผู้บังคับบัญชาเหนือขึ้นไปทบทวน" />
          </label>
          <div className="flex flex-wrap gap-2">
            <SubmitButton name="choice" value="ลงชื่อรับทราบ">
              ลงชื่อรับทราบผล
            </SubmitButton>
            <SubmitButton name="choice" value="ไม่ลงชื่อ" variant="outline">
              ไม่ลงชื่อรับทราบ
            </SubmitButton>
          </div>
        </>
      )
    case "witness":
      return (
        <>
          <label className="flex flex-col gap-1.5 text-[13.5px]">
            <span className="text-ink-2 font-medium">ชื่อและตำแหน่งของพยาน</span>
            <input name="witness" className={INPUT} placeholder="เช่น นายประเสริฐ ทองดี นักจัดการงานทั่วไปชำนาญการ" />
          </label>
          <div>
            <SubmitButton>บันทึกพยาน</SubmitButton>
          </div>
        </>
      )
    case "confirm":
      return (
        <>
          {f.ack?.review ? <p className="bg-warn-bg text-warn rounded-control px-3 py-2 text-[13px]">ผู้รับการประเมินขอให้ทบทวน: {f.ack.review}</p> : null}
          <Note label={f.ack?.review ? "ผลการพิจารณาคำขอทบทวน" : "ความเห็น (ถ้ามี)"} />
          <div>
            <SubmitButton>ให้ความเห็นชอบผลการประเมิน</SubmitButton>
          </div>
        </>
      )
    default:
      return null
  }
}
