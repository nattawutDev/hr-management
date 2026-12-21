import type { ReactNode } from "react"
import { AppShell } from "@/features/shell/app-shell"
import { TooltipLayer } from "@/shared/ui/tooltip-layer"

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <AppShell>
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8 lg:py-8">{children}</main>
        {/* [mock] Until 21 Dec 2026 a footer said the data is invented and where to change role; the lead had the mock labels taken off the screens. */}
      </AppShell>
      <TooltipLayer />
    </>
  )
}
