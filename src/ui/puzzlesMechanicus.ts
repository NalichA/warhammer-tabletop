import { expectedGroupDamage } from '../game/ai/ai'
import type { ArmyList } from '../game/army/armyList'
import { shootPlan } from '../game/engine'
import { alive, fmt } from '../game/gameState'
import { rect } from '../game/geometry/geometry'
import { movePreview, type MovePreview } from '../game/movePreview'
import { disembark, embark } from '../game/rules/transports'
import { adviceLine, shotAdvice } from '../game/shotAdvice'
import type { GameState, Phase, UnitState, Vec } from '../game/types'
import { tr } from '../i18n/index'
import { block, byId, position, put, type Puzzle } from './puzzleKit'

// Situations of the Adeptus Mechanicus against the Space Marines. Each one is a slip that came up again and again in the
// analysed battles: a unit that ends its move where only part of it can fire, light rifles into armour, infantry set
// down in the open next to its transport, and Overwatch with guns that need a 6. The answers are counted by the
// game's own advisors, so they follow the rules and the datasheets when those change.

const MECHANICUS: ArmyList = { limit: 1000, units: [
  // ten galvanic rifles, no special weapons: the numbers are those of the rifle
  { datasheetId: 'rangers', size: 10, loadout: { leader: 'rangerAlpha', counts: {} } },
  { datasheetId: 'destroyers', size: 3 },
] }
/** For the landing: the Vanguard start the battle inside their Dunerider. */
const RIDERS: ArmyList = { limit: 1000, units: [
  { datasheetId: 'vanguard', size: 10 },
  { datasheetId: 'dunerider', size: 1 },
] }

const MARINES: ArmyList = { limit: 1000, units: [
  { datasheetId: 'intercessors', size: 5 },
  { datasheetId: 'hellblasters', size: 5 },
  { datasheetId: 'assaultIntercessors', size: 10 },
  { datasheetId: 'redemptor', size: 1 },
] }

const SIDES = { human: 'adeptus_mechanicus', opponent: 'marines' } as const
const base = (phase: Phase, place: (s: GameState) => void, army = MECHANICUS, before?: (s: GameState) => void) => {
  const s = position(SIDES, { adeptus_mechanicus: army, marines: MARINES }, phase, place, before)
  s.players.adeptus_mechanicus.imperative = 'protector'
  return s
}
const own = (s: GameState, id: string) => byId(s, SIDES.human, id)
const foe = (s: GameState, id: string) => byId(s, SIDES.opponent, id)

const total = (rows: { dmg: number }[]) => rows.reduce((a, r) => a + r.dmg, 0)
/** What a spot is worth: the best volley from it minus everything that can shoot back. */
const worth = (p: MovePreview) => (p.canShoot[0]?.dmg ?? 0) - total(p.shotBy)
const bestOf = (xs: number[]) => xs.indexOf(Math.max(...xs))

/** One line about a spot: how many models fire at the best target, and what comes back. */
const spotLine = (label: string, p: MovePreview) => {
  const best = p.canShoot[0]
  return best
    ? tr('{label}: {firing} of {models} models can shoot {name}, ≈ {dmg} wounds; ≈ {back} can come back.', { label, firing: best.firing!, models: best.models!, name: best.name, dmg: fmt(best.dmg), back: fmt(total(p.shotBy)) })
    : tr('{label}: nobody to shoot from here; ≈ {back} wounds can come back.', { label, back: fmt(total(p.shotBy)) })
}

/** The unit's block moved so that its first model stands at `at`. */
const at = (u: UnitState, to: Vec): Record<string, Vec> => {
  const o = u.models[0].pos
  return Object.fromEntries(alive(u).map((m) => [m.id, { x: m.pos.x - o.x + to.x, y: m.pos.y - o.y + to.y }]))
}

