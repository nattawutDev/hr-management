"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/shared/lib/cn"

const ITEMS = [
  { href: "/", label: "หน้าหลัก" },
  { href: "/tasks", label: "งานของฉัน" },
  { href: "/people", label: "ทะเบียนประวัติ" },
  { href: "/org", label: "โครงสร้างและอัตรากำลัง" },
  { href: "/recruitment", label: "สรรหาและบรรจุ" },
  { href: "/insight/dashboard", label: "ภาพรวมผู้บริหาร" },
  { href: "/insight/matching", label: "จับคู่ตำแหน่ง" },
]

export function NavLinks() {
  const path = usePathname()
  return (
    <nav aria-label="เมนูหลัก" className="flex min-w-0 flex-1 items-stretch gap-0.5 overflow-x-auto xl:gap-1.5 2xl:justify-center">
      {ITEMS.map((item) => {
        const on = item.href === "/" ? path === "/" : path.startsWith(item.href)
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={cn("flex items-center border-b-2 px-2 text-[13.5px] whitespace-nowrap", on ? "border-primary text-primary font-bold" : "text-muted hover:text-ink border-transparent")}
          >
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
