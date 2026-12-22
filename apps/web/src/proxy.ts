import { DEFAULT_ROLE, ROLE_COOKIE, RoleKey } from "@mofhr/contracts"
import { type NextRequest, NextResponse } from "next/server"
import { landing, mayOpen, pageOf } from "./shared/lib/access"

/**
 * A page the current role may not see is answered with the no-access page, at the same address.
 * [mock] The role comes from the demo switcher's cookie; the real system would read the signed-in person.
 */
export function proxy(request: NextRequest) {
  // A server action posts to the page it was called from; let it through, the role menu then moves on.
  if (request.headers.has("next-action")) return NextResponse.next()
  // Links all over the site name what holds a post as /recruitment/<no>. A case (R…) lives there; an exam (E…) and a
  // special selection (S…, G… for the scholars) have their own screens.
  const held = /^\/recruitment\/([ESG])(\d{3})$/.exec(request.nextUrl.pathname)
  if (held) {
    const url = request.nextUrl.clone()
    url.pathname = held[1] === "E" ? `/recruitment/exams/E${held[2]}` : "/recruitment/special"
    url.search = held[1] === "G" ? "?type=scholar" : ""
    return NextResponse.redirect(url)
  }
  const page = pageOf(request.nextUrl.pathname)
  if (!page) return NextResponse.next()
  const parsed = RoleKey.safeParse(request.cookies.get(ROLE_COOKIE)?.value)
  const role = parsed.success ? parsed.data : DEFAULT_ROLE
  const url = request.nextUrl.clone()
  // a role that has only a part of what is at this address goes to that part, with whatever the link asked for
  const to = landing(role, request.nextUrl.pathname)
  if (to) {
    url.pathname = to
    return NextResponse.redirect(url)
  }
  if (mayOpen(role, request.nextUrl.pathname)) return NextResponse.next()
  url.pathname = "/no-access"
  url.search = `?page=${page}`
  return NextResponse.rewrite(url)
}

export const config = {
  // Pages only: never static files, images or Next's own routes.
  matcher: ["/((?!_next/|avatars/|brand/|favicon|.*\\.[a-z0-9]+$).*)"],
}
