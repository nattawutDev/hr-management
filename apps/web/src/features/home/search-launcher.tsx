"use client"

import { Search } from "lucide-react"
import { useEffect, useState } from "react"

/**
 * The search box of the home page. It is the door to the same search as ⌘K (features/shell/command-palette.tsx):
 * a press opens that dialog, so there is one search in the system, not two.
 */
export function SearchLauncher({ hint }: { hint: string }) {
  // "⌘K" on a Mac, "Ctrl K" elsewhere; decided after mount, the server cannot know.
  const [keys, setKeys] = useState("⌘K")
  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setKeys("Ctrl K")
  }, [])
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("mofhr:search"))}
      data-tip={"พิมพ์ชื่อคน เลขงานสรรหา ทักษะ หรือชื่อหน้า แล้วกด Enter\nเปิดได้จากทุกหน้าด้วย ⌘K หรือ Ctrl+K"}
      className="glass-strong border-glass-edge shadow-soft hover:shadow-raised hover:border-lavender-300 focus-visible:ring-selected group flex h-14 w-full items-center gap-3 rounded-full border pr-3 pl-5 text-left transition-[box-shadow,border-color,scale] duration-300 ease-fluid focus-visible:ring-4 focus-visible:outline-none active:scale-[0.99] lg:w-[480px]"
    >
      <Search className="text-primary size-5 shrink-0" aria-hidden />
      <span className="text-muted min-w-0 flex-1 truncate text-[15px]">{hint}</span>
      <kbd className="border-line bg-surface text-ink-2 rounded-control hidden shrink-0 border px-2 py-1 font-mono text-[11px] font-semibold sm:block">{keys}</kbd>
    </button>
  )
}
