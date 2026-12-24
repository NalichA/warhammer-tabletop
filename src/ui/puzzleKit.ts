import type { ArmyList } from '../game/army/armyList'
import { seededRoller } from '../game/dice/dice'
import { startGame } from '../game/engine'
import { profileOf } from '../game/gameState'
import { scenarioById } from '../game/scenarios/scenarios'
import type { GameState, Phase, PlayerId, UnitState, Vec } from '../game/types'

// What every situation is made of: a match-up, a position on the 60×44 board and one question about it.

export interface PuzzleQuestion {
  ask: string
  options: { value: number; label: string }[]
  answer: number
  /** why, one line per option or reason */
  why: string[]
}

export interface Puzzle {
  id: string
  title: string
  /** what is going on, for the player */
  setup: string
  /** the player's army and the opponent's */
  sides: { human: PlayerId; opponent: PlayerId }
  build: () => GameState
  question: (s: GameState) => PuzzleQuestion
  /** places the answers talk about, marked on the board while the question is open */
  spots?: { label: string; at: Vec }[]
}

/** A block of `n` positions, `cols` per row, 1.8″ apart: a unit standing in formation from (x, y). */
export const block = (x: number, y: number, n: number, cols = 5, gap = 1.8): Vec[] => Array.from({ length: n }, (_, i) => ({ x: x + (i % cols) * gap, y: y + Math.floor(i / cols) * gap }))

export const byId = (s: GameState, owner: string, datasheetId: string, nth = 0) => s.units.filter((u) => u.owner === owner && u.datasheetId === datasheetId)[nth]

/** The match-up on the 60×44 board, started, with every unit off the table until the situation places it.
 * `before` runs before the start: a Dedicated Transport without passengers does not survive it. */
export function position(sides: Puzzle['sides'], armies: Partial<Record<PlayerId, ArmyList>>, phase: Phase, place: (s: GameState) => void, before?: (s: GameState) => void): GameState {
  const { human, opponent } = sides
  const built = scenarioById('strike-force').build([human, opponent], armies, undefined,
    { mapId: 'hammerAnvil', layoutId: 'A', primary: 'training', secondaries: 'none' })
  before?.(built)
  const s = startGame(built, seededRoller(1))
  s.terrain = []
  for (const u of s.units) for (const m of u.models) m.destroyed = true
  place(s)
  s.round = 2
  s.firstPlayer = human
  s.activePlayer = human
  s.phase = phase
  s.players[human].cp = 3
  s.players[opponent].cp = 3
  s.log = []
  s.diceLog = []
  return s
}

/** Put a unit's models back on the table at these spots. */
export function put(u: UnitState | undefined, spots: Vec[]) {
  if (!u) return
  u.models.forEach((m, i) => {
    if (!spots[i]) return
    m.pos = spots[i]
    m.destroyed = false
    m.wounds = profileOf(m).w
  })
}
