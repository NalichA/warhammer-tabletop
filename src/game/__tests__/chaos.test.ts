import { describe, expect, it } from 'vitest'
import { listPoints, presetList } from '../army/armyList'
import { seededRoller } from '../dice/dice'
import { apply, meleeSetup, shootPlan, stratagemActions, validate } from '../engine'
import { alive } from '../gameState'
import { WEAPONS } from '../data/datasheets'
import type { GameState } from '../types'
import { battle, column, place } from './helpers'

/** Chaos Space Marines (west) against Space Marines (east) on an empty Combat Patrol board. */
function setup(phase: GameState['phase'] = 'shooting') {
  const s = battle('chaos_space_marines', 'marines', phase, 'chaos_space_marines')
  const find = (ds: string) => s.units.find((u) => u.datasheetId === ds)!
  const foe = (ds: string) => s.units.find((u) => u.owner === 'marines' && u.datasheetId === ds)!
  return { s, find, foe }
}
const wounds = (s: GameState, id: string) => alive(s.units.find((u) => u.id === id)!).reduce((n, m) => n + m.wounds, 0)

describe('Chaos Space Marines: the army', () => {
  it('every preset is close to its limit', () => {
    for (const limit of [500, 1000, 1500, 2000, 2500] as const) expect(listPoints(presetList('chaos_space_marines', limit))).toBeGreaterThan(limit * 0.85)
  })
})

describe('Chaos Space Marines: Dark Pacts', () => {
  it('a pact is free, takes a Leadership test and gives the weapons Lethal Hits until the end of the phase', () => {
    const { s, find, foe } = setup('shooting')
    const leg = find('legionaries')
    const target = foe('intercessors')
    place(s, leg.id, column(10, 8, 10, 1.3))
    place(s, target.id, column(20, 8, 5, 1.3))
    const cp = s.players.chaos_space_marines.cp
    const cmd = { type: 'stratagem' as const, id: 'pactLethal' as const, unitId: leg.id }
    expect(validate(s, cmd)).toEqual({ ok: true })
    const after = apply(s, cmd, seededRoller(1))
    expect(after.players.chaos_space_marines.cp).toBe(cp)
    expect(after.diceLog.some((d) => d.title.includes(leg.name))).toBe(true)
    const l2 = after.units.find((u) => u.id === leg.id)!
    expect(validate(after, cmd).ok).toBe(false) // one pact per phase
    const groups = shootPlan(after, l2, after.units.find((u) => u.id === target.id)!).groups
    for (const g of groups) expect(g.ctx.lethalHits).toBe(true)
  })

  it('a failed pact costs D3 mortal wounds', () => {
    const { s, find, foe } = setup('shooting')
    const leg = find('legionaries')
    place(s, leg.id, column(10, 8, 10, 1.3))
    place(s, foe('intercessors').id, column(20, 8, 5, 1.3))
    const before = wounds(s, leg.id)
    // seed search: find a roll that fails the Ld 6+ test
    for (let seed = 1; seed < 200; seed++) {
      const after = apply(s, { type: 'stratagem', id: 'pactSustained', unitId: leg.id }, seededRoller(seed))
      if (wounds(after, leg.id) < before) {
        expect(before - wounds(after, leg.id)).toBeLessThanOrEqual(3)
        return
      }
    }
    throw new Error('no failed pact in 200 seeds')
  })

  it('Dark Ascension: near a Helbrute a pact gives both Lethal and Sustained Hits', () => {
    const { s, find, foe } = setup('shooting')
    const leg = find('legionaries')
    const hb = find('helbrute')
    const target = foe('intercessors')
    place(s, leg.id, column(10, 8, 10, 1.3))
    place(s, hb.id, [{ x: 13, y: 12 }])
    place(s, target.id, column(20, 8, 5, 1.3))
    const after = apply(s, { type: 'stratagem', id: 'pactLethal', unitId: leg.id }, seededRoller(3))
    const l2 = after.units.find((u) => u.id === leg.id)!
    expect(l2.phaseBuffs).toEqual(expect.arrayContaining(['pactLethal', 'pactSustained']))
  })
})

describe('Chaos Space Marines: Focus of Hatred and abilities', () => {
  it('the toughest enemy is picked in the Command phase; the panel lets the player pick another; attacks re-roll hits', () => {
    const { s, find, foe } = setup('command')
    s.players.chaos_space_marines.hatredId = undefined
    const leg = find('legionaries')
    place(s, leg.id, column(10, 8, 10, 1.3))
    const target = foe('intercessors')
    // one army-wide choice: the buttons come from a single unit, one per enemy
    const offered = s.units.filter((u) => u.owner === 'chaos_space_marines').flatMap((u) => stratagemActions(s, u.id)).filter((a) => a.cmd?.type === 'stratagem' && a.cmd.id === 'focusOfHatred')
    expect(offered.length).toBe(s.units.filter((u) => u.owner === 'marines').length)
    const pick = offered.map((a) => a.cmd!).find((c) => c.type === 'stratagem' && c.targetId === target.id)!
    const after = apply(s, pick, seededRoller(4))
    expect(after.players.chaos_space_marines.hatredId).toBe(target.id)
    const ctx = meleeSetup(after, after.units.find((u) => u.id === leg.id)!, after.units.find((u) => u.id === target.id)!, WEAPONS.csmCcw.profiles[0]).ctx
    expect(ctx.rerollHits).toBe('all')
  })

  it('Veterans of the Long War re-roll wound rolls of 1 in melee', () => {
    const { s, find, foe } = setup('fight')
    s.players.chaos_space_marines.hatredId = undefined
    const ctx = meleeSetup(s, find('legionaries'), foe('redemptor'), WEAPONS.csmCcw.profiles[0]).ctx
    expect(ctx.rerollWounds).toBe('ones')
  })
})
