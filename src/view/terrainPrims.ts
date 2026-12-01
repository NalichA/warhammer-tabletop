import { boxOf, treeSpots } from '../game/terrainLayout'
import type { Terrain } from '../game/types'

// 2.5D terrain as plain solids, in inches (y down like the board, z up). Pure: no React, no WebGL, so it is testable and
// the same layout feeds the instanced meshes in `terrainScene.ts`.

/** Height in inches. */
const HEIGHT: Record<Terrain['kind'], number> = { ruin: 3, container: 2, barricade: 1, woods: 0, crater: 0 }
const WALL = 0.35

export type BoxKind = 'ruin' | 'container' | 'barricade' | 'trunk'

/** An axis-aligned box standing on the table: (x, y) is its top-left corner on the ground, `z` the height of its base. */
export interface BoxPrim { kind: BoxKind; x: number; y: number; z: number; w: number; d: number; h: number; /** the long side runs along x */ alongX: boolean }
/** A four-sided pyramid (a tier of a pine) centred on (x, y), `w` wide at the base. `tier` 0 is the lowest. */
export interface ConePrim { x: number; y: number; z: number; w: number; h: number; tier: 0 | 1 | 2 }

export interface TerrainPrims { boxes: BoxPrim[]; cones: ConePrim[] }

/** Deterministic 0..1 numbers from the piece id, so a ruin looks the same every render (mulberry32). */
function seeded(id: string) {
  let a = 0
  for (const c of id) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Heights (0..1 of the full height) of the cells of a broken wall: tall corner posts, gaps and low stumps between.
 * `cap` keeps the near wall low so the camera can see over it into the ruin. */
function crumble(rand: () => number, n: number, posts: boolean, cap: number): number[] {
  const hs = Array.from({ length: n }, (_, i) => {
    if (posts && (i === 0 || i === n - 1)) return (0.8 + rand() * 0.2) * Math.max(cap, 0.7)
    const r = rand()
    return (r < 0.22 ? 0 : r < 0.5 ? 0.2 + rand() * 0.2 : r < 0.8 ? 0.45 + rand() * 0.25 : 0.8 + rand() * 0.2) * cap
  })
  if (n >= 3 && !hs.some((v) => v === 0)) hs[1 + Math.floor(rand() * (n - 2))] = 0 // always a doorway or breach
  return hs
}

/** A ruin is broken walls, not a solid building: posts at the corners, gaps, stumps, and rubble. The near (south) wall
 * is kept low so models standing inside stay visible. */
function ruin(t: Terrain, out: TerrainPrims) {
  const b = boxOf(t)
  const { x, y, w, h: d } = b
  const full = HEIGHT.ruin
  const rand = seeded(t.id)
  const cell = 1.1
  const thin = Math.min(b.w, b.h) < 1.2
  const wall = Math.min(WALL, w / 3, d / 3)
  const add = (bx: number, by: number, bw: number, bd: number, bh: number) =>
    out.boxes.push({ kind: 'ruin', x: bx, y: by, z: 0, w: bw, d: bd, h: bh, alongX: bw >= bd })
  // a run of wall cells along x (`alongX`) or y, starting at (rx, ry), `len` long and `thick` thick
  const run = (rx: number, ry: number, len: number, thick: number, alongX: boolean, posts: boolean, cap: number) => {
    const n = Math.max(1, Math.round(len / cell))
    const step = len / n
    crumble(rand, n, posts && n > 1, cap).forEach((f, i) => {
      if (f <= 0.05) return
      const hh = Math.max(0.2, full * f)
      if (alongX) add(rx + i * step, ry, step, thick, hh)
      else add(rx, ry + i * step, thick, step, hh)
    })
  }
  // the rubble draws its random numbers before the walls do: keep this order, it fixes how each ruin looks
  const rubble = Array.from({ length: thin ? 2 : 4 }, () => {
    const sz = 0.18 + rand() * 0.25
    const rx = x + rand() * (w - sz), ry = y + rand() * (d - sz)
    return { rx, ry, sz, sd: sz * (0.7 + rand() * 0.6), h: 0.1 + rand() * 0.15 }
  })
  if (thin) {
    const thick = Math.min(d, 0.5)
    if (b.w >= b.h) run(x, y + (d - thick) / 2, w, thick, true, true, 1)
    else run(x + (w - thick) / 2, y, d, thick, false, true, 1)
  } else {
    run(x, y, w, wall, true, true, 1)
    run(x, y + d - wall, w, wall, true, true, 0.55)
    run(x + w - wall, y + wall, d - 2 * wall, wall, false, false, 0.85)
    run(x, y + wall, d - 2 * wall, wall, false, false, 0.85)
  }
  for (const r of rubble) add(r.rx, r.ry, r.sz, r.sd, r.h)
}

/** A wood is a stand of low-poly pines: a trunk and three stacked pyramids per tree. */
function wood(t: Terrain, out: TerrainPrims) {
  const b = boxOf(t)
  const rand = seeded(t.id)
  const tiers = [{ w: 0.9, z: 0.3, h: 0.5 }, { w: 0.66, z: 0.58, h: 0.45 }, { w: 0.4, z: 0.84, h: 0.4 }] as const
  for (const { x, y } of treeSpots(b)) {
    const k = 0.85 + rand() * 0.3 // each tree a little different
    const cx = b.x + x, cy = b.y + y
    const trunk = 0.18, th = 0.3 * k // low trees: ~1.3″ in all, a model is ~1″ tall
    out.boxes.push({ kind: 'trunk', x: cx - trunk / 2, y: cy - trunk / 2, z: 0, w: trunk, d: trunk, h: th + 0.15, alongX: true })
    tiers.forEach((c, j) => out.cones.push({ x: cx, y: cy, z: c.z * k, w: c.w * k, h: c.h * k, tier: j as 0 | 1 | 2 }))
  }
}

/** Every solid of the terrain pieces that stand up (craters and flat ground have none). */
export function terrainPrims(terrain: Terrain[]): TerrainPrims {
  const out: TerrainPrims = { boxes: [], cones: [] }
  for (const t of terrain) {
    const b = boxOf(t)
    if (t.kind === 'woods') wood(t, out)
    else if (t.kind === 'ruin') ruin(t, out)
    else if (HEIGHT[t.kind] > 0) out.boxes.push({ kind: t.kind === 'container' ? 'container' : 'barricade', x: b.x, y: b.y, z: 0, w: b.w, d: b.h, h: HEIGHT[t.kind], alongX: b.w >= b.h })
  }
  return out
}
