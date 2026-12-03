"use client"

import { Download } from "lucide-react"
import { Button } from "@/shared/ui/button"

/** "ดาวน์โหลด PDF" of the W7 screen: the browser's print dialog, where "Save as PDF" is one choice. */
export function PrintButton({ label = "ดาวน์โหลด PDF", tip }: { label?: string; tip?: string }) {
  return (
    <Button variant="outline" onClick={() => window.print()} data-tip={tip}>
      <Download className="size-4" aria-hidden />
      {label}
    </Button>
  )
}
