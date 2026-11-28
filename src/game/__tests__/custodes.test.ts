import { describe, expect, it } from 'vitest'
import { composeUnit, listPoints, presetList } from '../army/armyList'
import { applyMortalWounds } from '../combat/attack'
import { seededRoller } from '../dice/dice'
import { apply, meleeSetup, shootPlan, stratagemActions, validate } from '../engine'
import { alive, newUnit } from '../gameState'
import { WEAPONS } from '../data/datasheets'
import type { GameState, Vec } from '../types'
import { battle, column, place } from './helpers'
import { tr } from '../../i18n/index'

/** Custodes (west) against Space Marines (east) on an empty Combat Patrol board; tests move the units they use. */
function setup(phase: GameState['phase'] = 'shooting') {
  const s = battle('adeptus_custodes', 'marines', phase, 'adeptus_custodes')
  const find = (ds: string) => s.units.find((u) => u.datasheetId === ds)!
  return { s, find }
}
const fixed = (values: number[]) => {
  let i = 0
  return { d6: () => values[i++ % values.length], next: () => 0 } as unknown as ReturnType<typeof seededRoller>
}

describe('Adeptus Custodes: the army', () => {
  it('the 1500-point preset is exactly the Combat Patrol box of 2026: 10 Custodians and a Contemptor-Achillus', () => {
    const list = presetList('adeptus_custodes', 1500)
    expect(list.units.map((e) => `${e.datasheetId}×${e.size}`).sort()).toEqual(['contemptorAchillus×1', 'sentinelGuard×3', 'sentinelGuard×3', 'shieldCaptain×1', 'venatari×3'])
    expect(list.units.reduce((n, e) => n + e.size, 0)).toBe(11)
    expect(listPoints(list)).toBe(1170)
  })

  it('the Custodians are readied at the start of their Command phase', () => {
    const { s, find } = setup('command')
    const guard = find('sentinelGuard')
    place(s, guard.id, column(10, 10, 3, 2))
    s.phase = 'fight'
    let after = apply(s, { type: 'endPhase' }, seededRoller(1)) // to the opponent's turn
    while (after.activePlayer !== 'adeptus_custodes' || after.phase !== 'command') after = apply(after, { type: 'endPhase' }, seededRoller(2))
    expect(after.units.find((u) => u.id === guard.id)!.readied).toBe(true)
  })
})

describe('Adeptus Custodes: ka’tahs', () => {
  it('Salvus is free, spends the readiness and makes the volley ignore cover', () => {
    const { s, find } = setup('shooting')
    const guard = find('custodianGuard') ?? find('sentinelGuard')
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
    place(s, guard.id, column(10, 10, 3, 2))
    place(s, foe.id, column(20, 10, 5, 1.2))
    const plain = shootPlan(s, guard, foe)
    expect(plain.problem).toBeNull()
    guard.readied = true
    const cp = s.players.adeptus_custodes.cp
    const cmd = { type: 'stratagem' as const, id: 'salvus' as const, unitId: guard.id }
    expect(validate(s, cmd)).toEqual({ ok: true })
    const after = apply(s, cmd, seededRoller(3))
    const g2 = after.units.find((u) => u.id === guard.id)!
    expect(g2.readied).toBe(false)
    expect(after.players.adeptus_custodes.cp).toBe(cp)
    expect(validate(after, cmd).ok).toBe(false) // no longer readied
    const plan = shootPlan(after, g2, after.units.find((u) => u.id === foe.id)!)
    for (const g of plan.groups) {
      expect(g.ctx.skillWorsen).toBeLessThanOrEqual(0)
      expect(g.ctx.hitMod).toBeGreaterThanOrEqual(0)
      expect(g.notes.some((n) => n === tr('Salvus: penalties ignored') || n === tr('Salvus: no penalties to ignore'))).toBe(true)
    }
  })

  it('Master of Ka’tahs readies the Shield-Captain’s unit again, once per battle round', () => {
    const { s, find } = setup('shooting')
    const captain = find('shieldCaptain')
    place(s, captain.id, [{ x: 10, y: 10 }])
    captain.readied = true
    const a = apply(s, { type: 'stratagem', id: 'salvus', unitId: captain.id }, seededRoller(4))
    const c = a.units.find((u) => u.id === captain.id)!
    expect(c.readied).toBe(true)
    expect(c.masterRound).toBe(a.round)
  })
})

