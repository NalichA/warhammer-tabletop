import { useEffect, useRef } from 'react'
import { Scene, WebGLRenderer, type PerspectiveCamera } from 'three'
import { makeCamera, makeTable, placeWorld } from '../view/glProjection'
import { buildTerrainScene, type TerrainScene } from '../view/terrainScene'
import { terrainPrims } from '../view/terrainPrims'
import type { Terrain } from '../game/types'
import type { Viewport } from '../view/transform'

// 2.5D terrain in WebGL. A transparent canvas over the tilted Konva canvas, with the same projection (see
// `glProjection.ts`): the walls stand up over the flat footprints and hide what is behind them. Everything is in inches
// under one group, so zoom and pan only move that group; a frame is drawn on demand, there is no animation loop.

export interface TerrainGLProps {
  terrain: Terrain[]
  view: Viewport
  /** the Konva stage's offset inside the board box, and that box's size (CSS px) */
  ox: number
  oy: number
  w: number
  h: number
  /** the board calls this while the stage is dragged, so the terrain follows without a React render */
  panRef: React.RefObject<((dx: number, dy: number) => void) | null>
}

interface Gl {
  renderer: WebGLRenderer
  camera: PerspectiveCamera
  table: ReturnType<typeof makeTable>
  built: TerrainScene | null
  draw: () => void
}

export default function TerrainGL({ terrain, view, ox, oy, w, h, panRef }: TerrainGLProps) {
  const host = useRef<HTMLDivElement>(null)
  const gl = useRef<Gl | null>(null)
  // what the pan callback needs at call time
  const latest = useRef({ view, ox, oy, w, h })
  useEffect(() => { latest.current = { view, ox, oy, w, h } })

  // The renderer lives as long as the component. Its canvas is made here, not in JSX: a lost WebGL context cannot be
  // reused, and StrictMode mounts twice.
  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({ alpha: true, antialias: true })
    } catch {
      return // no WebGL: the flat footprints remain
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'
    el.appendChild(renderer.domElement)
    const table = makeTable()
    const scene = new Scene()
    scene.add(table.table)
    const state: Gl = { renderer, camera: makeCamera(1, 1), table, built: null, draw: () => renderer.render(scene, state.camera) }
    gl.current = state
    panRef.current = (dx, dy) => {
      const l = latest.current
      placeWorld(table.world, l.view, l.ox, l.oy, l.w, l.h, { x: dx, y: dy })
      state.draw()
    }
    return () => {
      panRef.current = null
      state.built?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
      gl.current = null
    }
  }, [panRef])

  // the pieces: rebuilt only when the terrain changes (editing in deployment)
  useEffect(() => {
    const s = gl.current
    if (!s) return
    if (s.built) {
      s.table.world.remove(s.built.root)
      s.table.table.remove(...s.built.lights)
      s.built.dispose()
    }
    const built = buildTerrainScene(terrainPrims(terrain))
    s.table.world.add(built.root)
    s.table.table.add(...built.lights)
    s.built = built
    s.draw()
  }, [terrain])

  // size, camera and viewport (zoom, pan and resize land here; nothing is rebuilt)
  useEffect(() => {
    const s = gl.current
    if (!s) return
    s.renderer.setSize(w, h, false)
    s.camera = makeCamera(w, h)
    placeWorld(s.table.world, view, ox, oy, w, h)
    s.draw()
  }, [view, ox, oy, w, h])

  return <div ref={host} className="pointer-events-none absolute inset-0" aria-hidden data-testid="terrain-gl" />
}
