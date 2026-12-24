import type { WorkFieldDto } from "@mofhr/contracts"

/** The look of a line to type in on the engine's forms; every field of a row stands as high as its neighbours. */
export const INPUT = "border-line bg-surface focus:border-primary focus:ring-selected rounded-control w-full border px-3 py-2 text-[14px] outline-none focus:ring-4 min-h-10.5"

/** Whether a field takes the whole line of a form: a long text, a file, and what would be cut at half of it. */
export const isWide = (f: WorkFieldDto): boolean => f.kind === "long" || f.kind === "file" || f.options.some((o) => o.length > 45) || (f.kind === "auto" && f.value.length > 45)
