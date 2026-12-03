import { cn } from "@/shared/lib/cn"

function Bone({ className }: { className?: string }) {
  return <span className={cn("skeleton block", className)} aria-hidden />
}

/**
 * What a page looks like while its data is on the way: same blocks, same places, so the real page lands
 * without a jump. `detail` has a main column and a side column; `list` has a row of numbers and a table.
 */
export function PageSkeleton({ variant = "list" }: { variant?: "list" | "detail" }) {
  return (
    <>
      <div className="flex flex-col gap-2.5" role="status" aria-live="polite">
        <span className="sr-only">กำลังโหลด…</span>
        <Bone className="h-3.5 w-40" />
        <Bone className="h-7 w-72" />
        <Bone className="h-3.5 w-56" />
      </div>
      {variant === "list" ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="glass border-glass-edge shadow-soft flex flex-col gap-3 rounded-card border px-5 py-4">
              <Bone className="h-3.5 w-24" />
              <Bone className="h-8 w-14" />
              <Bone className="h-3 w-28" />
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-surface border-line shadow-soft grid grid-cols-3 gap-4 rounded-card border p-4 xl:grid-cols-6">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <Bone className="h-1 w-full rounded-full" />
              <Bone className="h-3.5 w-3/4" />
            </div>
          ))}
        </div>
      )}
      <div className={cn("grid items-start gap-4", variant === "detail" && "xl:grid-cols-[minmax(0,1fr)_400px]")}>
        <div className="bg-surface border-line shadow-soft flex flex-col gap-4 rounded-card border p-5">
          <Bone className="h-5 w-48" />
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-4">
              <Bone className="size-9 shrink-0 rounded-full" />
              <Bone className="h-4 flex-1" />
              <Bone className="hidden h-4 w-40 sm:block" />
              <Bone className="h-5 w-20 rounded-full" />
            </div>
          ))}
        </div>
        {variant === "detail" ? (
          <div className="bg-surface border-line shadow-soft flex flex-col gap-4 rounded-card border p-5">
            <Bone className="h-5 w-40" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex gap-3">
                <Bone className="mt-1 size-3 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Bone className="h-3 w-32" />
                  <Bone className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </>
  )
}
