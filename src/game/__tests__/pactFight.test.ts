import { describe, expect, it } from 'vitest'
import { decide } from '../ai/ai'
import type { Roller } from '../dice/dice'
import { apply, validate } from '../engine'
import type { GameState } from '../types'
import { battle, column, place } from './helpers'

/** Every die rolls a 1: the Leadership test fails and the pact costs one mortal wound. */
const ones: Roller = { d6: () => 1, state: () => 1 }

// Found by a balance run: a failed Dark Pact killed the only model of the unit in engagement range, the unit could no
// longer fight, and the Fight phase kept waiting for a Chaos unit to fight (the AI had no command left).
describe('a failed Dark Pact that takes the unit out of engagement range', () => {
  it('the fights move on', () => {
    const s: GameState = battle('chaos_space_marines', 'marines', 'fight', 'chaos_space_marines')
    const leg = s.units.find((u) => u.datasheetId === 'legionaries')!
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
    // nine Legionaries far back, one wounded Legionary in base contact with the Intercessors
    place(s, leg.id, [{ x: 20, y: 10 }, ...column(4, 4, 9, 1.4)])
    leg.models[0].wounds = 1
    place(s, foe.id, column(21.4, 10, 5, 1.4))
    for (const u of s.units) if (u.id !== leg.id && u.id !== foe.id) for (const m of u.models) m.destroyed = true
    s.fight = { selecting: 'chaos_space_marines', step: 'rest' }
    expect(validate(s, { type: 'fight', unitId: leg.id, targetId: foe.id })).toEqual({ ok: true })

    const after = apply(s, { type: 'stratagem', id: 'pactLethal', unitId: leg.id }, ones)
    expect(after.units.find((u) => u.id === leg.id)!.models[0].destroyed).toBe(true)
    // nobody is in engagement range any more: the fights are over, and the AI can end the phase
    expect(after.fight).toBeNull()
    expect(decide(after, 'standard')).not.toBeNull()
  })
})
