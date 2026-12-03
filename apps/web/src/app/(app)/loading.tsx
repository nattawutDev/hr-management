import { PageSkeleton } from "@/shared/ui/skeleton"

/** Shown the moment a menu item is clicked, while the page reads the API (about 200 ms a query). */
export default function Loading() {
  return <PageSkeleton />
}
