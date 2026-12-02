import { cn } from "@/shared/lib/cn"
import { initial } from "@/shared/lib/format"

/**
 * A person's picture. With no picture, the first letter of the given name on a lavender disc.
 * [mock] Every portrait in the POC is AI-generated (the MFA POC's shared pool); none is of a real person.
 */
export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  if (src) {
    // Plain <img>: the files are small local JPEGs and the image optimizer is off in this POC.
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading="lazy" className={cn("bg-info-bg shrink-0 rounded-full object-cover", className ?? "size-9")} />
  }
  return (
    <span className={cn("bg-info-bg text-primary grid shrink-0 place-items-center rounded-full font-semibold", className ?? "size-9 text-sm")} aria-hidden>
      {initial(name)}
    </span>
  )
}
