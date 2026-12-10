// Ported from the MFA POC apps/web/src/features/connect/model/org-layout.ts (read-only source), adapted to HR's org data.
// The open part of the unit tree in, a box per card and a connector per line out. Pure, so the canvas can tween both
// between two layouts and the minimap can draw the same picture small. Top-down ("v") rows the sub-units under their
// parent; left to right ("h") is the same algorithm on the tree turned on its side. Dropped from the source: the
// mission-cluster frames and the "preferred orientation" measurement (HR has no clusters; the chart opens top-down).

export type Box = { x: number; y: number; w: number; h: number }
export type LayoutTree = { id: string; w: number; h: number; children: LayoutTree[] }
/** How a card's connector reaches it: in a row under the parent, in a stack on a spine, or a row that ends in a stack. */
export type Route = "row" | "stack" | "rowStack"
export type Link = { parentId: string; route: Route }
/** "v" top-down (the root on top) · "h" left to right (the root on the left). */
export type Orientation = "v" | "h"

export type Layout = {
  boxes: Map<string, Box>
  links: Map<string, Link>
  depth: Map<string, number>
  width: number
  height: number
}

const GAP_X = 32
const GAP_Y = 64
const STACK_GAP = 28
const STACK_INDENT = 40
/** Left to right: siblings stand closer than cards in a row; the levels keep room for the elbow. */
const H_SIBLING_GAP = 20
const H_LEVEL_GAP = 72
/** The spine's distance left of the stacked cards. */
const SPINE_OFFSET = 18
/** The most cards in one column where a unit near the top spreads its sub-units over several columns. */
const STACK_ROWS = 4

type Gaps = { sibling: number; level: number; stack: boolean }
type Measured = { width: number; height: number; place: (left: number, top: number) => void }

const flipBox = (box: Box): Box => ({ x: box.y, y: box.x, w: box.h, h: box.w })
const flipTree = (node: LayoutTree): LayoutTree => ({
  id: node.id,
  w: node.h,
  h: node.w,
  children: node.children.map(flipTree),
})

export function layoutTree(root: LayoutTree, orientation: Orientation = "v"): Layout {
  if (orientation === "h") {
    const turned = layoutDown(flipTree(root), { sibling: H_SIBLING_GAP, level: H_LEVEL_GAP, stack: false })
    return {
      ...turned,
      boxes: new Map([...turned.boxes].map(([id, box]) => [id, flipBox(box)])),
      width: turned.height,
      height: turned.width,
    }
  }
  return layoutDown(root, { sibling: GAP_X, level: GAP_Y, stack: true })
}

function layoutDown(root: LayoutTree, gaps: Gaps): Layout {
  const boxes = new Map<string, Box>()
  const links = new Map<string, Link>()
  const depth = new Map<string, number>()

  const measure = (node: LayoutTree, level: number): Measured => {
    depth.set(node.id, level)
    const kids = node.children
    if (kids.length === 0)
      return {
        width: node.w,
        height: node.h,
        place: (left, top) => boxes.set(node.id, { x: left, y: top, w: node.w, h: node.h }),
      }

    // Top-down, sub-units stand in columns under their unit, each card indented from a spine on its left, and an
    // open sub-unit carries its own column under it: an indented list drawn as a chart. Opening a unit pushes
    // down what stands below it and nothing moves sideways, so the chart stays about as wide as the frame and is
    // read by scrolling down. The office itself spreads its units over several columns (four cards each, or one
    // card each when there are few).
    if (gaps.stack) {
      const parts = kids.map((kid) => ({ id: kid.id, m: measure(kid, level + 1) }))
      const perColumn = level > 0 ? parts.length : parts.length <= STACK_ROWS ? 1 : Math.ceil(parts.length / Math.ceil(parts.length / STACK_ROWS))
      const columns: Measured[] = []
      for (let i = 0; i < parts.length; i += perColumn) {
        const part = parts.slice(i, i + perColumn)
        columns.push({
          width: STACK_INDENT + Math.max(...part.map((k) => k.m.width)),
          height: part.reduce((sum, k) => sum + k.m.height, 0) + STACK_GAP * (part.length - 1),
          place: (left, top) => {
            let y = top
            for (const k of part) {
              k.m.place(left + STACK_INDENT, y)
              y += k.m.height + STACK_GAP
            }
          },
        })
      }
      if (level > 0) {
        // One column: the spine drops straight from the card's left side.
        const column = columns[0]!
        for (const k of parts) links.set(k.id, { parentId: node.id, route: "stack" })
        return {
          width: Math.max(node.w, column.width),
          height: node.h + STACK_GAP + column.height,
          place: (left, top) => {
            boxes.set(node.id, { x: left, y: top, w: node.w, h: node.h })
            column.place(left, top + node.h + STACK_GAP)
          },
        }
      }
      for (const k of parts) links.set(k.id, { parentId: node.id, route: "rowStack" })
      const rowWidth = columns.reduce((sum, c) => sum + c.width, 0) + gaps.sibling * (columns.length - 1)
      const width = Math.max(node.w, rowWidth)
      return {
        width,
        height: node.h + gaps.level + Math.max(...columns.map((c) => c.height)),
        place: (left, top) => {
          boxes.set(node.id, { x: left + (width - node.w) / 2, y: top, w: node.w, h: node.h })
          let x = left + (width - rowWidth) / 2
          for (const c of columns) {
            c.place(x, top + node.h + gaps.level)
            x += c.width + gaps.sibling
          }
        },
      }
    }

    // Left to right: the plain tree, every sub-unit in a row beside its unit.
    const inRow = kids
    const items: Measured[] = inRow.map((kid) => measure(kid, level + 1))
    for (const kid of inRow) links.set(kid.id, { parentId: node.id, route: "row" })
    const rowWidth = items.reduce((sum, item) => sum + item.width, 0) + gaps.sibling * (items.length - 1)
    const width = Math.max(node.w, rowWidth)
    const height = node.h + gaps.level + Math.max(...items.map((item) => item.height))
    return {
      width,
      height,
      place: (left, top) => {
        boxes.set(node.id, { x: left + (width - node.w) / 2, y: top, w: node.w, h: node.h })
        let x = left + (width - rowWidth) / 2
        for (const item of items) {
          item.place(x, top + node.h + gaps.level)
          x += item.width + gaps.sibling
        }
      },
    }
  }

  const measured = measure(root, 0)
  measured.place(0, 0)
  return { boxes, links, depth, width: measured.width, height: measured.height }
}

