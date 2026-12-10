import type { Metadata } from "next"
import { IBM_Plex_Sans_Thai, Sarabun } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

const plex = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" })

// Official documents are set in Sarabun (the open form of TH Sarabun, the typeface the cabinet set for official papers).
const sarabun = Sarabun({ subsets: ["thai", "latin"], weight: ["400", "700"], variable: "--font-doc", display: "swap" })

export const metadata: Metadata = { title: "MOF-HR", description: "ระบบบริหารทรัพยากรบุคคล สำนักงานปลัดกระทรวงการคลัง (POC)" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Next turns the smooth scrolling off during route changes, so a new page opens at its top.
    <html lang="th" className={`${plex.variable} ${sarabun.variable}`} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
