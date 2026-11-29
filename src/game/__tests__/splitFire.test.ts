import { describe, expect, it } from 'vitest'
import { decide } from '../ai/ai'
import { seededRoller } from '../dice/dice'
import { apply, shootPlan, validate } from '../engine'
import { alive } from '../gameState'
import { WEAPONS } from '../data/datasheets'
import type { Command, GameState } from '../types'
import { battle, column, place } from './helpers'
import { tr } from '../../i18n/index'

// Split fire (core rules 04.02): a target is selected for each weapon, so the weapons of one unit may shoot at different
// enemy units. Here the unit shoots in several volleys: each `shoot` names one target and, optionally, the weapon types
// that fire; a weapon that has fired stays silent for the rest of the phase.

/** Space Marines (west) against Orks (east) on an empty Combat Patrol board, Marines shooting. */
function setup() {
  const s = battle('marines', 'orks', 'shooting', 'marines')
  const ints = s.units.find((u) => u.datasheetId === 'intercessors')!
  const [boyzA, boyzB] = s.units.filter((u) => u.owner === 'orks' && u.datasheetId === 'boyz')
  for (const u of s.units) if (![ints.id, boyzA.id, boyzB.id].includes(u.id)) for (const m of u.models) m.destroyed = true
  place(s, ints.id, column(10, 10, 5, 1.5))
  place(s, boyzA.id, column(24, 6, 10, 1.2))
  place(s, boyzB.id, column(24, 20, 10, 1.2))
  const unit = (st: GameState, id: string) => st.units.find((u) => u.id === id)!
  return { s, ints, boyzA, boyzB, unit }
}
/** Ten bases in two files. */
const block = (x: number, y: number) => Array.from({ length: 10 }, (_, i) => ({ x: x + (i % 2), y: y + Math.floor(i / 2) * 1.2 }))
const shoot = (unitId: string, targetId: string, weapons?: string[]): Command => ({ type: 'shoot', unitId, targetId, ...(weapons ? { weapons } : {}) })

describe('split fire', () => {
  it('a weapon type held back from the first volley shoots at another target in the second', () => {
    const { s, ints, boyzA, boyzB, unit } = setup()
    const launcher = WEAPONS.grenadeLauncher.name, rifle = WEAPONS.boltRifle.name
    const all = shootPlan(s, ints, boyzA).groups.map((g) => g.weaponName)
    expect(all).toEqual(expect.arrayContaining([launcher, rifle]))
    // only the bolt rifles at the first mob
    expect(shootPlan(s, ints, boyzA, { weapons: ['boltRifle'] }).groups.map((g) => g.weaponName)).toEqual([rifle])
    const first = apply(s, shoot(ints.id, boyzA.id, ['boltRifle']), seededRoller(1))
    expect(unit(first, ints.id).shot).toBe(true)
    // the grenade launcher is what is left: it may shoot the other mob, and the rifles may not shoot again
    expect(validate(first, shoot(ints.id, boyzB.id))).toEqual({ ok: true })
    expect(shootPlan(first, unit(first, ints.id), unit(first, boyzB.id)).groups.map((g) => g.weaponName)).toEqual([launcher])
    const second = apply(first, shoot(ints.id, boyzB.id), seededRoller(2))
    expect(validate(second, shoot(ints.id, boyzA.id))).toEqual({ ok: false, reason: tr('Every weapon of the unit that could shoot has already fired in this phase.') })
  })

  it('models that could not reach the first target shoot at another one afterwards', () => {
    const { s, ints, boyzA, boyzB, unit } = setup()
    // two columns of Intercessors far apart: each can reach only the mob in front of it
    place(s, ints.id, [{ x: 10, y: 2 }, { x: 10, y: 3.5 }, { x: 10, y: 26 }, { x: 10, y: 27.5 }, { x: 10, y: 29 }])
    place(s, boyzA.id, block(30, 1))
    place(s, boyzB.id, block(30, 25))
    const p1 = shootPlan(s, ints, boyzA)
    expect(p1.problem).toBeNull()
    expect(p1.firingModels.length).toBeLessThan(alive(ints).length)
    const first = apply(s, shoot(ints.id, boyzA.id), seededRoller(1))
    const p2 = shootPlan(first, unit(first, ints.id), unit(first, boyzB.id))
    expect(p2.problem).toBeNull()
    // nobody fires twice
    expect(p2.firingModels.some((m) => p1.firingModels.some((x) => x.id === m.id))).toBe(false)
    expect(p1.firingModels.length + p2.firingModels.length).toBe(alive(ints).length)
  })

  it('a model that has fired its rifle does not fire its pistol in the same phase', () => {
    const { s, ints, boyzA, boyzB, unit } = setup()
    place(s, boyzB.id, column(18, 8, 10, 1.2)) // within 12″: pistol range
    const first = apply(s, shoot(ints.id, boyzA.id), seededRoller(1))
    const pistols: Command = { type: 'shoot', unitId: ints.id, targetId: boyzB.id, usePistols: true }
    expect(validate(first, pistols).ok).toBe(false)
    expect(shootPlan(first, unit(first, ints.id), unit(first, boyzB.id), { usePistols: true }).groups).toEqual([])
  })

  it('the fired weapons are forgotten at the start of the next turn', () => {
    const { s, ints, boyzA, unit } = setup()
    let st = apply(s, shoot(ints.id, boyzA.id), seededRoller(1))
    expect(unit(st, ints.id).fired?.length).toBeGreaterThan(0)
    for (let i = 0; i < 40 && !(st.activePlayer === 'marines' && st.phase === 'shooting' && st.round > s.round); i++) {
      if (st.winner) return
      const d = st.activePlayer === 'marines' && !st.reaction ? { cmd: { type: 'endPhase' } as Command } : decide(st, 'beginner')!
      st = apply(st, st.reaction ? { type: 'passReaction' } : d.cmd, seededRoller(st.rng))
    }
    expect(unit(st, ints.id).fired).toBeUndefined()
    expect(unit(st, ints.id).shot).toBe(false)
  })

  it('the tactical AI shoots what is left at another target; the beginner AI shoots once', () => {
    const { s, ints, boyzA, boyzB } = setup()
    place(s, ints.id, [{ x: 10, y: 2 }, { x: 10, y: 3.5 }, { x: 10, y: 26 }, { x: 10, y: 27.5 }, { x: 10, y: 29 }])
    place(s, boyzA.id, block(30, 1))
    place(s, boyzB.id, block(30, 25))
    const volleys = (level: 'standard' | 'beginner') => {
      let st = s
      const targets: string[] = []
      for (let i = 0; i < 12; i++) {
        const d = decide(st, level)!
        if (d.cmd.type === 'endPhase') break
        if (d.cmd.type === 'shoot') targets.push(d.cmd.targetId)
        st = apply(st, st.reaction ? { type: 'passReaction' } : d.cmd, seededRoller(5 + i))
        if (st.reaction) st = apply(st, { type: 'passReaction' }, seededRoller(1))
      }
      return targets
    }
    expect(new Set(volleys('standard'))).toEqual(new Set([boyzA.id, boyzB.id]))
    expect(volleys('beginner')).toHaveLength(1)
  })
})
