"use client"

import type { DocSampleDto } from "@mofhr/contracts"
import { FileInput, FileOutput } from "lucide-react"
import { useState } from "react"
import { cn } from "@/shared/lib/cn"
import { MockTag } from "./pill"

const FORM_NAME: Record<DocSampleDto["form"], string> = { memo: "บันทึกข้อความ", letter: "หนังสือราชการ", order: "คำสั่ง", notice: "ประกาศ", form: "แบบฟอร์ม" }

/**
 * The paper a step receives, or the document it sends out, drawn as a sheet so the person sees what to expect on
 * their desk. [mock] A sample made from the case's own data: no file is read, and nothing is sent.
 */
export function DocSamples({ docs }: { docs: DocSampleDto[] }) {
  const [at, setAt] = useState(0)
  const doc = docs[at] ?? docs[0]
  if (!doc) return null
  const incoming = doc.dir === "in"
  const Icon = incoming ? FileInput : FileOutput
  return (
    <section aria-label={incoming ? "ตัวอย่างเอกสารที่รับเข้า" : "ร่างเอกสารที่ส่งออก"} className="bg-surface-muted/70 border-line rounded-control border p-3 sm:p-4">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-ink-2 inline-flex items-center gap-1.5 text-[13px] font-semibold">
          <Icon className="text-primary size-4" aria-hidden />
          {incoming ? "ตัวอย่างเอกสารที่รับเข้า (กระดาษ)" : "ร่างเอกสารที่ระบบเตรียมให้"}
        </span>
        <MockTag tip="ภาพตัวอย่างที่ระบบสร้างจากข้อมูลของงานนี้ เพื่อให้เห็นหน้าตาเอกสารของขั้นนี้ ยังไม่ใช่ไฟล์จริง">ภาพตัวอย่าง</MockTag>
        {docs.length > 1 ? (
          <span role="tablist" aria-label="เลือกตัวอย่างเอกสาร" className="bg-surface border-line ml-auto inline-flex rounded-full border p-0.5">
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
        ) : (
          <span className="text-muted ml-auto text-xs">{doc.label}</span>
        )}
      </div>
      <Sheet doc={doc} />
    </section>
  )
}

/** One sheet of paper: the form of a Thai official document, small enough to read beside the task. */
function Sheet({ doc }: { doc: DocSampleDto }) {
  const memo = doc.form === "memo"
  const headed = doc.form === "order" || doc.form === "notice"
  return (
    <div className="doc-sheet relative mx-auto max-w-[620px] overflow-hidden px-6 py-6 text-[13px] leading-[1.75] sm:px-9 sm:py-8">
      <span className="doc-watermark" aria-hidden>
        ตัวอย่าง
      </span>
      {doc.stamp ? (
        <span className="doc-stamp" aria-label="ตราประทับลงรับ">
          {doc.stamp}
        </span>
      ) : null}
      {memo ? (
        <>
          <p className="text-center text-[19px] font-bold">บันทึกข้อความ</p>
          <dl className="mt-3 grid gap-x-3 gap-y-0.5 sm:grid-cols-[auto_1fr]">
            <dt className="font-bold">ส่วนราชการ</dt>
            <dd className="doc-line">{doc.from}</dd>
            <dt className="font-bold">ที่</dt>
            <dd className="doc-line flex flex-wrap justify-between gap-x-6">
              <span>{doc.no}</span>
              <span>
                <b className="font-bold">วันที่</b> {doc.date}
              </span>
            </dd>
            <dt className="font-bold">เรื่อง</dt>
            <dd className="doc-line">{doc.subject}</dd>
          </dl>
          <p className="mt-3">เรียน {doc.to}</p>
        </>
      ) : headed ? (
        <>
          <span className="doc-emblem mx-auto" aria-hidden />
          <p className="mt-2 text-center text-[16px] font-bold">
            {FORM_NAME[doc.form]}
            {doc.from}
          </p>
          {doc.no ? <p className="text-center">{doc.no}</p> : null}
          <p className="text-center font-bold">เรื่อง {doc.subject}</p>
          <p className="text-muted my-1 text-center" aria-hidden>
            ─────────────
          </p>
        </>
      ) : doc.form === "form" ? (
        <>
          <p className="text-muted text-right text-xs">{doc.no}</p>
          <p className="mt-1 text-center text-[15px] font-bold">{doc.subject}</p>
          <p className="mt-2 text-right">วันที่ {doc.date}</p>
          <p className="mt-1">เรียน {doc.to}</p>
        </>
      ) : (
        <>
          <div className="flex items-start justify-between gap-4">
            <span>ที่ {doc.no}</span>
            <span className="doc-emblem" aria-hidden />
            <span className="text-right">{doc.from}</span>
          </div>
          <p className="mt-3 text-center sm:pl-[40%] sm:text-left">{doc.date}</p>
          <p className="mt-2">
            <b className="font-bold">เรื่อง</b> {doc.subject}
          </p>
          <p>
            <b className="font-bold">เรียน</b> {doc.to}
          </p>
        </>
      )}
      <div className="mt-2 flex flex-col gap-1.5">
        {doc.body.map((p) => (
          <p key={p} className="indent-10 text-pretty">
            {p}
          </p>
        ))}
      </div>
      {headed ? <p className="mt-3 text-center">{doc.form === "order" ? "สั่ง" : "ประกาศ"} ณ วันที่ {doc.date}</p> : null}
      <div className="mt-6 ml-auto w-fit min-w-[46%] text-center">
        <p className="text-faint" aria-hidden>
          (ลงชื่อ) ..............................................
        </p>
        <p>{doc.signer}</p>
      </div>
    </div>
  )
}