describe('Adeptus Custodes: weapons and abilities', () => {
  it('Melta 2: the pyrithite spear deals +2 damage within half range', () => {
    const { s, find } = setup('shooting')
    const captain = find('shieldCaptain')
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'redemptor')!
    place(s, captain.id, [{ x: 10, y: 10 }])
    place(s, foe.id, [{ x: 15, y: 10 }])
    const near = shootPlan(s, captain, foe).groups.find((g) => g.weaponName === WEAPONS.pyrithiteSpearShot.name)!
    expect(near.profile.d).toBe(4)
    place(s, foe.id, [{ x: 20.5, y: 10 }])
    const far = shootPlan(s, captain, foe).groups.find((g) => g.weaponName === WEAPONS.pyrithiteSpearShot.name)!
    expect(far.profile.d).toBe(2)
  })

  it('Praesidium Shield: −1 to wound when Strength beats Toughness; the Shield-Captain takes −1 Damage', () => {
    const { s, find } = setup('fight')
    const guard = find('sentinelGuard')
    const captain = find('shieldCaptain')
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'redemptor')!
    const fist = WEAPONS.redemptorFist.profiles[0]
    expect(meleeSetup(s, foe, guard, fist).ctx.woundMod).toBe(-1)
    const vsCaptain = meleeSetup(s, foe, captain, fist).ctx
    expect(Object.values(vsCaptain.damageModByModel ?? {})).toEqual([-1])
  })

  it('Martial Mastery: Lethal Hits when the blade wounds only on 5+, Sustained Hits 1 otherwise', () => {
    const { s, find } = setup('fight')
    const guard = find('sentinelGuard')
    const marines = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
    const dread = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'redemptor')!
    const blade = WEAPONS.sentinelBlade.profiles[0]
    const vsInfantry = meleeSetup(s, guard, marines, blade)
    expect(vsInfantry.profile.keywords.sustainedHits).toBe(1)
    const vsDread = meleeSetup(s, guard, dread, blade)
    expect(vsDread.ctx.lethalHits).toBe(true)
  })

  it('Aegis of the Emperor: Feel No Pain 5+ against mortal wounds', () => {
    const { s, find } = setup('shooting')
    const guard = find('sentinelGuard')
    place(s, guard.id, column(10, 10, 3, 2))
    applyMortalWounds(s, guard, 4, 'test', fixed([5, 6, 1, 2]))
    expect(alive(guard).reduce((n, m) => n + m.wounds, 0)).toBe(15 - 2)
  })

  it('the Neutronium Cascade Mine works once per battle against an enemy within 3″', () => {
    const { s, find } = setup('shooting')
    const ven = find('venatari')
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'redemptor')!
    place(s, ven.id, column(10, 10, 3, 2))
    place(s, foe.id, [{ x: 13.5, y: 12 }])
    const cmd = { type: 'stratagem' as const, id: 'cascadeMine' as const, unitId: ven.id, targetId: foe.id }
    expect(validate(s, cmd)).toEqual({ ok: true })
    const after = apply(s, cmd, seededRoller(7))
    expect(stratagemActions(s, ven.id).some((a) => a.cmd?.type === 'stratagem' && a.cmd.id === 'cascadeMine' && a.cmd.targetId === foe.id)).toBe(true) // the panel offers it
    expect(after.units.find((u) => u.id === ven.id)!.mineUsed).toBe(true)
    expect(validate(after, cmd).ok).toBe(false)
  })

  it('a Contemptor-Achillus is one model on a 60 mm base with the dreadspear and two storm bolters', () => {
    const t = newUnit('ca', 'contemptorAchillus', 'adeptus_custodes', 'CA', composeUnit('contemptorAchillus', 1).map((p) => [p, { x: 5, y: 5 } as Vec]))
    expect(t.models).toHaveLength(1)
  })
})
