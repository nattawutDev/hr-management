import { WorkSystemView } from "@/features/work/system-view"

/** The page of one of the systems of the work engine: all its work (`WorkSystemView`); `?person=` opens a person's month beside the time and leave pages. */
export default async function WorkSystemPage({ params, searchParams }: { params: Promise<{ system: string }>; searchParams: Promise<{ show?: string; person?: string; month?: string }> }) {
  const [{ system }, { show, person, month }] = await Promise.all([params, searchParams])
  return <WorkSystemView system={system} show={show} person={person} month={month} />
}
