// Balance simulation (NOT part of `npm test`): AI-vs-AI battles for every pairing of the six armies, both
// seatings, several seeds, the tactical ('standard') AI. Prints a markdown report to the console.
//   BALANCE_SIM=1 npx vitest run src/game/__tests__/balance.test.ts --disableConsoleIntercept
// BALANCE_FACTION=adeptus_mechanicus limits it to the pairings of that army; BALANCE_SEEDS=1,2 picks the seeds.
// BALANCE_POINTS=1000 plays the presets of that limit on both sides (points-matched) instead of the Combat Patrol rosters
// (lists over 1000 points play on the 44″×60″ board). BALANCE_SHARD=2/4 plays every 4th pairing starting with the 2nd,
// so several processes can share the work; BALANCE_JSON=path also writes the raw results there.
// The army table has "Ranged models that fired": over the army's own Shooting phases, the share of its models with a
// ranged weapon (pistols aside) that fired. BALANCE_H2H compares two sets of AI weights directly (see below).
// Results are summarised in docs/armies.md; re-run after any rules, datasheet or AI change.

import { writeFileSync } from 'node:fs'
import { describe, it } from 'vitest'
import { presetList, type ArmyList, type PointsLimit } from '../army/armyList'
import { AI_STYLE, AI_WEIGHTS, decide } from '../ai/ai'
import { seededRoller } from '../dice/dice'
import { apply, shootPlan, startGame } from '../engine'
import { alive, isEngaged, weaponsOf } from '../gameState'
import { FACTION_NAME } from '../data/datasheets'
import { aiEmbark } from '../rules/transports'
import { scenarioById } from '../scenarios/scenarios'
import { FACTIONS, type GameState, type ModelState, type PlayerId } from '../types'

const SEEDS = (process.env.BALANCE_SEEDS ?? '1,2,3,4').split(',').map(Number)
const POINTS = process.env.BALANCE_POINTS ? (Number(process.env.BALANCE_POINTS) as PointsLimit) : null
const SHARD = (process.env.BALANCE_SHARD ?? '1/1').split('/').map(Number)
// experiments: BALANCE_WEIGHTS='{"tau_empire":{"objective":1.4}}' and BALANCE_STYLE='{"tau_empire":{"retreats":false}}' override
// the AI of this run only
for (const [f, w] of Object.entries(JSON.parse(process.env.BALANCE_WEIGHTS ?? '{}'))) Object.assign(AI_WEIGHTS[f as PlayerId], w)
for (const [f, w] of Object.entries(JSON.parse(process.env.BALANCE_STYLE ?? '{}'))) Object.assign(AI_STYLE[f as PlayerId], w)
// head to head: BALANCE_H2H='{"nextShot":0}' plays every battle twice, each side in turn playing with these AI weights
// (the "old" AI) against the current ones, and counts the wins of the current AI
const H2H: Record<string, number> | null = process.env.BALANCE_H2H ? JSON.parse(process.env.BALANCE_H2H) : null
// trying an army list: BALANCE_PRESET='{"aeldari":[["farseer",1],["firePrism",1]]}' replaces the preset of that army (with BALANCE_POINTS)
const PRESET: Record<string, [string, number][]> = JSON.parse(process.env.BALANCE_PRESET ?? '{}')
const listOf = (f: PlayerId, limit: PointsLimit): ArmyList =>
  PRESET[f] ? { limit, units: PRESET[f].map(([datasheetId, size]) => ({ datasheetId, size })) } : presetList(f, limit)

interface Result {
  winner: PlayerId | 'draw'; round: number; vp: Record<string, number>; first: PlayerId; lost: Record<string, number>; actions: number
  /** wounds taken by each side (damage dealt by the other) and wounds it started with */
  taken: Record<string, number>; wounds: Record<string, number>
  /** units alive at the end / at the start */
  alive: Record<string, number>; units: Record<string, number>
  /** counts of faction-ability events during the battle (command types, dice-log titles, log lines) */
  uses: Record<string, number>
  /** over the army's own Shooting phases: ranged models that fired / ranged models it had on the battlefield (units in
   * engagement range are not counted). The human equivalent is "N of M models shoot". */
  fired: Record<string, number>; ranged: Record<string, number>
  /** head to head: the side that played with the old AI weights */
  old?: PlayerId
}

