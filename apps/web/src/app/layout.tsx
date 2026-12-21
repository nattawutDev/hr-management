import type { Metadata } from "next"
import { Sarabun } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

// One typeface for the screens and the official papers: Sarabun, the open form of TH Sarabun, the typeface the cabinet
// set for official papers. The lead chose it on 21 Dec 2026 from the team's Figma option T1 ("สุภาพ คุ้นตาราชการ"),
// after finding IBM Plex Sans Thai Looped, the Figma's text styles, too playful ("ติดเล่นเกินไป") for a ministry.
const sarabun = Sarabun({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-sarabun", display: "swap" })

export const metadata: Metadata = { title: "MOF-HR", description: "ระบบบริหารทรัพยากรบุคคล สำนักงานปลัดกระทรวงการคลัง (POC)" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Next turns the smooth scrolling off during route changes, so a new page opens at its top.
    <html lang="th" className={sarabun.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
