import Link from "next/link"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

type Variant = "primary" | "outline" | "danger" | "quiet"
type Size = "md" | "sm"

const BASE = "inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-colors disabled:bg-surface-muted disabled:text-faint disabled:border-line"
const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg border border-primary hover:bg-primary-hover",
  outline: "bg-surface text-ink border border-line-strong hover:bg-surface-muted",
  danger: "bg-danger text-primary-fg border border-danger hover:opacity-90",
  quiet: "text-primary hover:bg-selected border border-transparent",
}
const SIZE: Record<Size, string> = { md: "h-10 px-4 text-sm", sm: "h-8 px-3 text-[13px]" }

export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string): string {
  return cn(BASE, VARIANT[variant], SIZE[size], extra)
}

export function Button({ variant = "primary", size = "md", className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button type="button" className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  )
}

export function LinkButton({ href, variant = "outline", size = "md", children }: { href: string; variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link href={href} className={buttonClass(variant, size)}>
      {children}
    </Link>
  )
}
