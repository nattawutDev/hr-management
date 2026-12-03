"use client"

import { Check, Send } from "lucide-react"
import { useState } from "react"

/**
 * [mock] Another department's staff record is personal data: the real system would send a request through the
 * Integration Hub and show the profile once that department agrees (PDPA). Here the request is only shown as sent.
 */
export function RequestAccess({ dept }: { dept: string }) {
  const [sent, setSent] = useState(false)
  if (sent)
    return (
      <span className="text-ok inline-flex items-center gap-1.5 text-[13px] font-semibold" data-tip={`จำลอง: ส่งคำขอถึง ${dept} แล้ว ระบบจริงจะแจ้งเมื่ออนุมัติ`}>
        <Check className="size-4" aria-hidden />
        ส่งคำขอแล้ว · รอ{dept}
      </span>
    )
  return (
    <button
      type="button"
      onClick={() => setSent(true)}
      data-tip={`ข้อมูลบุคลากรของ${dept}เป็นข้อมูลส่วนบุคคล\nต้องขอผ่าน Integration Hub ตามสิทธิ์ (PDPA) ก่อนเปิดดูโปรไฟล์เต็ม`}
      className="text-primary hover:bg-selected inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-semibold transition-colors active:scale-[0.97]"
    >
      <Send className="size-3.5" aria-hidden />
      ขอข้อมูลข้ามกรม
    </button>
  )
}
