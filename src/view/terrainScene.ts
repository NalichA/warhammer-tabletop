import {
  AmbientLight, BoxGeometry, BufferGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute,
  Group, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, RepeatWrapping, SRGBColorSpace,
} from 'three'
import type { BoxKind, BoxPrim, TerrainPrims } from './terrainPrims'

// The 2.5D terrain as a handful of draw calls: every wall cell, rubble stone and trunk is an instance of one box, every
// pine tier an instance of one pyramid. Containers and barricades are single striped boxes. Built in inches (see
// `glProjection.ts`): board (x, y) is placed at (x, -y), height is z.

const COLOR: Record<BoxKind, string> = { ruin: '#5f95d6', container: '#b9573a', barricade: '#6b6660', trunk: '#5b3a1c' }
const TIER = ['#1f7a3f', '#27924a', '#34b05a']
const EDGE: Record<'ruin' | 'container' | 'barricade', string> = { ruin: '#cfe9ff', container: '#ffd2bd', barricade: '#ffd68c' }
const SHADOW_X = 0.3, SHADOW_Y = 0.2 // a box of height h casts its shadow h·0.3″ east and h·0.2″ south

const M = new Matrix4()
const at = (b: BoxPrim) => M.makeTranslation(b.x + b.w / 2, -(b.y + b.d / 2), b.z + b.h / 2).multiply(new Matrix4().makeScale(b.w, b.d, b.h))

/** A seamless stripe tile drawn once: `ribs` = thin vertical grooves of a shipping container, `hazard` = the yellow-black barrier. */
function stripes(kind: 'ribs' | 'hazard'): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  if (kind === 'ribs') {
    g.fillStyle = '#b9573a'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = 'rgba(60,18,10,0.55)'; g.fillRect(0, 0, 8, 64)
  } else {
    g.fillStyle = '#1c1917'; g.fillRect(0, 0, 64, 64)
    g.fillStyle = '#f59e0b'
    for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o, 64); g.lineTo(o + 32, 64); g.lineTo(o + 96, 0); g.lineTo(o + 64, 0); g.closePath(); g.fill() }
  }
  const t = new CanvasTexture(c)
  t.wrapS = t.wrapT = RepeatWrapping
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** A box whose faces tile `tex` every `period` inches (the unit-cube UVs are stretched per face to its real size). */
function stripedBox(b: BoxPrim, tex: CanvasTexture, period: number, top: string, ownMaterials: Material[]): Mesh {
  const g = new BoxGeometry(b.w, b.d, b.h)
  const uv = g.getAttribute('uv')
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z; each face has 4 vertices
  const dims: [number, number][] = [[b.d, b.h], [b.d, b.h], [b.w, b.h], [b.w, b.h], [b.w, b.d], [b.w, b.d]]
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i
    uv.setXY(k, (uv.getX(k) * dims[f][0]) / period, (uv.getY(k) * dims[f][1]) / period)
  }
  const side = new MeshLambertMaterial({ map: tex })
  const lid = new MeshLambertMaterial({ color: top })
  ownMaterials.push(side, lid)
  const mesh = new Mesh(g, [side, side, side, side, lid, lid])
  mesh.position.set(b.x + b.w / 2, -(b.y + b.d / 2), b.z + b.h / 2)
  return mesh
}
type Material = MeshLambertMaterial | MeshBasicMaterial | LineBasicMaterial

export interface TerrainScene {
  /** put this in the `world` group of `makeTable()` */
  root: Group
  /** lights for the table group (they stay fixed to the board) */
  lights: Object3D[]
  dispose: () => void
}

