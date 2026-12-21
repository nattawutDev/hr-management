import "server-only"
import { DEFAULT_ROLE, ROLE_COOKIE, ROLE_HEADER, type ProblemDto, RoleKey } from "@mofhr/contracts"
import { cookies } from "next/headers"
import { notFound } from "next/navigation"

const API_URL = process.env.API_URL ?? "http://127.0.0.1:3201"

/** The role chosen in the switcher. It lives in a cookie and travels to the API as a header. */
export async function currentRole(): Promise<RoleKey> {
  const parsed = RoleKey.safeParse((await cookies()).get(ROLE_COOKIE)?.value)
  return parsed.success ? parsed.data : DEFAULT_ROLE
}

export class ApiError extends Error {
  constructor(readonly problem: ProblemDto) {
    super(problem.title)
  }
}

/**
 * Call the API from the server as the current role, or as the role given in `as` (the menu's starting point of what is
 * new reads every waiting step as สบค.). The browser never talks to the API itself.
 */
export async function api<T>(path: string, init?: { method?: "GET" | "POST" | "PUT"; body?: unknown; as?: RoleKey }): Promise<T> {
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    method: init?.method ?? "GET",
    headers: { [ROLE_HEADER]: init?.as ?? (await currentRole()), ...(init?.body !== undefined ? { "content-type": "application/json" } : {}) },
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  })
  if (!res.ok) {
    const problem = (await res.json().catch(() => null)) as ProblemDto | null
    throw new ApiError(problem ?? { type: "urn:mofhr:unreachable", title: "ติดต่อระบบหลังบ้านไม่ได้", status: res.status, code: "unreachable" })
  }
  return (res.status === 204 ? undefined : await res.json()) as T
}

/** For a detail page: a 404 from the API becomes the not-found page; any other error is thrown on. */
export function notFoundOn404(e: unknown): never {
  if (e instanceof ApiError && e.problem.status === 404) notFound()
  throw e
}
