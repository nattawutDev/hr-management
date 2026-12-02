/** A rule of the domain was broken. `code` is stable and is what the web maps to a message. */
export class DomainError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}
export const notFound = (what: string) => new DomainError("not_found", 404, `ไม่พบ${what}`)
