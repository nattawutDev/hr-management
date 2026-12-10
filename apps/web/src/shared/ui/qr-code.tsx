import { encodeQr, qrPath } from "@mofhr/contracts"

/**
 * A QR code of `value`, drawn as one path. The module colour is the text colour, on white: a code must stay dark on
 * light to be read, so the white ground is part of the picture, not a theme choice.
 */
export function QrCode({ value, label, className }: { value: string; label: string; className?: string }) {
  const { d, size } = qrPath(encodeQr(value))
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={className}>
      <rect width={size} height={size} fill="var(--paper)" />
      <path d={d} fill="var(--paper-ink)" />
    </svg>
  )
}
