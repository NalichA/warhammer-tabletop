// Golden-master regression test for engine + AI.
//
// Plays AI-vs-AI games to the end (seeds x scenarios x AI levels) using the
// STORE-STYLE path (fresh `seededRoller(state.rng)` for every command, exactly like
// src/store.ts dispatch) and compares a compact fingerprint of each game with the
// inline GOLDEN table below: winner, final round, VP, action count, a hash of the final
// state and a hash of the dice-log values.
//
// A failure here means dice order, RNG consumption, or game outcomes changed.
//
// Regenerating the table is legitimate ONLY for an intentional rules/AI-behaviour change
// (never for refactors, instrumentation or "it's flaky" - it is fully deterministic):
//   UPDATE_GOLDEN=1 npx vitest run src/game/__tests__/golden.test.ts --disableConsoleIntercept
// The test prints a paste-ready table to the console (and still asserts, so it fails
// until you paste it). It never writes files; paste the output over GOLDEN by hand and
// review the diff.
//
// Hash normalization drops every property named `meta` (so optional instrumentation fields
// added to DiceEntry later do not change hashes) and sorts object keys (so reordering an
// object literal in a refactor does not change hashes).

import { describe, expect, it } from 'vitest'
import { decide, type AiLevel } from '../ai/ai'
import { seededRoller } from '../dice/dice'
import { apply, startGame, validate } from '../engine'
import { SCENARIOS } from '../scenarios/scenarios'
import type { GameState } from '../types'

// seed 5 (not 3): Orks win the roll-off and go first; seeds 1 and 2 give Marines first turn
const SEEDS = [1, 2, 5]
const LEVELS: AiLevel[] = ['beginner', 'standard']
const ACTION_CAP = 3000

interface Golden {
  winner: string
  round: number
  marinesVp: number
  orksVp: number
  actions: number
  stateHash: string
  diceHash: string
}

/** Recursively drop `meta` properties and sort object keys (nothing else). */
function normalize(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(normalize)
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {}
    for (const k of Object.keys(v).sort()) if (k !== 'meta') out[k] = normalize((v as Record<string, unknown>)[k])
    return out
  }
  return v
}

