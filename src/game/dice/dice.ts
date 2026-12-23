import type { RandomDie } from '../types'
// Deterministic dice. The RNG state lives in GameState.rng so a saved game
// replays identically; tests can inject a scripted roller.

/** What a die is for, so a player can roll it at the table instead (`manualRoller`). The engine passes it where a
 * player would pick up dice; plain rollers ignore it, so the dice and the replays do not change. */
export type DieKind = 'attacks' | 'hit' | 'wound' | 'save' | 'fnp' | 'damage' | 'charge' | 'advance'
export interface DieHint {
  kind: DieKind
  /** a re-roll of a die of this kind */
  reroll?: boolean
  /** what the die needs, for the player: "3+", "D3" */
  need?: string
}

export interface Roller {
  d6(hint?: DieHint): number
  /** current RNG state to store back into GameState */
  state(): number
}

/** mulberry32 PRNG */
export function seededRoller(seed: number): Roller {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { d6: () => Math.floor(next() * 6) + 1, state: () => s }
}

/** Returns the given values in order; throws when exhausted (test helper). */
export function scriptedRoller(values: number[], seed = 1): Roller {
  let i = 0
  return {
    d6: () => {
      if (i >= values.length) throw new Error(`scripted dice exhausted after ${values.length} rolls`)
      return values[i++]
    },
    state: () => seed,
  }
}

export const rollMany = (r: Roller, n: number, hint?: DieHint) => Array.from({ length: n }, () => r.d6(hint))

/** D3 = D6 halved, rounded up. */
export const rollDie = (r: Roller, die: RandomDie, hint?: DieHint): number =>
  die === '3D3' ? Math.ceil(r.d6(hint) / 2) + Math.ceil(r.d6(hint) / 2) + Math.ceil(r.d6(hint) / 2) : die === '2D6' ? r.d6(hint) + r.d6(hint) : die === 'D3' ? Math.ceil(r.d6(hint) / 2) : r.d6(hint)

export const avgDie = (die: RandomDie | undefined) => (die === 'D3' ? 2 : die === 'D6' ? 3.5 : die === '3D3' ? 6 : die === '2D6' ? 7 : 0)

/** "D3+3", "D6", "4" */
export const fmtRandom = (fixed: number, die?: RandomDie) => (die ? (fixed ? `${die}+${fixed}` : die) : `${fixed}`)
