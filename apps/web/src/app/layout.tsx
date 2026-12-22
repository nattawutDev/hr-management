import type { Metadata } from "next"
import { IBM_Plex_Sans_Thai, Sarabun } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

// The screens are set in IBM Plex Sans Thai, without loops, the typeface the prototype began with (3 Dec 2026). On
// 21 Dec 2026 the lead found the Figma's looped cut too playful ("ติดเล่นเกินไป") and chose Sarabun for everything
// (the Figma's option T1); on 22 Dec 2026 the lead asked for the first one back on the screens, papers excepted
// ("ตัวอักษรบนเว็บ ยกเว้นหนังสือราชการ ให้ลองเอากลับมาใช้ font แบบแรกที่เราทำกันมาหน่อย").
const plex = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" })

// Official papers (`.paper-page`) are set in Sarabun, the open form of TH Sarabun, the typeface the cabinet set for them.
const sarabun = Sarabun({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-sarabun", display: "swap" })

export const metadata: Metadata = { title: "MOF-HR", description: "ระบบบริหารทรัพยากรบุคคล สำนักงานปลัดกระทรวงการคลัง (POC)" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Next turns the smooth scrolling off during route changes, so a new page opens at its top.
    <html lang="th" className={`${plex.variable} ${sarabun.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
