import { describe, expect, it } from 'vitest'
import { rect } from '../game/geometry/geometry'
import type { Terrain } from '../game/types'
import { terrainPrims } from './terrainPrims'

const piece = (id: string, kind: Terrain['kind'], x: number, y: number, w: number, h: number): Terrain =>
  ({ id, kind, name: id, poly: rect(x, y, w, h), obscuring: kind !== 'crater' }) as Terrain

const ruin = piece('r1', 'ruin', 10, 8, 5, 4)

describe('2.5D terrain solids', () => {
  it('is deterministic: a piece looks the same on every build', () => {
    expect(terrainPrims([ruin])).toEqual(terrainPrims([ruin]))
  })

  it('keeps every wall of a ruin on its footprint and no taller than 3″', () => {
    const { boxes, cones } = terrainPrims([ruin])
    expect(boxes.length).toBeGreaterThan(4)
    expect(cones).toHaveLength(0)
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(10 - 1e-9)
      expect(b.y).toBeGreaterThanOrEqual(8 - 1e-9)
      expect(b.x + b.w).toBeLessThanOrEqual(15 + 1e-9)
      expect(b.y + b.d).toBeLessThanOrEqual(12 + 1e-9)
      expect(b.h).toBeGreaterThan(0)
      expect(b.h).toBeLessThanOrEqual(3 + 1e-9)
    }
  })

  it('keeps the near (south) wall lower than the far one, so the camera sees into the ruin', () => {
    const { boxes } = terrainPrims([ruin])
    const tall = (y: number) => Math.max(0, ...boxes.filter((b) => b.kind === 'ruin' && b.w > b.d && Math.abs(b.y - y) < 0.01).map((b) => b.h))
    expect(tall(8)).toBeGreaterThan(tall(12 - 0.35))
  })

  it('stands a container and a barricade as single boxes, and a wood as trunks with three pine tiers each', () => {
    const { boxes, cones } = terrainPrims([piece('c', 'container', 1, 1, 4, 1.5), piece('b', 'barricade', 8, 1, 0.6, 4), piece('w', 'woods', 20, 20, 5, 5)])
    expect(boxes.filter((b) => b.kind === 'container')).toMatchObject([{ h: 2, w: 4, d: 1.5 }])
    const [bar] = boxes.filter((b) => b.kind === 'barricade')
    expect(bar).toMatchObject({ h: 1, d: 4, alongX: false })
    expect(bar.w).toBeCloseTo(0.6, 9)
    const trunks = boxes.filter((b) => b.kind === 'trunk')
    expect(trunks.length).toBeGreaterThan(0)
    expect(cones).toHaveLength(trunks.length * 3)
    expect(new Set(cones.map((c) => c.tier))).toEqual(new Set([0, 1, 2]))
  })

  it('has nothing to stand up for a crater', () => {
    expect(terrainPrims([piece('k', 'crater', 3, 3, 3, 3)])).toEqual({ boxes: [], cones: [] })
  })
})
