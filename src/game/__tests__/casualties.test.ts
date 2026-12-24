import { describe, expect, it } from 'vitest'
import { applyDamage, pickModelForDamage } from '../combat/attack'
import { alive, checkCoherency, strayModels } from '../gameState'
import type { UnitState, Vec } from '../types'
import { bare, place } from './helpers'

/** The Intercessors (equal models) of a bare board at these positions. */
function squad(at: Vec[]): UnitState {
  const s = bare('shooting')
  place(s, 'int', at)
  return s.units.find((u) => u.id === 'int')!
}
const inCoherency = (u: UnitState) => checkCoherency(alive(u).map((m) => ({ m, pos: m.pos }))) === null
/** A chain whose first model in the list stands in the middle, as after a few moves. */
const CHAIN: Vec[] = [2, 1, 3, 0, 4].map((i) => ({ x: 10, y: 5 + i * 2.5 }))

describe('casualties and coherency', () => {
  it('takes the end of a chain, not the link in its middle, down to the last model', () => {
    const u = squad(CHAIN)
    expect(inCoherency(u)).toBe(true)
    while (alive(u).length > 1) {
      applyDamage(u, 2)
      expect(inCoherency(u), `${alive(u).length} left`).toBe(true)
    }
  })

  it('keeps the first model of the list when any loss is fine, and the wounded model whatever it breaks', () => {
    const block = squad([0, 1].flatMap((i) => [{ x: 10, y: 5 + i * 1.5 }, { x: 11.5, y: 5 + i * 1.5 }]))
    expect(pickModelForDamage(block)!.id).toBe(alive(block)[0].id)
    const int = squad(CHAIN)
    expect(pickModelForDamage(int)!.id).not.toBe(int.models[0].id)
    int.models[0].wounds = 1
    expect(pickModelForDamage(int)!.id).toBe(int.models[0].id)
  })

  it('a unit already out of coherency loses the stray first', () => {
    const u = squad([{ x: 10, y: 5 }, { x: 10, y: 6.5 }, { x: 10, y: 8 }, { x: 10, y: 14 }])
    expect(strayModels(alive(u))).toBe(1)
    expect(pickModelForDamage(u)!.id).toBe(alive(u)[3].id)
  })
})
