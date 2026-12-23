import { useEffect, useRef, useState } from 'react'
import {
  AmbientLight, CylinderGeometry, DirectionalLight, Mesh, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, Scene, SphereGeometry, Vector3, WebGLRenderer,
} from 'three'
import { useStore } from '../store'
import { alive, enemiesOf, findUnit, isDestroyed, unitDistance } from '../game/gameState'
import { visibleTargets } from '../game/rules/visibility'
import { buildTerrainScene } from '../view/terrainScene'
import { terrainPrims } from '../view/terrainPrims'
import { eyePose, figures, lookAt, type Pose } from '../view/eyeView'
import { quote, tr } from '../i18n/index'

// The model's-eye view: the table seen from the head of one model, as you see it crouching at the table. The pieces are
// the 2.5D terrain and a simple figure per model; the verdict under the picture is the engine's own line of sight, so
// the picture can be checked against the rules (ruins block sight through their walls even where a window gapes).

/** WebGL can be drawn here (a test environment or an old browser has none). */
function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return false
  }
}

const OWN = 0xd4a53a, FOE = 0x9b2c2c, TARGET = 0xff5a5a, GROUND = 0x3a4a3a

export default function EyeView({ unitId, onClose }: { unitId: string; onClose: () => void }) {
  const game = useStore((s) => s.game)!
  const aim = useStore((s) => s.aimTargetId)
  const viewer = findUnit(game, unitId)
  const models = viewer ? alive(viewer) : []
  const foes = viewer ? enemiesOf(game, viewer).filter((e) => !isDestroyed(e)).sort((a, b) => unitDistance(viewer, a) - unitDistance(viewer, b)) : []
  const [modelIdx, setModelIdx] = useState(0)
  const [targetId, setTargetId] = useState(() => (aim && foes.some((f) => f.id === aim) ? aim : foes[0]?.id ?? ''))
  const target = foes.find((f) => f.id === targetId)
  const m = models[Math.min(modelIdx, models.length - 1)]
  // where the player turned the head; a new model or target looks straight at the target again
  const lookKey = `${modelIdx}|${targetId}`
  const [look, setLook] = useState({ key: lookKey, yaw: 0, pitch: 0 })
  const base = viewer && m ? eyePose(viewer, m, target) : null
  const off = look.key === lookKey ? look : { yaw: 0, pitch: 0 }
  const pose: Pose | null = base && { ...base, yaw: base.yaw + off.yaw, pitch: Math.max(-1.2, Math.min(1.2, base.pitch + off.pitch)) }

  const host = useRef<HTMLDivElement>(null)
  const gl = useRef<{ renderer: WebGLRenderer; scene: Scene; camera: PerspectiveCamera; dispose: () => void } | null>(null)
  const [noGl] = useState(() => !hasWebGL())

  // the scene: built once per game state and target
  useEffect(() => {
    const el = host.current
    if (!el || noGl) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ antialias: true })
    } catch {
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x9fb6c9)
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block'
    el.appendChild(renderer.domElement)
    const scene = new Scene()
    const terrain = buildTerrainScene(terrainPrims(game.terrain))
    scene.add(terrain.root, ...terrain.lights)
    const extra: { dispose: () => void }[] = []
    const ground = new PlaneGeometry(game.board.width, game.board.height)
    const groundMat = new MeshLambertMaterial({ color: GROUND })
    const plane = new Mesh(ground, groundMat)
    plane.position.set(game.board.width / 2, -game.board.height / 2, 0)
    scene.add(plane)
    extra.push(ground, groundMat)
    const mats = { own: new MeshLambertMaterial({ color: OWN }), foe: new MeshLambertMaterial({ color: FOE }), target: new MeshLambertMaterial({ color: TARGET }) }
    extra.push(...Object.values(mats))
    for (const f of figures(game)) {
      if (viewer && f.unitId === viewer.id && m && Math.hypot(f.x - m.pos.x, f.y - m.pos.y) < 1e-6) continue // not our own head
      const mat = f.unitId === targetId ? mats.target : f.owner === viewer?.owner ? mats.own : mats.foe
      const body = new CylinderGeometry(f.r * 0.55, f.r, f.h * 0.8, 16)
      body.rotateX(Math.PI / 2)
      const head = new SphereGeometry(f.r * 0.4, 12, 8)
      extra.push(body, head)
      const b = new Mesh(body, mat)
      b.position.set(f.x, -f.y, f.h * 0.4)
      const hd = new Mesh(head, mat)
      hd.position.set(f.x, -f.y, f.h * 0.8 + f.r * 0.3)
      scene.add(b, hd)
    }
    scene.add(new AmbientLight(0xffffff, 0.4))
    const sun = new DirectionalLight(0xffffff, 1.2)
    sun.position.set(game.board.width / 2, 10, 40)
    scene.add(sun)
    const camera = new PerspectiveCamera(60, 1, 0.05, 200)
    camera.up.set(0, 0, 1)
    gl.current = {
      renderer, scene, camera,
      dispose: () => {
        terrain.dispose()
        extra.forEach((x) => x.dispose())
        renderer.dispose()
        renderer.forceContextLoss()
        renderer.domElement.remove()
      },
    }
    return () => {
      gl.current?.dispose()
      gl.current = null
    }
  }, [game, viewer, m, targetId, noGl])

  // draw: size and camera follow the pose
  useEffect(() => {
    const s = gl.current
    const el = host.current
    if (!s || !el || !pose) return
    const w = el.clientWidth || 800, h = el.clientHeight || 450
    s.renderer.setSize(w, h, false)
    s.camera.aspect = w / h
    s.camera.updateProjectionMatrix()
    s.camera.position.set(...pose.eye)
    s.camera.lookAt(new Vector3(...lookAt(pose)))
    s.renderer.render(s.scene, s.camera)
  })

  // look around: drag, or the arrow keys
  const drag = useRef<{ x: number; y: number } | null>(null)
  const turn = (dyaw: number, dpitch: number) => setLook((l) => (l.key === lookKey ? { ...l, yaw: l.yaw + dyaw, pitch: l.pitch + dpitch } : { key: lookKey, yaw: dyaw, pitch: dpitch }))
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      else if (e.key === 'ArrowLeft') turn(0.08, 0)
      else if (e.key === 'ArrowRight') turn(-0.08, 0)
      else if (e.key === 'ArrowUp') turn(0, 0.06)
      else if (e.key === 'ArrowDown') turn(0, -0.06)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  if (!viewer || !m) return null
  const seen = target ? visibleTargets(game, m, target).length : 0
  const total = target ? alive(target).length : 0
  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-black/90 p-3 text-sm text-stone-100" role="dialog" aria-modal="true" aria-label={tr('Model’s-eye view')}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <b className="text-amber-300">👁 {tr('Eyes of {name}', { name: quote(viewer.name) })}</b>
        {models.length > 1 && (
          <span className="flex items-center gap-1">
            <button className="btn px-2 py-0.5" onClick={() => setModelIdx((i) => (i + models.length - 1) % models.length)} aria-label={tr('Previous model')}>◀</button>
            {tr('model {n} of {total}', { n: Math.min(modelIdx, models.length - 1) + 1, total: models.length })}
            <button className="btn px-2 py-0.5" onClick={() => setModelIdx((i) => (i + 1) % models.length)} aria-label={tr('Next model')}>▶</button>
          </span>
        )}
        <label className="flex items-center gap-1">
          {tr('Look at')}
          <select className="rounded bg-stone-800 px-1 py-0.5" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
            {foes.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>
        <button className="btn ml-auto" onClick={onClose} autoFocus>{tr('✕ Close (Esc)')}</button>
      </div>
      <div
        ref={host}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden rounded border border-stone-700"
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; (e.target as Element).setPointerCapture?.(e.pointerId) }}
        onPointerMove={(e) => {
          if (!drag.current) return
          turn(-(e.clientX - drag.current.x) * 0.005, -(e.clientY - drag.current.y) * 0.005)
          drag.current = { x: e.clientX, y: e.clientY }
        }}
        onPointerUp={() => { drag.current = null }}
      >
        {noGl && <p className="p-4">{tr('This browser has no WebGL: the view cannot be drawn.')}</p>}
      </div>
      {target && (
        <p className={`mt-2 ${seen ? 'text-emerald-300' : 'text-rose-300'}`}>
          {seen
            ? tr('By the rules this model sees {seen} of {total} models of {name}: it can shoot at them.', { seen, total, name: quote(target.name) })
            : tr('By the rules this model does not see {name}: ruins block sight through their walls, even where you see a gap.', { name: quote(target.name) })}
        </p>
      )}
      <p className="text-xs text-stone-400">{tr('Drag or use the arrow keys to look around. Red: the target, gold: this model’s army. At the table: crouch to the model’s head and look the same way.')}</p>
    </div>
  )
}
