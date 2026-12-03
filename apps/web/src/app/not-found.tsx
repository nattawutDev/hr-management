import { House } from "lucide-react"
import Image from "next/image"
import { LinkButton } from "@/shared/ui/button"

/** An address the app does not have. */
export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <section className="glass-strong border-glass-edge shadow-float flex w-full max-w-md flex-col items-center gap-3 rounded-card border px-6 py-10 text-center">
        <Image src="/brand/mof-seal.png" alt="ตรากระทรวงการคลัง" width={56} height={56} />
        <h1 className="text-xl font-bold">ไม่พบหน้านี้</h1>
        <p className="text-muted text-[13px]">ที่อยู่ที่เปิดไม่มีในระบบ MOF-HR</p>
        <LinkButton href="/" variant="primary" className="mt-2">
          <House className="size-4" aria-hidden />
          กลับหน้าหลัก
        </LinkButton>
      </section>
    </main>
  )
}
