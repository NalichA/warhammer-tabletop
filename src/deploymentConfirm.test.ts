import { beforeEach, describe, expect, it } from 'vitest'
import { battle, column, place } from './game/__tests__/helpers'
import { composeUnit } from './game/army/armyList'
import { deploymentRisks, deploymentWarning, exposedUnits } from './game/deploymentAdvice'
import { newUnit } from './game/gameState'
import { embark } from './game/rules/transports'
import type { Vec } from './game/types'
import { useStore } from './store'
import { exposedWarning } from './ui/guidance'

// Units set up where the enemy destroys them before they do anything: the start of the battle asks first now.

const st = () => useStore.getState()

/** Rangers at x = 10 on an open board, and `squads` squads of Intercessors `gap`″ to their right. */
function facing(gap: number, squads: number) {
  const s = battle('adeptus_mechanicus', 'marines', 'command', 'adeptus_mechanicus')
  s.terrain = []
  const rangers = s.units.find((u) => u.datasheetId === 'rangers')!
  for (const u of s.units) if (u !== rangers) place(s, u.id, [])
  place(s, rangers.id, [...column(9, 12.5, 5, 1.1), ...column(10.1, 12.5, 5, 1.1)])
  for (let i = 0; i < squads; i++) {
    const at = column(10 + gap + 1.5 * (i % 4), i < 4 ? 8 : 16, 5, 1.5)
    s.units.push(newUnit(`int-${i}`, 'intercessors', 'marines', `Intercessors ${i + 1}`, composeUnit('intercessors', 5).map((p, k) => [p, at[k]])))
  }
  return { s, id: rangers.id }
}

describe('deploymentRisks', () => {
  it('names a unit that the enemies’ first shooting would destroy, and leaves the state alone', () => {
    const { s, id } = facing(26, 8)
    const before = JSON.stringify(s)
    const [r] = deploymentRisks(s, 'adeptus_mechanicus')
    expect(r).toMatchObject({ unitId: id, wounds: 10, chargers: [] })
    expect(r.dmg).toBeGreaterThanOrEqual(10)
    expect(r.shooters).toHaveLength(8)
    expect(deploymentWarning(s, 'adeptus_mechanicus')!.why.join()).toMatch(/снимет ~.* ран, у отряда 10 \(.* \+6\)/)
    expect(JSON.stringify(s)).toBe(before)
  })

  it('says nothing about one squad, nor when the enemy cannot reach', () => {
    expect(deploymentRisks(facing(26, 1).s, 'adeptus_mechanicus')).toEqual([])
    expect(deploymentRisks(facing(48, 8).s, 'adeptus_mechanicus')).toEqual([])
  })

  it('names a unit that one squad reaches with a charge after its move', () => {
    const [r] = deploymentRisks(facing(14, 1).s, 'adeptus_mechanicus')
    expect(r.chargers).toEqual(['Intercessors 1'])
  })

  it('a transport is named earlier when a unit is inside', () => {
    const risk = (loaded: boolean) => {
      const { s, id } = facing(26, 0)
      s.units.push(newUnit('sd', 'dunerider', 'adeptus_mechanicus', 'Dunerider', composeUnit('dunerider', 1).map((p) => [p, { x: 13, y: 15 } as Vec])))
      if (loaded) embark(s, id, 'sd', true)
      else place(s, id, [])
      s.units.push(newUnit('pred', 'predatorAnnihilator', 'marines', 'Predator', composeUnit('predatorAnnihilator', 1).map((p) => [p, { x: 40, y: 15 } as Vec])))
      return deploymentRisks(s, 'adeptus_mechanicus')
    }
    expect(risk(false)).toEqual([])
    expect(risk(true)[0]).toMatchObject({ unitId: 'sd', inside: [expect.any(String)] })
  })
})

describe('leaving the Movement phase', () => {
  const me = 'adeptus_mechanicus'
  const moving = (gap: number, squads: number) => {
    const { s, id } = facing(gap, squads)
    s.phase = 'movement'
    return { s, id }
  }

  it('names the units the enemy can shoot down next turn, and keys the warning by unit', () => {
    const { s, id } = moving(26, 8)
    const w = exposedWarning(s, me)!
    expect(w.key).toBe(id)
    expect(w.text).toContain(`«${s.units.find((u) => u.id === id)!.name}»: вся стрельба по нему снимет`)
    expect(exposedWarning(moving(27, 8).s, me)!.key).toBe(id)
  })

  it('says nothing when only a charge threatens the unit, in combat, in another phase or in the opponent’s turn', () => {
    const near = moving(14, 1).s
    expect(deploymentRisks(near, me)[0]).toMatchObject({ shotDown: false })
    expect(exposedWarning(near, me)).toBeNull()

    const { s } = moving(26, 8)
    expect(exposedWarning(s, 'marines')).toBeNull()
    expect(exposedWarning({ ...s, phase: 'shooting' }, me)).toBeNull()
    s.units.push(newUnit('close', 'intercessors', 'marines', 'Close', composeUnit('intercessors', 5).map((p, k) => [p, { x: 12, y: 12 + 1.5 * k }])))
    expect(exposedUnits(s, me)).toEqual([])
  })

  it('says nothing when no enemy turn follows', () => {
    const { s } = moving(26, 8)
    s.round = s.maxRounds
    s.firstPlayer = 'marines'
    expect(exposedUnits(s, me)).toEqual([])
    s.firstPlayer = me
    expect(exposedUnits(s, me)).toHaveLength(1)
  })
})

describe('starting the battle', () => {
  /** A legal deployment, and enemy squads next to the zone around the unit `id`. */
  const ready = (over = {}) => {
    st().startDeployment({ human: 'adeptus_mechanicus', opponent: 'marines', scenarioId: 'combat-patrol', tutorial: false, explain: 'beginner', tabletop: false, hideHints: false, ...over })
    st().autoDeploy()
    const s = structuredClone(st().game!)
    s.terrain = []
    const u = s.units.find((x) => x.datasheetId === 'rangers')!
    const c = u.models[0].pos
    for (let i = 0; i < 8; i++) s.units.push(newUnit(`near-${i}`, 'intercessors', 'marines', `Intercessors ${i + 1}`, composeUnit('intercessors', 5).map((p, k) => [p, { x: c.x + 20 + 1.5 * i, y: c.y + 1.5 * k }])))
    useStore.setState({ game: s })
    return s.units.filter((x) => x.owner === 'adeptus_mechanicus').map((x) => x.id)
  }
  beforeEach(() => useStore.setState({ game: null, match: null, shared: null, message: null, chargeConfirm: null, deploying: null }))

  it('asks first; “Back to deployment” selects the unit most at risk', () => {
    const mine = ready()
    expect(st().finishDeployment()).toBe(false)
    expect(st().chargeConfirm?.kind).toBe('exposed')
    const id = st().chargeConfirm!.unitId
    expect(mine).toContain(id)
    st().confirmCharge(false)
    expect(st().chargeConfirm).toBeNull()
    expect(st().deploying).not.toBeNull()
    expect(st().selectedUnitId).toBe(id)
  })

  it('“Start anyway” starts', () => {
    ready()
    expect(st().finishDeployment()).toBe(false)
    st().confirmCharge(true)
    expect(st().deploying).toBeNull()
    expect(st().match).not.toBeNull()
  })

  it('no question in the “minimal” mode, nor in the pure exam', () => {
    for (const over of [{ explain: 'minimal' as const }, { tabletop: true, hideHints: true }]) {
      ready(over)
      expect(st().finishDeployment()).toBe(true)
    }
  })
})
