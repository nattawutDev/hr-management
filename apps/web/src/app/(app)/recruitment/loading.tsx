import { PageSkeleton } from "@/shared/ui/skeleton"

/** The list, shown also when coming back to it from a detail page (the detail has its own, nearer fallback). */
export default function Loading() {
  return <PageSkeleton />
}