/** Models of the unit that carry a ranged weapon other than a pistol. */
const isRanged = (m: ModelState) => weaponsOf(m).some((w) => w.profiles[0].range !== 'melee' && !w.profiles[0].keywords.closeQuarters)
const rangedModels = (u: GameState['units'][number]) => alive(u).filter(isRanged).length

const woundsOf = (s: GameState, f: PlayerId) => s.units.filter((u) => u.owner === f).reduce((n, u) => n + u.models.filter((m) => !m.destroyed).reduce((a, m) => a + m.wounds, 0), 0)
const aliveUnits = (s: GameState, f: PlayerId) => s.units.filter((u) => u.owner === f && u.models.some((m) => !m.destroyed)).length
const ABILITY_EVENTS: [string, (t: string) => boolean][] = [
  ['Repulsor Grid', (t) => t.startsWith('Отталкивающая решётка')],
  ['Data-spike', (t) => t.startsWith('Шип данных')],
  ['Voices in the Code', (t) => t.startsWith('Голоса в коде')],
  ['Reanimation', (t) => t.startsWith('Реанимация')],
  ['Self-destruction', (t) => t.startsWith('Самоуничтожение')],
]

function lostModels(s: GameState, f: PlayerId, start: number) {
  return start - s.units.filter((u) => u.owner === f).reduce((n, u) => n + u.models.filter((m) => !m.destroyed).length, 0)
}

function battle(west: PlayerId, east: PlayerId, seed: number, old?: PlayerId): Result {
  if (!old || !H2H) return play(west, east, seed)
  const keep = { ...AI_WEIGHTS[old] }
  Object.assign(AI_WEIGHTS[old], H2H)
  try { return { ...play(west, east, seed), old } } finally { AI_WEIGHTS[old] = keep }
}

