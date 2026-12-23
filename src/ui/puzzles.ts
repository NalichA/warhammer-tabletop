import type { ArmyList } from '../game/army/armyList'
import { chargeForecast, forecastLine } from '../game/chargeAdvice'
import { seededRoller } from '../game/dice/dice'
import { startGame } from '../game/engine'
import { alive, profileOf } from '../game/gameState'
import { rect } from '../game/geometry/geometry'
import { saveTarget } from '../game/combat/attack'
import { scenarioById } from '../game/scenarios/scenarios'
import { adviceLine, shotAdvice } from '../game/shotAdvice'
import type { GameState, Phase, UnitState, Vec } from '../game/types'
import { tr } from '../i18n/index'

// Situations against the Necrons: a position from the player's own match-up (their Custodes list against a 1200-point
// Necron list) and one decision. The answer comes from the same advisors the game uses (shot advice, the charge
// forecast, the save rules), so it agrees with the dice; after answering the position can be played on.

/** The player's roster: Shield-Captain with the paragon blade leading Custodian Guard, Custodian Guard, Venatari with
 * verutum lances, a Contemptor-Achillus. */
export const MY_CUSTODES: ArmyList = { limit: 1500, units: [
  { datasheetId: 'shieldCaptain', size: 1, loadout: { leader: 'shieldCaptainBlade', counts: {} }, attachTo: 1 },
  { datasheetId: 'custodianGuard', size: 3 },
  { datasheetId: 'custodianGuard', size: 3 },
  { datasheetId: 'venatari', size: 3, loadout: { counts: { venatariLance: 3 } } },
  { datasheetId: 'contemptorAchillus', size: 1 },
] }

/** A 1205-point Necron list of the units the game has. */
export const NECRONS_1200: ArmyList = { limit: 1500, units: [
  { datasheetId: 'overlord', size: 1, attachTo: 2 },
  { datasheetId: 'royalWarden', size: 1, attachTo: 3 },
  { datasheetId: 'necronWarriors', size: 20 },
  { datasheetId: 'immortals', size: 10 },
  { datasheetId: 'lychguard', size: 10 },
  { datasheetId: 'immortals', size: 5 },
  { datasheetId: 'canoptekWraiths', size: 3 },
  { datasheetId: 'skorpekhDestroyers', size: 6 },
  { datasheetId: 'scarabSwarms', size: 3 },
  { datasheetId: 'doomsdayArk', size: 1 },
] }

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
  build: () => GameState
  question: (s: GameState) => PuzzleQuestion
}

/** A block of `n` positions, `cols` per row, 1.8″ apart: a unit standing in formation from (x, y). */
const block = (x: number, y: number, n: number, cols = 5, gap = 1.8): Vec[] => Array.from({ length: n }, (_, i) => ({ x: x + (i % cols) * gap, y: y + Math.floor(i / cols) * gap }))

const byId = (s: GameState, owner: string, datasheetId: string, nth = 0) => s.units.filter((u) => u.owner === owner && u.datasheetId === datasheetId)[nth]

/** The match-up on the 60×44 board, started, with every unit off the table until the puzzle places it. */
function base(phase: Phase, place: (s: GameState) => void): GameState {
  const built = scenarioById('strike-force').build(['adeptus_custodes', 'necrons'], { adeptus_custodes: MY_CUSTODES, necrons: NECRONS_1200 }, undefined,
    { mapId: 'hammerAnvil', layoutId: 'A', primary: 'training', secondaries: 'none' })
  const s = startGame(built, seededRoller(1))
  s.terrain = []
  for (const u of s.units) for (const m of u.models) m.destroyed = true
  place(s)
  s.round = 2
  s.firstPlayer = 'adeptus_custodes'
  s.activePlayer = 'adeptus_custodes'
  s.phase = phase
  s.players.adeptus_custodes.cp = 3
  s.players.necrons.cp = 3
  s.log = []
  s.diceLog = []
  return s
}

/** Put a unit's models back on the table at these spots. */
function put(u: UnitState | undefined, spots: Vec[]) {
  if (!u) return
  u.models.forEach((m, i) => {
    if (!spots[i]) return
    m.pos = spots[i]
    m.destroyed = false
    m.wounds = profileOf(m).w
  })
}

