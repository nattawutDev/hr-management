"use client"

import type { RoleKey } from "@mofhr/contracts"
import { usePathname, useRouter } from "next/navigation"
import { useCallback } from "react"
import { chooseRole } from "./actions"
import { can, pageOf } from "./role-views"

/** [mock] Act as another role. If that role may not see the page you are on, go to its home page. */
export function useSwitchRole(): (role: RoleKey) => Promise<void> {
  const path = usePathname()
  const router = useRouter()
  return useCallback(
    async (role: RoleKey) => {
      await chooseRole(role)
      const page = pageOf(path)
      if (page && !can(role, page)) router.push("/")
    },
    [path, router],
  )
}