function play(west: PlayerId, east: PlayerId, seed: number): Result {
  const armies = POINTS ? { [west]: listOf(west, POINTS), [east]: listOf(east, POINTS) } : {}
  const board = POINTS && POINTS > 1000
    ? scenarioById('strike-force').build([west, east], armies, undefined, { mapId: 'hammerAnvil', layoutId: 'A' })
    : scenarioById('combat-patrol').build([west, east], armies)
  // as in a game against the AI: each side fills its Dedicated Transports (an empty one is removed before the battle)
  aiEmbark(board, west)
  aiEmbark(board, east)
  let s = startGame(board, seededRoller(seed))
  const first = s.firstPlayer
  const start = (f: PlayerId) => s.units.filter((u) => u.owner === f).reduce((n, u) => n + u.models.length, 0)
  const [sw, se] = [start(west), start(east)]
  const w0 = { [west]: woundsOf(s, west), [east]: woundsOf(s, east) }
  const u0 = { [west]: aliveUnits(s, west), [east]: aliveUnits(s, east) }
  const uses: Record<string, number> = {}
  const fired = { [west]: 0, [east]: 0 }, ranged = { [west]: 0, [east]: 0 }
  const shooters = new Set<string>()
  const bump = (k: string) => (uses[k] = (uses[k] ?? 0) + 1)
  let n = 0
  let seenDice = s.diceLog.at(-1)?.id ?? 0
  let seenLog = s.log.at(-1)?.id ?? 0
  while (!s.winner) {
    const d = decide(s, 'standard')!
    if (d.cmd.type === 'imperative') bump(`Imperative: ${d.cmd.imperative}`)
    if (d.cmd.type === 'divineWork') bump('Defend the Divine Work')
    if (d.cmd.type === 'callShadow') bump('Shadow in the Warp')
    if (d.cmd.type === 'callWaaagh') bump('Waaagh!')
    if (d.cmd.type === 'guide') bump('Guide')
    if (d.cmd.type === 'shoot') {
      const { unitId, targetId, ...opts } = d.cmd
      const u = s.units.find((x) => x.id === unitId)!
      // split fire: a unit can shoot in several volleys, and each model counts once a phase
      for (const m of shootPlan(s, u, s.units.find((x) => x.id === targetId)!, opts).firingModels) if (isRanged(m)) shooters.add(m.id)
    }
    if (d.cmd.type === 'endPhase' && s.phase === 'shooting') {
      for (const u of s.units) if (u.owner === s.activePlayer && (u.shot || !isEngaged(s, u))) ranged[u.owner] += rangedModels(u)
      fired[s.activePlayer] += shooters.size
      shooters.clear()
    }
    s = apply(s, d.cmd, seededRoller(s.rng))
    for (const e of s.diceLog.filter((x) => x.id > seenDice)) {
      for (const [k, f] of ABILITY_EVENTS) if (f(e.title)) bump(k)
      if (e.steps.some((st) => st.label === 'Feel No Pain')) bump('Feel No Pain')
    }
    for (const l of s.log.filter((x) => x.id > seenLog)) if (l.text.includes('Objective Scouted')) bump('Objective Scouted')
    seenDice = s.diceLog.at(-1)?.id ?? seenDice
    seenLog = s.log.at(-1)?.id ?? seenLog
    if (++n > 6000) throw new Error('action cap')
  }
  return {
    winner: s.winner, round: s.round, vp: { [west]: s.players[west].vp, [east]: s.players[east].vp }, first,
    lost: { [west]: lostModels(s, west, sw), [east]: lostModels(s, east, se) }, actions: n,
    taken: { [west]: w0[west] - woundsOf(s, west), [east]: w0[east] - woundsOf(s, east) }, wounds: w0,
    alive: { [west]: aliveUnits(s, west), [east]: aliveUnits(s, east) }, units: u0, uses, fired, ranged,
  }
}

