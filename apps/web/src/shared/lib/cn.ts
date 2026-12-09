/**
 * Join class names, skipping the falsy ones. It does not resolve conflicts: when a class must win over one the
 * component already carries (px-0 over a button's own px-4), mark it important, Tailwind's way: "px-0!".
 */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ")
}
