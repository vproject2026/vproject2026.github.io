import type { DiagramSpec } from '../data/types'

type Box = { x: number; y: number; w: number; h: number }
export type Laid = {
  width: number
  height: number
  vertical: boolean
  boxes: Record<string, Box>
  paths: { d: string; pts: [number, number][]; clean: boolean }[]
  groups: (Box & { label: string })[]
}

/** Lays the flow left to right, or top to bottom when the container is too narrow for readable boxes. */
export function layout(spec: DiagramSpec, width: number): Laid {
  const layers = Math.max(...spec.nodes.map((n) => n.layer)) + 1
  const maxRow = Math.max(...spec.nodes.map((n) => n.row))
  const minRow = Math.min(...spec.nodes.map((n) => n.row))
  const rows = maxRow - minRow + 1
  const grouped = !!spec.groups?.length
  const minGap = grouped ? 44 : 34
  const vertical = (width - (grouped ? 46 : 4) - (layers - 1) * minGap) / layers < 104
  const boxes: Record<string, Box> = {}
  let height: number

  if (!vertical) {
    const pad = grouped ? 23 : 2
    const w = Math.min(172, (width - 2 * pad - (layers - 1) * minGap) / layers)
    const gap = layers > 1 ? Math.min(110, (width - 2 * pad - layers * w) / (layers - 1)) : 0
    const used = layers * w + (layers - 1) * gap
    const x0 = (width - used) / 2
    const h = 62
    const pitch = h + (grouped ? 34 : 24)
    const top = grouped ? 46 : 8
    for (const n of spec.nodes) boxes[n.id] = { x: x0 + n.layer * (w + gap), y: top + (n.row - minRow) * pitch, w, h }
    height = top + (rows - 1) * pitch + h + (grouped ? 28 : 8)
  } else {
    const pad = grouped ? 20 : 2
    const gapX = rows > 2 ? 8 : 14
    const w = Math.min(rows === 1 ? 220 : 160, (width - 2 * pad - (rows - 1) * gapX) / rows)
    const used = rows * w + (rows - 1) * gapX
    const x0 = (width - used) / 2
    const h = w < 125 ? 84 : 62
    const pitch = h + (grouped ? 58 : 38)
    const top = grouped ? 20 : 8
    for (const n of spec.nodes) boxes[n.id] = { x: x0 + (n.row - minRow) * (w + gapX), y: top + n.layer * pitch, w, h }
    height = top + (layers - 1) * pitch + h + (grouped ? 28 : 8)
  }

  // Each source gets its own bend offset, so trunks from different sources never share a line.
  const sources = [...new Set(spec.edges.map((e) => e.from))]
  const layerOf = Object.fromEntries(spec.nodes.map((n) => [n.id, n.layer]))
  const paths = spec.edges.map((e) => {
    const a = boxes[e.from]
    const b = boxes[e.to]
    const peers = sources.filter((s) => layerOf[s] === layerOf[e.from])
    const frac = peers.length > 1 ? 0.36 + (0.28 * peers.indexOf(e.from)) / (peers.length - 1) : 0.5
    // Work in flow coordinates (u along the flow, v across it), then swap back.
    const A = vertical ? { u: a.y + a.h, v: a.x + a.w / 2 } : { u: a.x + a.w, v: a.y + a.h / 2 }
    const B = vertical ? { u: b.y, v: b.x + b.w / 2 } : { u: b.x, v: b.y + b.h / 2 }
    const toXY = (u: number, v: number): [number, number] => (vertical ? [v, u] : [u, v])
    const options: [number, number][][] = []
    if (Math.abs(A.v - B.v) < 1) options.push([toXY(A.u, A.v), toXY(B.u, B.v)])
    else
      for (let l = layerOf[e.to] - 1; l >= layerOf[e.from]; l--) {
        const cur = spec.nodes.find((n) => n.layer === l)!
        const next = spec.nodes.find((n) => n.layer === l + 1)!
        const c = boxes[cur.id]
        const d = boxes[next.id]
        const start = vertical ? c.y + c.h : c.x + c.w
        const end = vertical ? d.y : d.x
        const m = start + (end - start) * frac
        options.push([toXY(A.u, A.v), toXY(m, A.v), toXY(m, B.v), toXY(B.u, B.v)])
      }
    const others = spec.nodes.filter((n) => n.id !== e.from && n.id !== e.to).map((n) => boxes[n.id])
    const good = options.find((pts) => !hits(pts, others))
    const pts = good ?? options[0]
    return { d: rounded(pts), pts, clean: !!good }
  })

  const groups = (spec.groups ?? []).map((g) => {
    const bs = g.nodes.map((id) => boxes[id])
    const p = g.outer ? 20 : 11
    const head = g.outer ? 40 : 20
    const x = Math.max(0.5, Math.min(...bs.map((b) => b.x)) - p)
    const y = Math.max(0.5, Math.min(...bs.map((b) => b.y)) - (vertical ? (g.outer ? 34 : 18) : head))
    const r = Math.min(width - 0.5, Math.max(...bs.map((b) => b.x + b.w)) + p)
    const bt = Math.max(...bs.map((b) => b.y + b.h)) + p
    return { x, y, w: r - x, h: bt - y, label: g.label }
  })
  return { width, height, vertical, boxes, paths, groups }
}

function hits(pts: [number, number][], boxes: Box[]) {
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1]
    const [x2, y2] = pts[i]
    const l = Math.min(x1, x2), r = Math.max(x1, x2), t = Math.min(y1, y2), b = Math.max(y1, y2)
    if (boxes.some((k) => r > k.x - 2 && l < k.x + k.w + 2 && b > k.y - 2 && t < k.y + k.h + 2)) return true
  }
  return false
}

function rounded(pts: [number, number][]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1], [x, y] = pts[i], [nx, ny] = pts[i + 1]
    const r = Math.min(7, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2)
    const u = (ax: number, ay: number) => { const l = Math.hypot(ax - x, ay - y) || 1; return [x + ((ax - x) / l) * r, y + ((ay - y) / l) * r] }
    const [a, b] = [u(px, py), u(nx, ny)]
    d += `L${a[0]} ${a[1]}Q${x} ${y} ${b[0]} ${b[1]}`
  }
  const e = pts[pts.length - 1]
  return `${d}L${e[0]} ${e[1]}`
}