/** FNV-1a 32-bit over the JSON of the normalized value. */
function hash(v: unknown): string {
  const str = JSON.stringify(normalize(v))
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

function play(scenarioIdx: number, level: AiLevel, seed: number): Golden {
  let s: GameState = startGame(SCENARIOS[scenarioIdx].build(), seededRoller(seed))
  let actions = 0
  while (!s.winner) {
    if (actions >= ACTION_CAP) throw new Error(`action cap ${ACTION_CAP} hit (${SCENARIOS[scenarioIdx].id}/${level}/${seed})`)
    const d = decide(s, level)
    if (!d) throw new Error('AI returned no decision before game end')
    const v = validate(s, d.cmd)
    if (!v.ok) throw new Error(`illegal AI command ${JSON.stringify(d.cmd)}: ${v.reason}`)
    s = apply(s, d.cmd, seededRoller(s.rng))
    actions++
  }
  const diceValues = s.diceLog.map((e) => e.steps.map((st) => st.dice.map((x) => x.value)))
  return {
    winner: String(s.winner),
    round: s.round,
    marinesVp: s.players.marines.vp,
    orksVp: s.players.orks.vp,
    actions,
    stateHash: hash(s),
    diceHash: hash(diceValues),
  }
}

const key = (scenarioId: string, level: AiLevel, seed: number) => `${scenarioId}|${level}|${seed}`

// Re-recorded on 9c8381b (after #17 and #18). Two reasons, checked by running this test at every merge since it was
// written: (1) the stateHash of 'combat-patrol|standard|1' and '|2' never matched, from the commit that recorded the
// table onwards (the same values on Windows/Node 24 and in Linux CI/Node 22), while every other field matched up to #16;
// (2) #17 and #18 are intentional rules/AI changes: Stratagems add fields to the state, the AI spends CP, and
// Intercessors and Boyz gained EXPLOSIVES.
// Re-recorded 2026-12-24: between equal models the defender removes one whose loss keeps the unit together (attack.ts,
// pickModelForDamage), so models stand elsewhere and later rolls differ.
const GOLDEN: Record<string, Golden> = {
  'training-outpost|beginner|1': {winner:'marines',round:5,marinesVp:20,orksVp:0,actions:44,stateHash:'55a70761',diceHash:'ba4fe03b'},
  'training-outpost|beginner|2': {winner:'marines',round:5,marinesVp:20,orksVp:0,actions:54,stateHash:'adf23493',diceHash:'d4a899e9'},
  'training-outpost|beginner|5': {winner:'marines',round:5,marinesVp:35,orksVp:0,actions:59,stateHash:'c3e20357',diceHash:'c3100920'},
  'training-outpost|standard|1': {winner:'marines',round:5,marinesVp:50,orksVp:0,actions:36,stateHash:'39357722',diceHash:'a834428e'},
  'training-outpost|standard|2': {winner:'marines',round:5,marinesVp:45,orksVp:0,actions:40,stateHash:'15226b23',diceHash:'d9b5e7b5'},
  'training-outpost|standard|5': {winner:'marines',round:5,marinesVp:35,orksVp:0,actions:45,stateHash:'618db1ed',diceHash:'f28bfcfa'},
  'ruined-alley|beginner|1': {winner:'marines',round:5,marinesVp:60,orksVp:0,actions:50,stateHash:'e85228c8',diceHash:'7198e55e'},
  'ruined-alley|beginner|2': {winner:'marines',round:5,marinesVp:40,orksVp:0,actions:49,stateHash:'ad98a6b0',diceHash:'2c1c4d8d'},
  'ruined-alley|beginner|5': {winner:'marines',round:5,marinesVp:40,orksVp:0,actions:44,stateHash:'adbd8687',diceHash:'d5822297'},
  'ruined-alley|standard|1': {winner:'marines',round:5,marinesVp:40,orksVp:0,actions:51,stateHash:'77011f30',diceHash:'f9941742'},
  'ruined-alley|standard|2': {winner:'marines',round:5,marinesVp:40,orksVp:0,actions:55,stateHash:'fcf256d5',diceHash:'61a7aec0'},
  'ruined-alley|standard|5': {winner:'marines',round:5,marinesVp:40,orksVp:10,actions:63,stateHash:'5b0f0c1e',diceHash:'a3cb91eb'},
  'combat-patrol|beginner|1': {winner:'marines',round:5,marinesVp:25,orksVp:5,actions:123,stateHash:'27359aa2',diceHash:'061bb763'},
  'combat-patrol|beginner|2': {winner:'marines',round:5,marinesVp:30,orksVp:5,actions:97,stateHash:'024f6dcb',diceHash:'f1aa8db5'},
  'combat-patrol|beginner|5': {winner:'marines',round:5,marinesVp:30,orksVp:10,actions:123,stateHash:'6d438150',diceHash:'dfb161d9'},
  'combat-patrol|standard|1': {winner:'marines',round:5,marinesVp:25,orksVp:5,actions:120,stateHash:'78d299a9',diceHash:'07ff944e'},
  'combat-patrol|standard|2': {winner:'marines',round:5,marinesVp:45,orksVp:5,actions:102,stateHash:'9bbee957',diceHash:'5c9b9a6f'},
  'combat-patrol|standard|5': {winner:'marines',round:5,marinesVp:25,orksVp:10,actions:126,stateHash:'4334a55b',diceHash:'fab704b4'},
}

describe('golden master: engine + AI', () => {
  it('matches recorded AI-vs-AI games', { timeout: 300_000 }, () => {
    const actual: Record<string, Golden> = {}
    SCENARIOS.forEach((sc, i) => {
      // the 44″×60″ board picks a random map when none is given, and its 1000-point battles are long: it has its own
      // tests (strikeForce.test.ts) instead of golden games
      if (sc.id === 'strike-force') return
      for (const level of LEVELS) for (const seed of SEEDS) actual[key(sc.id, level, seed)] = play(i, level, seed)
    })

    const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env
    if (env?.UPDATE_GOLDEN === '1') {
      const lines = Object.entries(actual).map(([k, g]) => `  '${k}': ${JSON.stringify(g).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'")},`)
      console.log(`UPDATE_GOLDEN: paste over GOLDEN:\nconst GOLDEN: Record<string, Golden> = {\n${lines.join('\n')}\n}`)
    }
    expect(actual).toEqual(GOLDEN)
  })
})
