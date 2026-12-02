"use client"

import { ROLES, type RoleKey } from "@mofhr/contracts"
import { useRef } from "react"
import { setRole } from "./actions"

/** [mock] Choose which lane of the flow to act as. Submits as soon as a role is picked. */
export function RoleSwitcher({ role }: { role: RoleKey }) {
  const form = useRef<HTMLFormElement>(null)
  return (
    <form ref={form} action={setRole}>
      <label htmlFor="role" className="sr-only">
        สาธิตในฐานะ
      </label>
      <select
        id="role"
        name="role"
        defaultValue={role}
        key={role}
        onChange={() => form.current?.requestSubmit()}
        className="text-primary hover:bg-selected -ml-1 block h-6 w-[196px] cursor-pointer truncate rounded bg-transparent px-0.5 text-xs font-semibold"
      >
        {ROLES.map((r) => (
          <option key={r.key} value={r.key}>
            {r.name}
          </option>
        ))}
      </select>
    </form>
  )
}
