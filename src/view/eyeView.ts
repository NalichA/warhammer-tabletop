import type { GameState, ModelState, UnitState } from '../game/types'
import { alive, isDestroyed, isMV, radiusOf } from '../game/gameState'

// The model's-eye view: where the camera stands and where it looks, in the inches of `terrainScene.ts` (board (x, y) at
// (x, -y), height z). Pure, so it is testable without WebGL.

/** How tall a model stands, inches: infantry about a 32 mm figure, vehicles and monsters about twice that. */
export const modelHeight = (u: UnitState) => (isMV(u) ? 2.8 : 1.35)

export interface Pose { eye: [number, number, number]; yaw: number; pitch: number }

/** The camera of `m` looking at the middle of `target`: at its eye height, turned toward the target's models. */
export function eyePose(viewer: UnitState, m: ModelState, target: UnitState | undefined): Pose {
  const h = modelHeight(viewer)
  const eye: [number, number, number] = [m.pos.x, -m.pos.y, h * 0.88]
  const ms = target && !isDestroyed(target) ? alive(target) : []
  if (!ms.length) return { eye, yaw: 0, pitch: 0 }
  const cx = ms.reduce((a, t) => a + t.pos.x, 0) / ms.length
  const cy = ms.reduce((a, t) => a + t.pos.y, 0) / ms.length
  const dx = cx - m.pos.x, dy = -cy - eye[1]
  const flat = Math.hypot(dx, dy)
  return { eye, yaw: Math.atan2(dy, dx), pitch: Math.atan2(modelHeight(target!) / 2 - eye[2], Math.max(flat, 0.1)) }
}

/** A point one inch along the look direction of a pose. */
export const lookAt = (p: Pose): [number, number, number] =>
  [p.eye[0] + Math.cos(p.pitch) * Math.cos(p.yaw), p.eye[1] + Math.cos(p.pitch) * Math.sin(p.yaw), p.eye[2] + Math.sin(p.pitch)]

/** Every model on the table as a figure: board position, base radius and height, inches. */
export const figures = (s: GameState) =>
  s.units.filter((u) => !isDestroyed(u)).flatMap((u) => alive(u).map((m) => ({ unitId: u.id, owner: u.owner, x: m.pos.x, y: m.pos.y, r: radiusOf(m), h: modelHeight(u) })))
