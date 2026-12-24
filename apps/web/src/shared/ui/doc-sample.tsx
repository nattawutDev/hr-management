"use client"

import type { DocSampleDto } from "@mofhr/contracts"
import { FileInput, FileOutput } from "lucide-react"
import { type CSSProperties, type ReactNode, useState } from "react"
import { cn } from "@/shared/lib/cn"
import { docText } from "@/shared/lib/thai-doc"
import { Garuda, Paper, PaperPage, ReceiptStamp, SignatureMark } from "./paper"
import { MockTag } from "./pill"

/** A length on the sheet, in centimetres of the page. */
const cm = (n: number): string => `calc(var(--cm) * ${n})`
const gap = (n: number): CSSProperties => ({ marginTop: cm(n) })

/**
 * Where an official paper is kept: the office's own registry, the e-saraban system, is the master of its correspondence,
 * which each paper says beside its name (the meetings of 14 and 22 Dec 2026). A form a person fills in here is not a
 * letter of the registry, unless it carries the registry's stamp. [mock] Nothing is connected to that system.
 */
function registryOf(doc: DocSampleDto): string | null {
  if (doc.form === "form" && !doc.stamp) return null
  return doc.dir === "in" ? "ดึงมาจากระบบสารบรรณอิเล็กทรอนิกส์" : "ออกเลขที่และส่งทางระบบสารบรรณอิเล็กทรอนิกส์"
}

/**
 * The paper a step receives, or the document it sends out, drawn as the official document it would be: an A4 sheet
 * laid out by the Regulation on Correspondence (the Garuda, the reference, the address block, the signature at the
 * centre). Made from the case's own data, so the paper shown is this case's paper. [mock] No file is read and nothing
 * is sent; signers' names and telephone numbers are invented, which the small tag beside the sheet says.
 */
export function DocSamples({ docs, title }: { docs: DocSampleDto[]; title?: string }) {
  const [at, setAt] = useState(0)
  const doc = docs[at] ?? docs[0]
  if (!doc) return null
  const incoming = doc.dir === "in"
  const registry = registryOf(doc)
  const Icon = incoming ? FileInput : FileOutput
  return (
    <section aria-label={title ?? (incoming ? "หนังสือที่รับเข้า" : "เอกสารที่จัดทำในขั้นนี้")} className="bg-surface-muted/70 border-line rounded-control border p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px] font-semibold">
          <Icon className="text-primary size-4" aria-hidden />
          {title ?? (incoming ? "หนังสือที่รับเข้า" : "เอกสารที่จัดทำในขั้นนี้")}
        </span>
        {registry ? <span className="text-muted text-xs">{registry}</span> : null}
        <MockTag tip="ระบบจัดทำเอกสารนี้จากข้อมูลของงานนี้ ตามระเบียบงานสารบรรณ ชื่อผู้ลงนามและเลขโทรศัพท์เป็นข้อมูลสมมติของต้นแบบ และยังไม่ได้เชื่อมกับระบบสารบรรณจริง">ชื่อผู้ลงนามสมมติ</MockTag>
        {docs.length > 1 ? (
          <span role="tablist" aria-label="เลือกเอกสาร" className="bg-surface border-line ml-auto inline-flex rounded-full border p-0.5">
            {docs.map((d, i) => (
              <button
                key={d.label}
                type="button"
                role="tab"
                aria-selected={i === at}
                onClick={() => setAt(i)}
                className={cn("rounded-full px-3 py-1 text-xs font-semibold transition-colors", i === at ? "bg-primary text-primary-fg" : "text-ink-2 hover:bg-selected")}
              >
                {d.label}
              </button>
            ))}
          </span>
        ) : doc.label === title ? null : (
          <span className="text-muted ml-auto text-xs">{doc.label}</span>
        )}
      </div>
      <Paper>
        <Sheet doc={doc} />
      </Paper>
    </section>
  )
}

/** "สบค. รับที่ 1482/2569 วันที่ 10 ธ.ค. 2569" → the three lines of the receiving stamp. */
function stampOf(text: string): { office: string; no: string; date: string } {
  const m = /^(.*?)\s*รับที่\s*(.*?)\s*วันที่\s*(.*)$/.exec(text)
  return m ? { office: m[1]!, no: m[2]!, date: m[3]! } : { office: text, no: "........", date: "........" }
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="paper-field">
      <span>{label}</span>
      <span>{children}</span>
    </div>
  )
}

