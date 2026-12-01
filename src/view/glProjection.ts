import { Group, MathUtils, PerspectiveCamera } from 'three'
import { TILT_DEG, tiltPerspective } from './tilt'
import type { Viewport } from './transform'

// The WebGL terrain is drawn over the tilted Konva canvas, so its camera must reproduce the CSS projection of
// `tilt.ts` exactly: CSS `perspective: P` + `rotateX(TILT_DEG)` around the centre of the w×h root box.
//
// Scene units are CSS pixels, x right, y up (CSS y is down, so it is negated), z towards the viewer. The camera sits P
// in front of the centre looking at it; the table is a group turned by -TILT_DEG about x (CSS rotateX(+a) is a
// rotation by -a here, because y is flipped). Inside it `world` holds things in inches: board point (x, y) is placed at
// (x, -y) and `world` carries the viewport (scale, offset), so zoom and pan never rebuild a mesh.

export function makeCamera(w: number, h: number): PerspectiveCamera {
  const P = tiltPerspective(h)
  const cam = new PerspectiveCamera(MathUtils.radToDeg(2 * Math.atan(h / 2 / P)), w / h, P * 0.05, P * 8)
  cam.position.set(0, 0, P)
  return cam
}

/** The table (tilted) and `world` inside it (inches). Lights belong in `table`: they stay fixed to the board. */
export function makeTable() {
  const table = new Group()
  table.rotation.x = -MathUtils.degToRad(TILT_DEG)
  const world = new Group()
  table.add(world)
  return { table, world }
}

/** Put `world` where the Konva stage is: `view` is its viewport, (ox, oy) the stage's offset in the root, `pan` a drag in progress. */
export function placeWorld(world: Group, view: Viewport, ox: number, oy: number, w: number, h: number, pan = { x: 0, y: 0 }) {
  world.scale.setScalar(view.scale)
  world.position.set(view.x + pan.x - ox - w / 2, -(view.y + pan.y - oy - h / 2), 0)
}
