import "server-only"
import { headers } from "next/headers"

/** The address this site is being reached at, for a link that leaves the page (the QR code of a record). */
export async function siteOrigin(): Promise<string> {
  const h = await headers()
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3200"
  const proto = h.get("x-forwarded-proto") ?? (/^(localhost|127\.|\[::1\])/.test(host) ? "http" : "https")
  return `${proto.split(",")[0]}://${host.split(",")[0]}`
}
