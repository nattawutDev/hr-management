import { WorkSystemView } from "@/features/work/system-view"

/** One part of a system, as the side menu's third level names it (the SA's sheet "Side Bar", 21 Dec 2026). */
export default async function WorkPartPage({ params, searchParams }: { params: Promise<{ system: string; part: string }>; searchParams: Promise<{ show?: string }> }) {
  const [{ system, part }, { show }] = await Promise.all([params, searchParams])
  return <WorkSystemView system={system} part={part} show={show} />
}
