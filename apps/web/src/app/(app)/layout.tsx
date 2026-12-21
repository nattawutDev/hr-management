import type { ReactNode } from "react"
import { AppShell } from "@/features/shell/app-shell"
import { MockTag } from "@/shared/ui/pill"
import { TooltipLayer } from "@/shared/ui/tooltip-layer"

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        <footer className="text-muted mx-auto flex w-full max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-10 text-xs lg:px-8 print:hidden">
          <MockTag>ระบบต้นแบบ (POC)</MockTag>
          <span>โครงสร้าง ตำแหน่ง รายชื่อ และบัญชีผู้สอบแข่งขันได้ เป็นข้อมูลสมมติเพื่อสาธิต · สลับบทบาทหรือเริ่มข้อมูลสาธิตใหม่ได้จากเมนูรูปโปรไฟล์มุมขวาบน</span>
        </footer>
      </AppShell>
      <TooltipLayer />
    </>
  )
}
