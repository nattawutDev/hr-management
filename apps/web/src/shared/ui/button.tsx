import Link from "next/link"
import type { ButtonHTMLAttributes, ReactNode } from "react"
import { cn } from "@/shared/lib/cn"

export type Variant = "primary" | "outline" | "danger" | "quiet" | "inverse" | "inverse-outline" | "inverse-quiet"
export type Size = "md" | "sm" | "lg"

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap transition-[background-color,border-color,color,box-shadow,scale] duration-150 active:scale-[0.97] disabled:active:scale-100 disabled:bg-surface-muted disabled:text-faint disabled:border-line"
const VARIANT: Record<Variant, string> = {
  primary: "bg-primary text-primary-fg border border-primary hover:bg-primary-hover shadow-soft hover:shadow-raised",
  outline: "bg-surface text-ink border border-line-strong hover:bg-surface-muted",
  danger: "bg-danger text-primary-fg border border-danger hover:opacity-90",
  quiet: "text-primary hover:bg-selected border border-transparent",
  // White on the navy hero.
  inverse: "bg-surface text-primary border border-surface hover:bg-selected shadow-raised",
  // Beside it on navy: the second choice, and the way out.
  "inverse-outline": "text-primary-fg border border-glass-dark-edge hover:bg-glass-dark-hover",
  "inverse-quiet": "text-primary-fg border border-transparent hover:bg-glass-dark-hover",
}
const SIZE: Record<Size, string> = { lg: "h-11 px-5 text-[15px]", md: "h-10 px-4 text-sm", sm: "h-8 px-3 text-[13px]" }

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

export function LinkButton({ href, variant = "outline", size = "md", className, tip, children }: { href: string; variant?: Variant; size?: Size; className?: string; tip?: string; children: ReactNode }) {
  return (
    <Link href={href} data-tip={tip} className={buttonClass(variant, size, className)}>
      {children}
    </Link>
  )
}