// The card with the question covers the top third of the board, so everything stands below it.
const FIRING: Vec[] = [{ x: 14, y: 27 }, { x: 14, y: 25.5 }, { x: 16, y: 22.5 }]
const LANDING = { hull: { x: 26, y: 31 }, open: { x: 26, y: 25.6 }, covered: { x: 26, y: 36.4 } }
/** The Vanguard set up beside their Dunerider: two rows along the side they get out on. */
export const landed = (side: 'open' | 'covered'): Vec[] => {
  const { hull } = LANDING
  const out = side === 'open' ? -1 : 1
  return Array.from({ length: 10 }, (_, i) => ({ x: hull.x - 2.3 + (i % 5) * 1.15, y: hull.y + out * (2.7 + Math.floor(i / 5) * 1.15) }))
}

export const MECHANICUS_PUZZLES: Puzzle[] = [
  {
    id: 'firingLine',
    title: tr('Rangers behind a ruin: where do they stop?'),
    setup: tr('Your Movement phase. The Rangers stand behind a ruin, ten Assault Intercessors are on the other side. Rifles: 30″, two shots each.'),
    sides: SIDES,
    // beside the unit's first model, so that the letters of two close places do not cover each other
    spots: FIRING.map((p, i) => ({ label: 'ABC'[i], at: { x: p.x - 1.3, y: p.y } })),
    build: () => base('movement', (s) => {
      put(own(s, 'rangers'), block(FIRING[0].x, FIRING[0].y, 10))
      put(foe(s, 'assaultIntercessors'), block(44, 28.5, 10, 2))
      s.terrain = [{ id: 'p1', name: tr('Ruins'), kind: 'ruin', poly: rect(24, 27, 4, 10), obscuring: true }]
    }),
    question: (s) => {
      const u = own(s, 'rangers')
      const seen = FIRING.map((p) => movePreview(s, u.id, at(u, p), 'normal')!)
      return {
        ask: tr('Where do the Rangers end their move?'),
        options: [
          { value: 0, label: tr('A: stay where they are') },
          { value: 1, label: tr('B: a short step, so that the first of them see past the corner') },
          { value: 2, label: tr('C: further out to the side, the whole unit past the corner') },
        ],
        answer: bestOf(seen.map((p) => p.canShoot[0]?.dmg ?? 0)),
        why: [
          ...seen.map((p, i) => spotLine('ABC'[i], p)),
          tr('Each model shoots for itself: it needs its own line of sight and range. Check the back row too before you end the move: the panel shows how many models can fire.'),
        ],
      }
    },
  },
  {
    id: 'galvanic',
    title: tr('Galvanic rifles: whom to shoot?'),
    setup: tr('Your Rangers have three targets in range: the Redemptor, the Assault Intercessors and the Hellblasters. Rifles: S4, AP 0, D1.'),
    sides: SIDES,
    build: () => base('shooting', (s) => {
      put(own(s, 'rangers'), block(16, 28, 10))
      put(foe(s, 'redemptor'), [{ x: 36, y: 20 }])
      put(foe(s, 'assaultIntercessors'), block(34, 27, 10))
      put(foe(s, 'hellblasters'), block(36, 37, 5))
      s.terrain = [{ id: 'p1', name: tr('Ruins'), kind: 'ruin', poly: rect(34.5, 35.5, 10, 3.5), obscuring: false }]
    }),
    question: (s) => {
      const rows = shotAdvice(s, own(s, 'rangers')).filter((r) => !r.problem)
      return {
        ask: tr('Which target do the Rangers shoot?'),
        options: rows.map((r, i) => ({ value: i, label: r.name })),
        answer: Math.max(0, rows.findIndex((r) => r.best)),
        why: [
          ...rows.map((r) => `${r.name}: ${adviceLine(r)}`),
          tr('S4 against T10 wounds only on a 6, and AP 0 leaves the whole save: leave the Redemptor to the grav-cannons and lascannons. Light rifles are for infantry in the open.'),
        ],
      }
    },
  },
  {
    id: 'landing',
    title: tr('The Vanguard in a Dunerider: where to get out?'),
    setup: tr('The Dunerider has already moved, so the Vanguard stay this turn where they get out. Ahead are the Hellblasters and the Redemptor, to the other side the last two Intercessors of their squad.'),
    sides: SIDES,
    spots: [{ label: 'A', at: LANDING.open }, { label: 'B', at: LANDING.covered }],
    build: () => base('movement', (s) => {
      const dunerider = own(s, 'dunerider')
      put(dunerider, [LANDING.hull])
      dunerider.move = 'normal'
      dunerider.movedDistance = 10
      put(foe(s, 'hellblasters'), block(42, 17, 5, 1))
      put(foe(s, 'redemptor'), [{ x: 46, y: 22 }])
      put(foe(s, 'intercessors'), block(15, 41, 2))
      s.terrain = [{ id: 'p1', name: tr('Ruins'), kind: 'ruin', poly: rect(29, 28.5, 4, 10.5), obscuring: true }]
    }, RIDERS, (s) => {
      const vanguard = own(s, 'vanguard')
      embark(s, vanguard.id, own(s, 'dunerider').id, true)
      delete vanguard.embarkedThisPhase
    }),
    question: (s) => {
      const v = (s.embarked ?? []).find((u) => u.datasheetId === 'vanguard')!
      const look = (side: 'open' | 'covered') => {
        const out = structuredClone(s)
        disembark(out, v.id, Object.fromEntries(v.models.map((m, i) => [m.id, landed(side)[i]])))
        return movePreview(out, v.id, {}, 'normal')!
      }
      const seen = [look('open'), look('covered')]
      return {
        ask: tr('Where do the Vanguard get out?'),
        options: [
          { value: 0, label: tr('A: on the open side, in sight of the whole enemy line') },
          { value: 1, label: tr('B: on the other side, with the ruin between them and the big guns') },
          { value: 2, label: tr('Nowhere: they stay inside this turn') },
        ],
        answer: bestOf([...seen.map(worth), 0]),
        why: [
          ...seen.map((p, i) => spotLine('AB'[i], p)),
          tr('The Vanguard have 1 wound each and a 4+ save: they do not live through the fire of several units. Get out where you have a target and as few enemies as possible see you.'),
          tr('Inside they are safe only while the Dunerider lives, and only two of them can shoot from its Firing Deck.'),
        ],
      }
    },
  },
  {
    id: 'overwatch',
    title: tr('Fire Overwatch: who shoots for 1 CP?'),
    setup: tr('The opponent’s Movement phase: ten Assault Intercessors end their move in front of your Rangers and your Destroyers. You have 3 CP.'),
    sides: SIDES,
    build: () => {
      const s = base('movement', (g) => {
        put(own(g, 'rangers'), block(16, 22, 10))
        put(own(g, 'destroyers'), block(18, 31, 3, 1, 2.6))
        put(foe(g, 'assaultIntercessors'), block(28, 27, 10, 2))
      })
      s.activePlayer = SIDES.opponent
      return s
    },
    question: (s) => {
      const t = foe(s, 'assaultIntercessors')
      const units = [own(s, 'rangers'), own(s, 'destroyers')]
      const dmg = units.map((u) => shootPlan(s, u, t, { snap: true }).groups.reduce((a, g) => a + expectedGroupDamage(g, t), 0))
      const best = bestOf(dmg)
      return {
        ask: tr('Who fires Overwatch at them?'),
        options: [...units.map((u, i) => ({ value: i, label: u.name })), { value: 2, label: tr('Nobody: keep the CP') }],
        // the same line the reaction window draws: less than one wound is a waste of the CP
        answer: dmg[best] >= 1 ? best : 2,
        why: [
          ...units.map((u, i) => tr('{name}: ≈ {dmg} wounds.', { name: u.name, dmg: fmt(dmg[i]) })),
          tr('In Overwatch a normal shot hits only on a 6, however good the shooter. Torrent weapons do not roll to hit at all, so flamers lose nothing.'),
          tr('Less than one wound expected: keep the CP for a better moment.'),
        ],
      }
    },
  },
]
