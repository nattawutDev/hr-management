/** What a `Select` offers. Not a client file: the pages, which run on the server, build the options. */
export interface Option {
  value: string
  label: string
  /** A quieter second line: a person's post and unit, a post's holder. It is searched too. */
  hint?: string
  /** Given (null when there is no picture), the row is a person and shows their face. */
  photo?: string | null
  /** The heading the row stands under; rows of one heading come together. */
  group?: string
  /** How many things a filter's choice keeps, at the end of the row. */
  count?: number
}
export type Options = readonly (string | Option)[]

/** People as options: the face and the name, then the post and the unit. */
export const peopleOptions = (people: readonly { id: string; name: string; title?: string; unit?: string; photo?: string | null }[]): Option[] =>
  people.map((p) => ({ value: p.id, label: p.name, hint: [p.title, p.unit].filter(Boolean).join(" · ") || undefined, photo: p.photo ?? null }))
/** Said in the search of a list of people. */
export const PEOPLE_SEARCH = "ค้นหาชื่อ ตำแหน่ง หรือสังกัด"
