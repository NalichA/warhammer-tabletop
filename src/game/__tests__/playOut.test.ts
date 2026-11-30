// A destroyed army does not end the battle (Mission Deck 2026-27, "End the Battle"): the battle runs its five rounds,
// the destroyed side's turns pass by themselves, and the winner is decided on VP.
import { describe, expect, it } from 'vitest'
import { decide } from '../ai/ai'
import { seededRoller } from '../dice/dice'
import { apply, validate, wipedOut } from '../engine'
import { alive, unitsOf } from '../gameState'
import type { GameState } from '../types'
import { bare, started } from './helpers'

const END = { type: 'endPhase' } as const

/** Marines against Orks with every Ork model removed, in the Marines' Movement phase of round `round`. */
function orksDestroyed(round = 2): GameState {
  const s = bare('movement', 'marines')
  s.round = round
  for (const u of s.units) if (u.owner === 'orks') for (const m of u.models) m.destroyed = true
  return s
}

/** The active player ends every phase until the battle is over. */
function passTurns(s: GameState): GameState {
  const r = seededRoller(7)
  for (let n = 0; n < 99 && !s.winner; n++) s = apply(s, END, r)
  return s
}

describe('a destroyed army', () => {
  it('does not end the battle: it is noted once, and the other side plays on', () => {
    let s = orksDestroyed()
    expect(wipedOut(s, 'orks')).toBe(true)
    s = apply(s, END, seededRoller(1))
    expect(s.winner).toBeNull()
    expect(s.players.orks.destroyed).toBe(true)
    expect(s.players.marines.destroyed).toBeUndefined()
    expect(s.log.filter((l) => l.text.includes('уничтожена')).length).toBe(1)
    expect(s.activePlayer).toBe('marines')
    expect(s.phase).toBe('shooting')
  })

  it('has its turns pass by themselves: after the Marines’ turn it is the Marines’ turn again, a round later', () => {
    // Movement, Shooting, Charge and Fight: four phases end the Marines' turn
    let s = orksDestroyed(2)
    for (let n = 0; n < 4; n++) s = apply(s, END, seededRoller(7))
    expect(s.winner).toBeNull()
    expect(s.activePlayer).toBe('marines')
    expect(s.round).toBe(3)
    expect(s.phase).toBe('command')
    // the Orks' turn left its trace in the log, and nothing waits for their answer
    expect(s.log.some((l) => l.player === 'orks' && l.round === 2)).toBe(true)
    expect(s.reaction).toBeNull()
  })

  it('loses on VP only: the battle ends after round 5, and a destroyed army that is ahead still wins', () => {
    const ahead = orksDestroyed(3)
    ahead.players.orks.vp = 30
    ahead.players.marines.vp = 10
    const a = passTurns(ahead)
    expect(a.round).toBe(5)
    expect(a.winner).toBe('orks')

    const behind = orksDestroyed(3)
    behind.players.orks.vp = 10
    behind.players.marines.vp = 30
    expect(passTurns(behind).winner).toBe('marines')
  })

  it('leaves the objectives to the other side: it scores in each of its Command phases to the end', () => {
    const s = orksDestroyed(2)
    const holder = unitsOf(s, 'marines')[0]
    s.objectives = [{ id: 'o1', pos: { ...alive(holder)[0].pos }, controller: null }]
    const end = passTurns(s)
    // Command phases of rounds 3, 4 and 5, 5 VP each (training rule)
    expect(end.players.marines.vp).toBe(15)
    expect(end.players.orks.vp).toBe(0)
    expect(end.winner).toBe('marines')
  })

  it('both armies destroyed: the rest of the battle passes at once, and VP decide', () => {
    const s = orksDestroyed(2)
    const last = unitsOf(s, 'marines')
    for (const u of last.slice(1)) for (const m of u.models) m.destroyed = true
    s.players.marines.vp = 5
    // the last Marine unit is removed, then the active player ends the phase
    for (const m of last[0].models) m.destroyed = true
    const end = apply(s, END, seededRoller(3))
    expect(end.winner).toBe('marines')
    expect(end.round).toBe(5)
  })

  it('the AI plays the battle out on an empty battlefield with legal commands, and goes for the objectives', () => {
    let s = started(11)
    for (const u of s.units) if (u.owner === 'orks') for (const m of u.models) m.destroyed = true
    const r = seededRoller(5)
    let moves = 0
    for (let n = 0; n < 600 && !s.winner; n++) {
      const d = decide(s, 'standard')!
      const v = validate(s, d.cmd)
      if (!v.ok) throw new Error(`illegal AI command ${JSON.stringify(d.cmd)}: ${v.reason}`)
      if (d.cmd.type === 'move' || d.cmd.type === 'declareAdvance') moves++
      s = apply(s, d.cmd, r)
    }
    expect(s.winner).toBe('marines')
    expect(s.round).toBe(5)
    expect(moves).toBeGreaterThan(0)
    expect(s.players.marines.vp).toBeGreaterThan(0)
  })
})
