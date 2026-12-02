import type { UnitDto } from "@mofhr/contracts"

/** The unit tree as the canvas reads it: HR's counterpart of MFA's DirectoryIndex (model/directory.ts), much smaller. */
export interface OrgIndex {
  root: UnitDto
  units: UnitDto[]
  find: (id: string) => UnitDto | undefined
  children: (id: string) => UnitDto[]
  /** The units from the root down to `id`, inclusive. */
  path: (id: string) => UnitDto[]
}

export function buildIndex(units: UnitDto[]): OrgIndex | null {
  const root = units.find((u) => !u.parentId)
  if (!root) return null
  const byId = new Map(units.map((u) => [u.id, u]))
  const kids = new Map<string, UnitDto[]>()
  for (const u of units) if (u.parentId) kids.set(u.parentId, [...(kids.get(u.parentId) ?? []), u])
  return {
    root,
    units,
    find: (id) => byId.get(id),
    children: (id) => kids.get(id) ?? [],
    path: (id) => {
      const out: UnitDto[] = []
      for (let at = byId.get(id); at && !out.includes(at); at = at.parentId ? byId.get(at.parentId) : undefined) out.unshift(at)
      return out
    },
  }
}

/** The ids from a card up to the root: the line of command. */
export function lineOfCommand(id: string | null, links: Map<string, { parentId: string }>): Set<string> {
  const chain = new Set<string>()
  for (let at = id; at && !chain.has(at); at = links.get(at)?.parentId ?? null) chain.add(at)
  return chain
}