export const PUZZLES: Puzzle[] = [
  {
    id: 'lances',
    title: tr('Verutum lances: whom to shoot?'),
    setup: tr('Your Venatari have landed. In range: the Necron Warriors, the Immortals and the Doomsday Ark. Three shots of S10 AP−2 D3.'),
    build: () => base('shooting', (s) => {
      put(byId(s, 'adeptus_custodes', 'venatari'), block(20, 20, 3, 3))
      put(byId(s, 'necrons', 'necronWarriors'), block(31, 10, 20))
      put(byId(s, 'necrons', 'immortals', 1), block(31, 24, 5))
      put(byId(s, 'necrons', 'doomsdayArk'), [{ x: 35, y: 34 }])
    }),
    question: (s) => {
      const ven = byId(s, 'adeptus_custodes', 'venatari')
      const rows = shotAdvice(s, ven).filter((r) => !r.problem)
      return {
        ask: tr('Which target do the Venatari shoot?'),
        options: rows.map((r, i) => ({ value: i, label: r.name })),
        answer: Math.max(0, rows.findIndex((r) => r.best)),
        why: [
          ...rows.map((r) => `${r.name}: ${adviceLine(r)}`),
          tr('D3 is wasted on 1-wound models: one lance kills one Warrior or Immortal, whatever it rolls. Against the Ark every point of damage counts, and the Ark is the gun that hurts you most.'),
        ],
      }
    },
  },
  {
    id: 'charge',
    title: tr('Custodian Guard with the Captain: whom to charge?'),
    setup: tr('Your Custodian Guard with the Shield-Captain stand between the Overlord’s Warriors and the Lychguard. Both are within reach of a charge.'),
    build: () => base('charge', (s) => {
      const guard = byId(s, 'adeptus_custodes', 'custodianGuard')
      put(guard, [{ x: 22, y: 20 }, { x: 22, y: 21.8 }, { x: 22, y: 23.6 }, { x: 20.4, y: 21.8 }])
      put(byId(s, 'necrons', 'necronWarriors'), [{ x: 30.5, y: 13 }, ...block(30.5, 14.8, 20).slice(0, 20)])
      put(byId(s, 'necrons', 'lychguard'), block(29, 26, 10))
    }),
    question: (s) => {
      const guard = byId(s, 'adeptus_custodes', 'custodianGuard')
      const f = chargeForecast(s, guard)
      const score = (x: (typeof f)[number]) => x.p * (x.dealt - x.taken)
      const best = f.reduce((a, b) => (score(b) > score(a) ? b : a), f[0])
      return {
        ask: tr('Which unit do you charge?'),
        options: f.map((x, i) => ({ value: i, label: x.name })),
        answer: Math.max(0, f.indexOf(best)),
        why: [
          ...f.map((x) => `${x.name}: ${forecastLine(x)}`),
          tr('Weigh it as: the chance to get there × (what you deal − what comes back). Every extra inch cuts the chance of the charge, and a unit that charges strikes first: what it kills never hits back.'),
        ],
      }
    },
  },
  {
    id: 'auramite',
    title: tr('In Auramite Clad: is it worth 1 CP?'),
    setup: tr('The Immortals shoot your Custodian Guard: gauss blasters, AP−1. You have 3 CP.'),
    build: () => base('shooting', (s) => {
      put(byId(s, 'adeptus_custodes', 'custodianGuard', 1), block(20, 20, 3, 3))
      put(byId(s, 'necrons', 'immortals', 1), block(34, 18, 5))
      s.activePlayer = 'necrons'
    }),
    question: (s) => {
      const guard = byId(s, 'adeptus_custodes', 'custodianGuard', 1)
      const m = alive(guard)[0]
      const now = saveTarget(m, -1).need
      const clad = saveTarget(m, 0).need
      const lych = saveTarget(m, -3).need
      const lychClad = saveTarget(m, -2).need
      return {
        ask: tr('Spend 1 CP on In Auramite Clad against these Immortals?'),
        options: [{ value: 1, label: tr('Yes') }, { value: 0, label: tr('No, keep the CP') }],
        answer: clad < now ? 1 : 0,
        why: [
          tr('Against AP−1 you save on {now}; with the AP made 1 worse — on {clad}. A failed save comes half as often: {fail} → {fail2}.', { now: `${now}+`, clad: `${clad}+`, fail: `${now - 1}/6`, fail2: `${clad - 1}/6` }),
          tr('Against the Lychguard (AP−3) it would not help: the armour gets to {a}+, no better than your 4++ ({b}+ either way).', { a: lychClad, b: Math.min(lych, lychClad) }),
        ],
      }
    },
  },
  {
    id: 'deepstrike',
    title: tr('Deep Strike: where do the Venatari land?'),
    setup: tr('Your Venatari arrive from reserve at the end of your Movement phase. The Doomsday Ark stands behind its Warriors.'),
    build: () => base('movement', (s) => {
      put(byId(s, 'necrons', 'doomsdayArk'), [{ x: 40, y: 22 }])
      put(byId(s, 'necrons', 'necronWarriors'), block(32, 16, 20))
      // the Venatari wait in reserve, so the position can be played: they arrive at the end of this phase
      const ven = byId(s, 'adeptus_custodes', 'venatari')
      put(ven, block(0, 0, 3))
      s.units = s.units.filter((u) => u !== ven)
      s.reserves = [...(s.reserves ?? []), ven]
      s.terrain = [{ id: 'p1', name: tr('Ruins'), kind: 'ruin', poly: rect(44, 30, 5, 4), obscuring: true }]
    }),
    question: () => ({
      ask: tr('Where do you set them up?'),
      options: [
        { value: 0, label: tr('On the flank, 10″ from the Ark, out of the Warriors’ sight') },
        { value: 1, label: tr('Right in front of the Warriors, 6″ away, to shoot first') },
        { value: 2, label: tr('Back in your deployment zone, to be safe') },
      ],
      answer: 0,
      why: [
        tr('Deep Strike: more than 8″ from every enemy unit — 6″ is not allowed at all.'),
        tr('On the flank the lances (18″) reach the Ark at once, and the 20 Warriors have to turn around to answer.'),
        tr('Landing at home wastes the turn: the point of Deep Strike is to strike where the enemy is weak.'),
      ],
    }),
  },
]

export const puzzleById = (id: string) => PUZZLES.find((p) => p.id === id)