/** The signature at the centre of the page: the ink (on a paper that came in signed), the name in brackets, the post. */
function Sign({ doc, close }: { doc: DocSampleDto; close?: string }) {
  const signed = doc.dir === "in" || !!doc.signed
  return (
    <div className="paper-sign" style={gap(0.6)}>
      {close ? <p>{close}</p> : null}
      {signed ? <SignatureMark seed={doc.signer.length} /> : <div style={{ height: cm(1.5) }} aria-hidden />}
      <p>({doc.signerName ?? "........................................"})</p>
      <p>{docText(doc.signer)}</p>
    </div>
  )
}

/** The boxes under a form's signature, side by side: a superior's comment, the order that allows it. */
function Boxes({ doc }: { doc: DocSampleDto }) {
  if (!doc.boxes?.length) return null
  return (
    <div className="grid grid-cols-2" style={{ ...gap(0.6), columnGap: cm(0.8), rowGap: cm(0.5) }}>
      {doc.boxes.map((b) => (
        <div key={b.title} style={{ border: "1px solid var(--paper-ink)", padding: cm(0.3) }}>
          <p className="font-bold underline">{docText(b.title)}</p>
          {b.lines.map((l) => (
            <p key={l}>{docText(l)}</p>
          ))}
          <div className="text-center" style={gap(0.2)}>
            {(b.signed ?? (doc.dir === "in" || !!doc.signed)) ? <SignatureMark seed={b.signer.length} /> : <div style={{ height: cm(1.2) }} aria-hidden />}
            <p>({b.signerName ?? "........................................"})</p>
            <p>{docText(b.signer)}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

/** A ruled table under the text: a report form's lines, or the names a memorandum asks about. */
function Table({ doc }: { doc: DocSampleDto }) {
  if (!doc.table) return null
  return (
    <table className="paper-table" style={gap(0.35)}>
      <thead>
        <tr>
          {doc.table.head.map((h) => (
            <th key={h}>{docText(h)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {doc.table.rows.map((row) => (
          <tr key={row.join("|")}>
            {row.map((cell, i) => (
              <td key={`${i}-${cell}`}>{docText(cell)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** A list attached to an order, an announcement or a memorandum, on a sheet of its own. */
function Annex({ doc }: { doc: DocSampleDto }) {
  if (!doc.annex) return null
  return (
    <PaperPage className="paper-page-wide">
      <p className="text-center font-bold">{docText(doc.annex.title)}</p>
      <table className="paper-table" style={gap(0.5)}>
        <thead>
          <tr>
            {doc.annex.head.map((h) => (
              <th key={h}>{docText(h)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {doc.annex.rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, i) => (
                <td key={`${i}-${cell}`}>{docText(cell)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </PaperPage>
  )
}

function Body({ doc }: { doc: DocSampleDto }) {
  return (
    <div className="paper-body" style={gap(0.35)}>
      {doc.body.map((p) => (
        <p key={p}>{docText(p)}</p>
      ))}
    </div>
  )
}

/** One A4 sheet in the form of its kind: memorandum, external letter, order, announcement or a plain form. */
function Sheet({ doc }: { doc: DocSampleDto }) {
  const stamp = doc.stamp ? stampOf(doc.stamp) : null
  const head = (
    <>
      {stamp ? <ReceiptStamp office={docText(stamp.office)} no={docText(stamp.no)} date={docText(stamp.date)} time="........ น." /> : null}
      {doc.urgency ? <p className="paper-urgent">{doc.urgency}</p> : null}
    </>
  )

  if (doc.form === "memo") {
    return (
      <>
      <PaperPage>
        {head}
        <div className="relative" style={{ minHeight: cm(1.5) }}>
          <Garuda size="memo" className="absolute top-0 left-0" />
          <p className="text-center font-bold" style={{ fontSize: "1.9em", lineHeight: cm(1.5) }}>
            บันทึกข้อความ
          </p>
        </div>
        <div className="flex items-baseline" style={{ ...gap(0.2), columnGap: cm(0.25) }}>
          <b style={{ fontSize: "1.25em" }}>ส่วนราชการ</b>
          <span className="paper-dots flex-1">
            {docText(doc.from)}
            {doc.tel ? `  โทร. ${docText(doc.tel)}` : ""}
          </span>
        </div>
        <div className="flex items-baseline" style={{ columnGap: cm(0.25) }}>
          <b style={{ fontSize: "1.25em" }}>ที่</b>
          <span className="paper-dots flex-1">{docText(doc.no)}</span>
          <b style={{ fontSize: "1.25em" }}>วันที่</b>
          <span className="paper-dots flex-1">{docText(doc.date)}</span>
        </div>
        <div className="flex items-baseline" style={{ columnGap: cm(0.25) }}>
          <b style={{ fontSize: "1.25em" }}>เรื่อง</b>
          <span className="paper-dots flex-1">{docText(doc.subject)}</span>
        </div>
        <p style={gap(0.35)}>เรียน&nbsp;&nbsp;{docText(doc.to)}</p>
        <Body doc={doc} />
        <Table doc={doc} />
        <Sign doc={doc} />
        <Boxes doc={doc} />
      </PaperPage>
      <Annex doc={doc} />
      </>
    )
  }

  if (doc.form === "order" || doc.form === "notice") {
    const order = doc.form === "order"
    return (
      <>
      <PaperPage>
        {head}
        <Garuda className="mx-auto" />
        <div className="text-center" style={gap(0.2)}>
          <p>
            {order ? "คำสั่ง" : "ประกาศ"}
            {docText(doc.from)}
          </p>
          {doc.no ? <p>{docText(doc.no)}</p> : null}
          <p>เรื่อง&nbsp;&nbsp;{docText(doc.subject)}</p>
          <span className="mx-auto block" style={{ width: cm(3.5), marginTop: cm(0.3), borderBottom: "1px solid var(--paper-ink)" }} aria-hidden />
        </div>
        <Body doc={doc} />
        <p style={{ ...gap(0.5), marginLeft: "38%" }}>
          {order ? "สั่ง" : "ประกาศ"}&nbsp;&nbsp;ณ&nbsp;&nbsp;วันที่&nbsp;&nbsp;{docText(doc.date).replace(/\s(\S+)$/, " พ.ศ. $1")}
        </p>
        <Sign doc={doc} />
      </PaperPage>
      <Annex doc={doc} />
      </>
    )
  }

  if (doc.form === "form") {
    // a form of the office has its name as the title; a paper a person writes has "เขียนที่" and a "เรื่อง" line
    const title = doc.heading ?? (doc.place ? null : doc.subject)
    const topic = doc.heading || doc.place ? doc.subject : null
    return (
      <PaperPage>
        {head}
        {doc.no ? (
          <p className="text-right" style={{ fontSize: "0.85em" }}>
            {docText(doc.no)}
          </p>
        ) : null}
        {title ? (
          <p className="text-center font-bold" style={{ ...gap(0.2), fontSize: "1.15em" }}>
            {docText(title)}
          </p>
        ) : null}
        {/* the registry's stamp sits at the top right, where a person's letter has its place and date: leave it room */}
        {doc.stamp && doc.place ? <div style={{ height: cm(2.2) }} aria-hidden /> : null}
        {doc.place ? (
          <p style={{ ...gap(0.4), marginLeft: "50%" }}>เขียนที่&nbsp;&nbsp;{docText(doc.place)}</p>
        ) : null}
        <p style={{ ...gap(doc.place ? 0.1 : 0.4), marginLeft: "50%" }}>วันที่&nbsp;&nbsp;{docText(doc.date)}</p>
        {topic ? <p style={gap(0.35)}>เรื่อง&nbsp;&nbsp;{docText(topic)}</p> : null}
        <p style={gap(0.2)}>เรียน&nbsp;&nbsp;{docText(doc.to)}</p>
        <Body doc={doc} />
        <Table doc={doc} />
        <Sign doc={doc} close={doc.close} />
        <Boxes doc={doc} />
      </PaperPage>
    )
  }

  // an external letter: the reference at the left and the office at the right on one line, the Garuda's foot, and the
  // office's address under its name (the regulation's form 1), which leaves the corner above it to the receiving stamp
  return (
    <PaperPage>
      {head}
      <div className="grid items-baseline" style={{ gridTemplateColumns: "1fr auto 1fr", columnGap: cm(0.4) }}>
        <span>ที่&nbsp;&nbsp;{docText(doc.no)}</span>
        <Garuda />
        <span>
          {docText(doc.from)}
          {(doc.address ?? []).map((line) => (
            <span key={line} className="block">
              {docText(line)}
            </span>
          ))}
        </span>
      </div>
      <p style={{ ...gap(0.35), marginLeft: "50%" }}>{docText(doc.date)}</p>
      <div style={gap(0.35)}>
        <Field label="เรื่อง">{docText(doc.subject)}</Field>
        <Field label="เรียน">{docText(doc.to)}</Field>
        {doc.refs?.length ? <Field label="อ้างถึง">{doc.refs.map((r) => docText(r)).join(" และ ")}</Field> : null}
        {doc.attach?.length ? <Field label="สิ่งที่ส่งมาด้วย">{doc.attach.map((a) => docText(a)).join(" และ ")}</Field> : null}
      </div>
      <Body doc={doc} />
      <Sign doc={doc} close="ขอแสดงความนับถือ" />
      {doc.contact?.length ? (
        <div style={gap(1.2)}>
          {doc.contact.map((line) => (
            <p key={line}>{docText(line)}</p>
          ))}
        </div>
      ) : null}
    </PaperPage>
  )
}
