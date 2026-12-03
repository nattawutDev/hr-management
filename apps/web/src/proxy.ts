import { DEFAULT_ROLE, ROLE_COOKIE, RoleKey } from "@mofhr/contracts"
import { type NextRequest, NextResponse } from "next/server"
import { can, pageOf } from "./features/shell/role-views"

/**
 * A page the current role may not see is answered with the no-access page, at the same address.
 * [mock] The role comes from the demo switcher's cookie; the real system would read the signed-in person.
 */
export function proxy(request: NextRequest) {
  // A server action posts to the page it was called from; let it through, the role menu then moves on.
  if (request.headers.has("next-action")) return NextResponse.next()
  const page = pageOf(request.nextUrl.pathname)
  if (!page) return NextResponse.next()
  const parsed = RoleKey.safeParse(request.cookies.get(ROLE_COOKIE)?.value)
  const role = parsed.success ? parsed.data : DEFAULT_ROLE
  if (can(role, page)) return NextResponse.next()
  const url = request.nextUrl.clone()
  url.pathname = "/no-access"
  url.search = `?page=${page}`
  return NextResponse.rewrite(url)
}

export const config = {
  // Pages only: never static files, images or Next's own routes.
  matcher: ["/((?!_next/|avatars/|brand/|favicon|.*\\.[a-z0-9]+$).*)"],
}
