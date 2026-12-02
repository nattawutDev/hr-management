import type { ReactNode } from "react"
import { resetDemo } from "@/features/shell/actions"
import { TopBar } from "@/features/shell/top-bar"
import { MockTag } from "@/shared/ui/pill"

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <TopBar />
      <main className="mx-auto flex max-w-[1440px] flex-col gap-5 px-4 py-6 lg:px-6">{children}</main>
      <footer className="text-muted mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-10 text-xs lg:px-6 print:hidden">
        <MockTag>ระบบต้นแบบ (POC)</MockTag>
        <span>โครงสร้าง ตำแหน่ง รายชื่อ และบัญชีผู้สอบแข่งขันได้ เป็นข้อมูลสมมติเพื่อสาธิต</span>
        <form action={resetDemo} className="ml-auto">
          <button type="submit" className="hover:text-ink underline underline-offset-2">
            เริ่มข้อมูลสาธิตใหม่
          </button>
        </form>
      </footer>
    </>
  )
}