describe.skipIf(!process.env.BALANCE_SIM)('balance simulation', () => {
  it('prints the matrix', () => {
    const rows: string[] = []
    const total: Record<string, { w: number; g: number }> = Object.fromEntries(FACTIONS.map((f) => [f, { w: 0, g: 0 }]))
    let firstWins = 0, games = 0, westWins = 0
    const only = process.env.BALANCE_FACTION
    const raw: { a: PlayerId; b: PlayerId; res: Result[] }[] = []
    const errors: string[] = []
    let pairNo = 0
    const detail: Record<string, { games: number; dealt: number; taken: number; alive: number; units: number; vp: number; fired: number; ranged: number; uses: Record<string, number> }> = {}
    for (let i = 0; i < FACTIONS.length; i++)
      for (let j = i + 1; j < FACTIONS.length; j++) {
        const a = FACTIONS[i], b = FACTIONS[j]
        if (only && !only.split(',').includes(a) && !only.split(',').includes(b)) continue
        if (pairNo++ % SHARD[1] !== SHARD[0] - 1) continue
        const res: Result[] = []
        for (const seed of SEEDS) {
          for (const [w, e] of [[a, b], [b, a]] as [PlayerId, PlayerId][]) {
            // an illegal AI command is a bug to report, not a reason to lose the other battles of this run
            for (const old of H2H ? [w, e] : [undefined]) try { res.push(battle(w, e, seed, old)) } catch (err) { errors.push(`${w} (west) vs ${e}, seed ${seed}: ${(err as Error).message}`) }
          }
        }
        raw.push({ a, b, res })
        const wa = res.filter((r) => r.winner === a).length, wb = res.filter((r) => r.winner === b).length
        const avg = (f: (r: Result) => number) => (res.reduce((x, r) => x + f(r), 0) / res.length).toFixed(1)
        rows.push(`| ${FACTION_NAME[a]} vs ${FACTION_NAME[b]} | ${wa} : ${wb} : ${res.length - wa - wb} | ${avg((r) => r.round)} | ${avg((r) => r.vp[a])} : ${avg((r) => r.vp[b])} | ${avg((r) => r.lost[a])} / ${avg((r) => r.lost[b])} |`)
        for (const f of [a, b]) {
          const d = (detail[f] ??= { games: 0, dealt: 0, taken: 0, alive: 0, units: 0, vp: 0, fired: 0, ranged: 0, uses: {} })
          const foe = f === a ? b : a
          for (const r of res) {
            d.games++; d.dealt += r.taken[foe]; d.taken += r.taken[f]; d.alive += r.alive[f]; d.units += r.units[f]; d.vp += r.vp[f]; d.fired += r.fired[f]; d.ranged += r.ranged[f]
            for (const [k, v] of Object.entries(r.uses)) d.uses[`${f}:${k}`] = (d.uses[`${f}:${k}`] ?? 0) + v
          }
        }
        total[a].w += wa; total[a].g += res.length
        total[b].w += wb; total[b].g += res.length
        for (const r of res) { games++; if (r.winner === r.first) firstWins++ }
        westWins += res.filter((r, k) => r.winner === (k % 2 === 0 ? a : b)).length
      }
    console.log(['', '| Pairing | Wins (A : B : draws) | Avg end round | Avg VP (A : B) | Avg models lost (A / B) |', '|---|---|---|---|---|', ...rows].join('\n'))
    console.log(['', '| Army | Wins | Games | Win rate |', '|---|---|---|---|', ...FACTIONS.filter((f) => total[f].g).map((f) => `| ${FACTION_NAME[f]} | ${total[f].w} | ${total[f].g} | ${Math.round((100 * total[f].w) / total[f].g)}% |`)].join('\n'))
    console.log(['', '| Army | Games | Wounds dealt / battle | Wounds taken / battle | Damage ratio | Units alive at end | Avg VP (≈ objective turns × 5) | Ranged models that fired |', '|---|---|---|---|---|---|---|---|',
      ...Object.entries(detail).map(([f, d]) => `| ${FACTION_NAME[f as PlayerId]} | ${d.games} | ${(d.dealt / d.games).toFixed(1)} | ${(d.taken / d.games).toFixed(1)} | ${(d.dealt / Math.max(1, d.taken)).toFixed(2)} | ${(d.alive / d.games).toFixed(1)} / ${(d.units / d.games).toFixed(1)} | ${(d.vp / d.games).toFixed(1)} | ${d.ranged ? `${Math.round((100 * d.fired) / d.ranged)}%` : '—'} |`)].join('\n'))
    console.log(['', '| Event (battles of this army, any side: read by the owner of the ability) | Count | Per battle |', '|---|---|---|',
      ...Object.entries(detail).flatMap(([, d]) => Object.entries(d.uses).map(([k, v]) => `| ${k} | ${v} | ${(v / d.games).toFixed(2)} |`))].join('\n'))
    if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON, JSON.stringify(raw))
    if (process.env.BALANCE_JSON) writeFileSync(process.env.BALANCE_JSON.replace(/\.json$/, '.errors.json'), JSON.stringify(errors))
    if (H2H) {
      const all = raw.flatMap((x) => x.res)
      const won = all.filter((r) => r.winner !== 'draw' && r.winner !== r.old).length, lost = all.filter((r) => r.winner === r.old).length
      console.log(`\nHead to head: the current AI won ${won}, the old one ${lost}, draws ${all.length - won - lost}.`)
    }
    if (errors.length) console.log(['', 'Battles stopped by an illegal AI command:', ...errors.map((x) => `- ${x}`)].join('\n'))
    console.log(`\nGames: ${games}; the side that took the first turn won ${firstWins} (${Math.round((100 * firstWins) / games)}%); the west seat won ${westWins}.`)
  }, 36000000)
})