export function buildTerrainScene(prims: TerrainPrims): TerrainScene {
  const root = new Group()
  const geos: BufferGeometry[] = []
  const mats: Material[] = []
  const texs: CanvasTexture[] = []
  const track = <T extends BufferGeometry>(g: T) => (geos.push(g), g)
  const edgeVerts: Record<'ruin' | 'container' | 'barricade', number[]> = { ruin: [], container: [], barricade: [] }

  // plain boxes (walls, rubble, trunks): one instanced mesh
  const plain = prims.boxes.filter((b) => b.kind === 'ruin' || b.kind === 'trunk')
  const striped = prims.boxes.filter((b) => b.kind === 'container' || b.kind === 'barricade')
  if (plain.length) {
    const mat = new MeshLambertMaterial()
    mats.push(mat)
    const boxes = new InstancedMesh(track(new BoxGeometry(1, 1, 1)), mat, plain.length)
    const col = new Color()
    plain.forEach((b, i) => {
      boxes.setMatrixAt(i, at(b))
      boxes.setColorAt(i, col.set(COLOR[b.kind]))
    })
    root.add(boxes)
  }
  for (const b of striped) {
    const hazard = b.kind === 'barricade'
    const tex = stripes(hazard ? 'hazard' : 'ribs')
    texs.push(tex)
    root.add(stripedBox(b, tex, hazard ? 1 : 0.6, COLOR[b.kind], mats))
  }
  geos.push(...root.children.filter((c): c is Mesh => c instanceof Mesh && !(c instanceof InstancedMesh)).map((m) => m.geometry))

  // pine tiers: one instanced pyramid (axis up, square base turned to the axes)
  if (prims.cones.length) {
    const g = track(new ConeGeometry(1, 1, 4, 1))
    g.rotateX(Math.PI / 2)
    g.rotateZ(Math.PI / 4)
    g.translate(0, 0, 0.5)
    const mat = new MeshLambertMaterial()
    mats.push(mat)
    const cones = new InstancedMesh(g, mat, prims.cones.length)
    const col = new Color()
    prims.cones.forEach((c, i) => {
      const r = c.w / Math.SQRT2
      cones.setMatrixAt(i, M.makeTranslation(c.x, -c.y, c.z).multiply(new Matrix4().makeScale(r, r, c.h)))
      cones.setColorAt(i, col.set(TIER[c.tier]))
    })
    root.add(cones)
  }

  // outlines of every wall and box (one line batch), the blueprint look of the flat view
  for (const b of prims.boxes) {
    if (b.kind === 'trunk') continue
    const x0 = b.x, x1 = b.x + b.w, y0 = -b.y, y1 = -(b.y + b.d), z0 = b.z, z1 = b.z + b.h
    const v = edgeVerts[b.kind]
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as const
    for (let i = 0; i < 4; i++) {
      const [ax, ay] = c[i], [bx, by] = c[(i + 1) % 4]
      v.push(ax, ay, z0, bx, by, z0, ax, ay, z1, bx, by, z1, ax, ay, z0, ax, ay, z1)
    }
  }
  for (const kind of ['ruin', 'container', 'barricade'] as const) {
    if (!edgeVerts[kind].length) continue
    const g = track(new BufferGeometry())
    g.setAttribute('position', new Float32BufferAttribute(edgeVerts[kind], 3))
    const m = new LineBasicMaterial({ color: EDGE[kind], transparent: true, opacity: 0.55 })
    mats.push(m)
    root.add(new LineSegments(g, m))
  }

  // soft drop shadows on the table: a dark quad pushed away from the light under each box, a disc under each tree
  const quad: number[] = []
  for (const b of prims.boxes) {
    if (b.kind === 'trunk') continue
    const dx = b.h * SHADOW_X, dy = b.h * SHADOW_Y, z = 0.01
    const p = [[b.x + dx, b.y + dy], [b.x + b.w + dx, b.y + dy], [b.x + b.w + dx, b.y + b.d + dy], [b.x + dx, b.y + b.d + dy]]
    for (const i of [0, 1, 2, 0, 2, 3]) quad.push(p[i][0], -p[i][1], z)
  }
  if (quad.length) {
    const g = track(new BufferGeometry())
    g.setAttribute('position', new Float32BufferAttribute(quad, 3))
    const m = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false, side: DoubleSide })
    mats.push(m)
    root.add(new Mesh(g, m))
  }
  const trees = prims.cones.filter((c) => c.tier === 0)
  if (trees.length) {
    const m = new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false })
    mats.push(m)
    const discs = new InstancedMesh(track(new CircleGeometry(0.5, 16)), m, trees.length)
    trees.forEach((c, i) => discs.setMatrixAt(i, M.makeTranslation(c.x + 0.05, -(c.y + 0.1), 0.01).multiply(new Matrix4().makeScale(c.w, c.w, 1))))
    root.add(discs)
  }

  const lights: Object3D[] = [new AmbientLight(0xffffff, 1.3)]
  const sun = new DirectionalLight(0xffffff, 2.9)
  sun.position.set(-8, -12, 20) // from the south-west and above: the walls facing the camera are lit, the east sides fall into shade
  lights.push(sun)

  return {
    root,
    lights,
    dispose: () => {
      geos.forEach((g) => g.dispose())
      mats.forEach((m) => m.dispose())
      texs.forEach((t) => t.dispose())
    },
  }
}
