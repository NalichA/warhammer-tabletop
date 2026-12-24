import { beforeEach, describe, expect, it } from 'vitest'
import { battle, column, place } from './game/__tests__/helpers'
import { composeUnit } from './game/army/armyList'
import { disembarkWarning } from './game/disembarkAdvice'
import { newUnit } from './game/gameState'
import { disembarkSpot, embark } from './game/rules/transports'
import type { GameState, Vec } from './game/types'
import { useStore } from './store'

// Infantry set up in the open next to its transport was shot down in 6 of the 17 analysed battles: getting out there
// asks first now.

const st = () => useStore.getState()

/** Rangers inside a Dunerider at (13, 15) on an open board, and eight squads of Intercessors `gap`″ to its right. */
function inside(gap: number, moved = false) {
  const s = battle('adeptus_mechanicus', 'marines', 'movement', 'adeptus_mechanicus')
  s.terrain = []
  const rangers = s.units.find((u) => u.datasheetId === 'rangers')!
  for (const u of s.units) if (u !== rangers) place(s, u.id, [])
  for (let i = 0; i < 8; i++) {
    const at = column(13 + gap + 1.5 * (i % 4), i < 4 ? 4 : 14, 5, 1.5)
    s.units.push(newUnit(`int-${i}`, 'intercessors', 'marines', `Intercessors ${i + 1}`, composeUnit('intercessors', 5).map((p, k) => [p, at[k]])))
  }
  place(s, rangers.id, [...column(9, 12.5, 5, 1.1), ...column(10.1, 12.5, 5, 1.1)])
  const t = newUnit('sd', 'dunerider', 'adeptus_mechanicus', 'Dunerider', composeUnit('dunerider', 1).map((p) => [p, { x: 13, y: 15 } as Vec]))
  if (moved) t.move = 'normal'
  s.units.push(t)
  embark(s, rangers.id, t.id, true)
  const u = s.embarked!.find((x) => x.id === rangers.id)!
  delete u.embarkedThisPhase
  return { s, id: rangers.id, positions: disembarkSpot(s, u, { x: 20, y: 15 })! }
}
const warn = (x: ReturnType<typeof inside>) => disembarkWarning(x.s, x.id, x.positions)

describe('disembarkWarning', () => {
  it('in the open in front of eight squads: who shoots it, for how much, and that it can still move', () => {
    const x = inside(14)
    const before = JSON.stringify(x.s)
    const why = warn(x)!.why.join('\n')
    expect(why).toMatch(/смогут стрелять: 8 \(.* \+5\).*у отряда 10\./)
    expect(why).toMatch(/Транспорт ещё не двигался/)
    expect(JSON.stringify(x.s)).toBe(before)
  })

  it('after the transport moved it says that the unit stays there', () => {
    expect(warn(inside(14, true))!.why.join('\n')).toMatch(/Транспорт уже двигался/)
  })

  it('nobody around: a warning only when the unit can no longer move into range', () => {
    const far = (moved: boolean) => {
      const x = inside(14, moved)
      for (const u of x.s.units) if (u.owner === 'marines') place(x.s, u.id, [])
      return warn(x)
    }
    expect(far(false)).toBeNull()
    expect(far(true)!.why[0]).toBe('Отсюда отряду не в кого стрелять.')
  })
})

describe('getting out into the open asks first', () => {
  beforeEach(() => {
    localStorage.clear()
    useStore.setState({ game: null, match: null, history: [], message: null, deploying: null, review: null, chargeConfirm: null, chargeOk: null, arriving: null })
  })
  function start(explain: 'beginner' | 'minimal' = 'beginner') {
    st().newGame({ human: 'adeptus_mechanicus', opponent: 'marines', scenarioId: 'combat-patrol', tutorial: false, explain })
    const x = inside(14)
    useStore.setState({ game: x.s })
    return x
  }
  const onBoard = (id: string) => (st().game as GameState).units.some((u) => u.id === id)

  it('«Choose another side» goes back to the choice of the spot, «Get out anyway» gets out', () => {
    const { id, positions } = start()
    expect(st().dispatch({ type: 'disembark', unitId: id, positions })).toBe(false)
    expect(st().chargeConfirm).toMatchObject({ kind: 'disembark', unitId: id })
    st().confirmCharge(false)
    expect(st().chargeConfirm).toBeNull()
    expect(st().arriving).toMatchObject({ unitId: id, disembark: true })
    expect(onBoard(id)).toBe(false)
    st().arriveAt({ x: 20, y: 15 })
    expect(st().chargeConfirm?.kind).toBe('disembark')
    st().confirmCharge(true)
    expect(st().chargeConfirm).toBeNull()
    expect(onBoard(id)).toBe(true)
  })

  it('no question in the «minimal» mode, nor with the hints of the tabletop mode off', () => {
    const a = start('minimal')
    expect(st().dispatch({ type: 'disembark', unitId: a.id, positions: a.positions })).toBe(true)
    const b = start()
    st().setSettings({ tabletop: true, hideHints: true })
    expect(st().dispatch({ type: 'disembark', unitId: b.id, positions: b.positions })).toBe(true)
    st().setSettings({ tabletop: false, hideHints: false })
  })
})
