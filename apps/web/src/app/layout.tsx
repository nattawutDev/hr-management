import type { Metadata } from "next"
import { IBM_Plex_Sans_Thai } from "next/font/google"
import type { ReactNode } from "react"
import "./globals.css"

const plex = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" })

export const metadata: Metadata = { title: "MOF-HR", description: "ระบบบริหารทรัพยากรบุคคล สำนักงานปลัดกระทรวงการคลัง (POC)" }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // data-scroll-behavior: Next turns the smooth scrolling off during route changes, so a new page opens at its top.
    <html lang="th" className={plex.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  )
}
