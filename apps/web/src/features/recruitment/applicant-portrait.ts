/**
 * [mock] A portrait for an invented applicant, who has no record and so no picture of their own: from the pool the
 * staff use, by the title in the name (นาย, or นาง / นางสาว) and the number at the end of the applicant's id, so the
 * same person always has the same face (the lead, 11 Dec 2026: every mock person has a picture). Mirrors the API's
 * `portraitOf`. Graduates sitting an exam get the young faces; experts, the middle-aged ones as well.
 */
const PORTRAITS = {
  graduate: { f: ["it-f-1", "prof-f-1", "it-f-2", "prof-f-2", "it-f-3"], m: ["it-m-1", "prof-m-1", "it-m-2", "prof-m-2", "it-m-3"] },
  expert: { f: ["it-f-1", "dir-f-1", "prof-f-1", "dir-f-2", "it-f-2", "dir-f-3", "prof-f-2"], m: ["it-m-1", "dir-m-1", "prof-m-1", "dir-m-2", "it-m-2", "dir-m-4", "prof-m-2"] },
}

export function applicantPortrait(id: string, name: string, kind: keyof typeof PORTRAITS): string {
  const list = PORTRAITS[kind][/^(นางสาว|นาง)/.test(name) ? "f" : "m"]
  return `/avatars/pool/${list[Number(/\d+$/.exec(id)?.[0] ?? 0) % list.length]}.jpg`
}
