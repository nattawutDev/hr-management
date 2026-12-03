"use client"

import { House, RefreshCw, TriangleAlert } from "lucide-react"
import { useEffect } from "react"
import { Button, LinkButton } from "@/shared/ui/button"

/** A page that failed to load: say so plainly, offer to try again or go home. The top bar stays usable. */
export default function PageError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])
  return (
    <section className="bg-surface border-line shadow-soft mx-auto mt-6 flex w-full max-w-lg flex-col items-center gap-3 rounded-card border px-6 py-10 text-center">
      <span className="bg-warn-bg text-warn grid size-14 place-items-center rounded-full">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="text-xl font-bold">หน้านี้โหลดไม่สำเร็จ</h1>
      <p className="text-muted text-[13px]">ระบบหลังบ้านอาจกำลังเริ่มทำงานหรือเชื่อมต่อฐานข้อมูลไม่ได้ชั่วคราว ลองอีกครั้งได้เลย</p>
      {error.digest ? <p className="text-faint font-mono text-xs">รหัสอ้างอิง {error.digest}</p> : null}
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        <Button onClick={() => retry()}>
          <RefreshCw className="size-4" aria-hidden />
          ลองอีกครั้ง
        </Button>
        <LinkButton href="/">
          <House className="size-4" aria-hidden />
          กลับหน้าหลัก
        </LinkButton>
      </div>
    </section>
  )
}
