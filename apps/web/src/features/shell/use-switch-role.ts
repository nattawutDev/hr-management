"use client"

import type { RoleKey } from "@mofhr/contracts"
import { usePathname, useRouter } from "next/navigation"
import { useCallback } from "react"
import { chooseRole } from "./actions"
import { landing, mayOpen } from "./role-views"

/** [mock] Act as another role. If that role may not see the page you are on, go to its part of it, or to its home page. */
export function useSwitchRole(): (role: RoleKey) => Promise<void> {
  const path = usePathname()
  const router = useRouter()
  return useCallback(
    async (role: RoleKey) => {
      await chooseRole(role)
      const to = landing(role, path)
      if (to) router.push(to)
      else if (!mayOpen(role, path)) router.push("/")
    },
    [path, router],
  )
}
