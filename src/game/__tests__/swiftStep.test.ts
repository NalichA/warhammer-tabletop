import { describe, expect, it } from 'vitest'
import { decide } from '../ai/ai'
import { presetList } from '../army/armyList'
import { seededRoller } from '../dice/dice'
import { apply, startGame, validate } from '../engine'
import { scenarioById } from '../scenarios/scenarios'

// Found by the balance run of 2026-11-29 (1000-point presets): the AI moved an Aeldari Ranger 7.005″ with M7 and did
// not use Swift as the Wind, because it asked for the bonus only above M + 0.01″ while the engine allows M + EPS.
describe('AI: Swift as the Wind for a step just over Move', () => {
  it('Aeldari against Chaos Space Marines, 1000 points, seed 2: every AI command of the first 80 is legal', { timeout: 180_000 }, () => {
    const armies = { aeldari: presetList('aeldari', 1000), chaos_space_marines: presetList('chaos_space_marines', 1000) }
    let s = startGame(scenarioById('combat-patrol').build(['aeldari', 'chaos_space_marines'], armies), seededRoller(2))
    for (let n = 0; n < 80 && !s.winner; n++) {
      const d = decide(s, 'standard')!
      expect(validate(s, d.cmd), `command ${n}: ${JSON.stringify(d.cmd).slice(0, 200)}`).toEqual({ ok: true })
      s = apply(s, d.cmd, seededRoller(s.rng))
    }
  })
})
