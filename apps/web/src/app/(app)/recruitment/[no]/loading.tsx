import { PageSkeleton } from "@/shared/ui/skeleton"

/** One case: stepper, work column, history column. Mounted fresh when a case opens, so it shows even from the list. */
export default function Loading() {
  return <PageSkeleton variant="detail" />
}
