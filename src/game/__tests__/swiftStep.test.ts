import { describe, expect, it } from 'vitest'
import { decide } from '../ai/ai'
import { presetList } from '../army/armyList'
import { seededRoller } from '../dice/dice'
import { apply, startGame, validate } from '../engine'
import { scenarioById } from '../scenarios/scenarios'

// Found by the balance run of 2026-11-29 (1000-point presets): the AI moved an Aeldari Ranger 7.005″ with M7 and did
// not use Swift as the Wind, because it asked for the bonus only above M + 0.01″ while the engine allows M + EPS.
// Both battles were found with the Aeldari 1000-point preset of that day; it is pinned here, since the preset has changed.
const unit = (datasheetId: string, size: number) => ({ datasheetId, size })
const AELDARI = {
  limit: 1000 as const,
  units: [unit('farseer', 1), unit('autarch', 1), unit('guardianDefenders', 11), unit('guardianDefenders', 11), unit('aeldariRangers', 10), unit('aeldariRangers', 5),
    unit('wraithguard', 5), unit('swoopingHawks', 5), unit('direAvengers', 10), unit('windriders', 3)],
}

describe('AI: Swift as the Wind for a step just over Move', () => {
  it('Aeldari against Chaos Space Marines, 1000 points, seed 2: every AI command of the first 80 is legal', { timeout: 180_000 }, () => {
    const armies = { aeldari: AELDARI, chaos_space_marines: presetList('chaos_space_marines', 1000) }
    let s = startGame(scenarioById('combat-patrol').build(['aeldari', 'chaos_space_marines'], armies), seededRoller(2))
    for (let n = 0; n < 80 && !s.winner; n++) {
      const d = decide(s, 'standard')!
      expect(validate(s, d.cmd), `command ${n}: ${JSON.stringify(d.cmd).slice(0, 200)}`).toEqual({ ok: true })
      s = apply(s, d.cmd, seededRoller(s.rng))
    }
  })
})

// Found by the same balance runs: a failed Dark Pact killed the only Terminator in engagement range, the unit could no
// longer fight, and the Fight phase waited for a Chaos unit that did not exist (the AI had no command left).
describe('a failed Dark Pact that takes the unit out of engagement range', () => {
  it('Aeldari against Chaos Space Marines (with Terminators), seed 1: the AI always has a legal command', { timeout: 180_000 }, () => {
    const one = (datasheetId: string, size: number) => ({ datasheetId, size })
    const chaos = { limit: 1000 as const, units: [one('chaosLord', 1), one('darkApostle', 3), one('legionaries', 10), one('legionaries', 10), one('havocs', 5), one('chaosTerminators', 5), one('helbrute', 1)] }
    let s = startGame(scenarioById('combat-patrol').build(['aeldari', 'chaos_space_marines'], { aeldari: AELDARI, chaos_space_marines: chaos }), seededRoller(1))
    for (let n = 0; n < 160 && !s.winner; n++) {
      const d = decide(s, 'standard')
      expect(d, `command ${n}: phase ${s.phase}, ${s.activePlayer}`).not.toBeNull()
      expect(validate(s, d!.cmd)).toEqual({ ok: true })
      s = apply(s, d!.cmd, seededRoller(s.rng))
    }
  })
})