/** The smallest box round every card. */
export function bounds(boxes: Iterable<Box>): Box {
  let x0 = Infinity
  let y0 = Infinity
  let x1 = -Infinity
  let y1 = -Infinity
  for (const box of boxes) {
    x0 = Math.min(x0, box.x)
    y0 = Math.min(y0, box.y)
    x1 = Math.max(x1, box.x + box.w)
    y1 = Math.max(y1, box.y + box.h)
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : { x: 0, y: 0, w: 0, h: 0 }
}

/** A polyline with its corners rounded (radius r, less where a leg is short). */
function roundedPath(points: readonly [number, number][], r = 12): string {
  const unique = points.filter((p, i) => i === 0 || p[0] !== points[i - 1]![0] || p[1] !== points[i - 1]![1])
  const clean = unique.filter((p, i) => {
    if (i === 0 || i === unique.length - 1) return true
    const [px, py] = unique[i - 1]!
    const [nx, ny] = unique[i + 1]!
    return (p[0] - px) * (ny - p[1]) !== (p[1] - py) * (nx - p[0])
  })
  if (clean.length < 2) return ""
  let d = `M${clean[0]![0]},${clean[0]![1]}`
  for (let i = 1; i < clean.length - 1; i++) {
    const [px, py] = clean[i - 1]!
    const [cx, cy] = clean[i]!
    const [nx, ny] = clean[i + 1]!
    const inLen = Math.hypot(cx - px, cy - py)
    const outLen = Math.hypot(nx - cx, ny - cy)
    const radius = Math.min(r, inLen / 2, outLen / 2)
    const ax = cx - ((cx - px) / inLen) * radius
    const ay = cy - ((cy - py) / inLen) * radius
    const bx = cx + ((nx - cx) / outLen) * radius
    const by = cy + ((ny - cy) / outLen) * radius
    d += ` L${ax},${ay} Q${cx},${cy} ${bx},${by}`
  }
  const last = clean[clean.length - 1]!
  return `${d} L${last[0]},${last[1]}`
}

/** The corners of the line from a parent to a child laid out top-down, the bus `levelGap / 2` below the parent. */
function connectorPoints(parent: Box, child: Box, route: Route, levelGap: number): [number, number][] {
  const px = parent.x + parent.w / 2
  const pb = parent.y + parent.h
  const bus = pb + levelGap / 2
  if (route === "row") {
    const cx = child.x + child.w / 2
    return [[px, pb], [px, bus], [cx, bus], [cx, child.y]]
  }
  const spine = child.x - SPINE_OFFSET
  const mid = child.y + child.h / 2
  if (route === "stack") {
    const start = Math.min(Math.max(spine, parent.x + 12), parent.x + parent.w - 12)
    return [[start, pb], [start, mid], [child.x, mid]]
  }
  return [[px, pb], [px, bus], [spine, bus], [spine, mid], [child.x, mid]]
}

/** The line from a parent's card to a sub-unit's, from the boxes as they stand (mid-tween too): top-down from the
 *  parent's foot to the child's head; left to right from the parent's right side to the child's left. */
export function connector(parent: Box, child: Box, route: Route, orientation: Orientation): string {
  if (orientation === "h")
    return roundedPath(
      connectorPoints(flipBox(parent), flipBox(child), route, H_LEVEL_GAP).map(([x, y]) => [y, x] as [number, number]),
    )
  return roundedPath(connectorPoints(parent, child, route, GAP_Y))
}
