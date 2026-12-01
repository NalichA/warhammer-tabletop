import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { makeCamera, makeTable, placeWorld } from './glProjection'
import { tiltPoint } from './tilt'

/** Where a board point (inches, height `z` inches) lands on the screen in root px, through the WebGL camera. */
function glScreen(w: number, h: number, view: { scale: number; x: number; y: number }, ox: number, oy: number, p: { x: number; y: number }, z = 0, pan?: { x: number; y: number }) {
  const cam = makeCamera(w, h)
  const { table, world } = makeTable()
  placeWorld(world, view, ox, oy, w, h, pan)
  table.updateMatrixWorld(true)
  cam.updateMatrixWorld(true)
  const v = new Vector3(p.x, -p.y, z).applyMatrix4(world.matrixWorld).project(cam)
  return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
}

describe('WebGL terrain camera', () => {
  const w = 900, h = 600
  const view = { scale: 14, x: 120, y: 80 }

  it('lands a ground point where the CSS tilt puts the Konva canvas', () => {
    for (const [ox, oy] of [[0, 0], [60, 140]])
      for (const p of [{ x: 0, y: 0 }, { x: 30, y: 22 }, { x: 60, y: 44 }, { x: 7.5, y: 40 }]) {
        const css = tiltPoint({ x: view.x + p.x * view.scale - ox, y: view.y + p.y * view.scale - oy }, w, h)
        const gl = glScreen(w, h, view, ox, oy, p, 0)
        expect(gl.x).toBeCloseTo(css.x, 4)
        expect(gl.y).toBeCloseTo(css.y, 4)
      }
  })

  it('raises a point up the screen, towards the viewer', () => {
    const ground = glScreen(w, h, view, 0, 0, { x: 30, y: 22 }, 0)
    const top = glScreen(w, h, view, 0, 0, { x: 30, y: 22 }, 3)
    expect(top.y).toBeLessThan(ground.y)
  })

  it('follows a drag in progress like the flat stage does', () => {
    const a = glScreen(w, h, view, 0, 0, { x: 30, y: 22 }, 0, { x: 25, y: -10 })
    const css = tiltPoint({ x: view.x + 25 + 30 * view.scale, y: view.y - 10 + 22 * view.scale }, w, h)
    expect(a.x).toBeCloseTo(css.x, 4)
    expect(a.y).toBeCloseTo(css.y, 4)
  })
})
