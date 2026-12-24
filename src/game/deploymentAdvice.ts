import { expectedGroupDamage } from './ai/ai'
import { shootPlan } from './engine'
import { dist } from './geometry/geometry'
import { alive, enemiesOf, isEngaged, profileOf, unitDistance, unitsOf, weaponsOf } from './gameState'
import { chargeChance } from './movePreview'
import { passengersOf } from './rules/transports'
import type { GameState, PlayerId, UnitState } from './types'
import { quote, tr } from '../i18n/index'

// “Really start like this?” for beginners: in several of the analysed battles a unit was lost in the opponent's first
// turn, before it had done anything. An estimate, not a search: every enemy unit makes its normal move straight at the
// unit (terrain on the way is ignored) and then shoots or charges it, and all of them pick this one unit. Pure: the
// state is never changed.

/** Name a unit when the enemies' shooting would together take this share of its wounds, on average. */
const LOST_SHARE = 1
/** A transport with a unit inside is named earlier: two units depend on it. */
const LOST_SHARE_LOADED = 0.5
/** Name a unit when an enemy reaches it with a charge at least this often. */
const LIKELY_CHARGE = 0.5
/** Base-to-base gap at which the straight move stops: a normal move may not end within Engagement Range. */
const STOP_AT = 1.1
/** Units named in full; the rest are only counted. */
const NAMED = 3

export interface DeploymentRisk {
  unitId: string
  name: string
  wounds: number
  /** expected wounds from all enemies that reach the unit with their shooting, and who they are, strongest first */
  dmg: number
  shooters: string[]
  /** that shooting is enough to name the unit (LOST_SHARE); otherwise only a charge threatens it */
  shotDown: boolean
  /** enemies that will probably reach it with a charge */
  chargers: string[]
  /** units inside, for a transport */
  inside: string[]
}

const wounds = (u: UnitState) => alive(u).reduce((a, m) => a + m.wounds, 0)
const reach = (u: UnitState) => Math.max(0, ...alive(u).flatMap((m) => weaponsOf(m).flatMap((w) => w.profiles.map((p) => (p.range === 'melee' ? 0 : p.range)))))

/** The enemy unit after its normal move along the line between the two closest models. */
function advanced(e: UnitState, target: UnitState): UnitState {
  let from = alive(e)[0].pos
  let to = alive(target)[0].pos
  for (const a of alive(e)) for (const b of alive(target)) if (dist(a.pos, b.pos) < dist(from, to)) { from = a.pos; to = b.pos }
  const d = dist(from, to) || 1
  const move = Math.min(...alive(e).map((m) => profileOf(m).m), Math.max(0, unitDistance(e, target) - STOP_AT))
  const by = { x: ((to.x - from.x) / d) * move, y: ((to.y - from.y) / d) * move }
  return { ...e, move: 'normal', movedDistance: move, models: e.models.map((m) => ({ ...m, pos: { x: m.pos.x + by.x, y: m.pos.y + by.y } })) }
}

function volley(s: GameState, e: UnitState, target: UnitState): number {
  if (unitDistance(e, target) > reach(e)) return 0
  const plan = shootPlan({ ...s, phase: 'shooting', activePlayer: e.owner, units: s.units.map((u) => (u.id === e.id ? e : u)) }, e, target)
  return plan.problem ? 0 : plan.groups.reduce((a, g) => a + expectedGroupDamage(g, target), 0)
}

/** The player's units that the enemy could destroy or charge in the very first turn, worst first. */
export function deploymentRisks(s: GameState, player: PlayerId): DeploymentRisk[] {
  const out: DeploymentRisk[] = []
  for (const u of unitsOf(s, player).filter((x) => alive(x).length)) {
    const shooters: { name: string; dmg: number }[] = []
    const chargers: string[] = []
    for (const e of enemiesOf(s, u).filter((x) => alive(x).length)) {
      const near = advanced(e, u)
      const dmg = Math.max(volley(s, e, u), volley(s, near, u))
      if (dmg > 0) shooters.push({ name: e.name, dmg })
      if (chargeChance(unitDistance(near, u)) >= LIKELY_CHARGE) chargers.push(e.name)
    }
    shooters.sort((a, b) => b.dmg - a.dmg)
    const dmg = shooters.reduce((a, r) => a + r.dmg, 0)
    const inside = passengersOf(s, u.id).map((x) => x.name)
    const shotDown = dmg >= wounds(u) * (inside.length ? LOST_SHARE_LOADED : LOST_SHARE)
    if (!shotDown && !chargers.length) continue
    out.push({ unitId: u.id, shotDown, name: u.name, wounds: wounds(u), dmg, shooters: shooters.map((r) => r.name), chargers, inside })
  }
  return out.sort((a, b) => b.dmg / b.wounds - a.dmg / a.wounds)
}

const names = (list: string[]) => list.slice(0, 2).map(quote).join(', ') + (list.length > 2 ? ` +${list.length - 2}` : '')

/** The unit's name, with who is inside for a transport. */
export const riskName = (r: DeploymentRisk) => (r.inside.length ? tr('{transport} with {list} inside', { transport: quote(r.name), list: names(r.inside) }) : quote(r.name))

/**
 * End of the Movement phase: the units the enemy's shooting could destroy in the coming turn, worst first. A charge
 * alone does not count: mid-battle one can reach nearly every unit. Units in combat are left out (they cannot be shot
 * at freely, and moving them is another question), and so is the end of the battle, when no enemy turn follows.
 */
export function exposedUnits(s: GameState, player: PlayerId): DeploymentRisk[] {
  if (s.round >= s.maxRounds && player !== s.firstPlayer) return []
  return deploymentRisks(s, player).filter((r) => r.shotDown && !isEngaged(s, s.units.find((u) => u.id === r.unitId)!))
}

/** The dialog before the battle: what may happen to whom, or null when nothing stands out. */
export function deploymentWarning(s: GameState, player: PlayerId): { unitId: string; why: string[] } | null {
  const risks = deploymentRisks(s, player)
  if (!risks.length) return null
  const why = risks.slice(0, NAMED).map((r) => {
    const parts: string[] = []
    if (r.shooters.length) parts.push(tr('all shooting at it takes ~{fmt} wounds, the unit has {wounds} ({list})', { fmt: Math.round(r.dmg), wounds: r.wounds, list: names(r.shooters) }))
    if (r.chargers.length) parts.push(tr('a charge will probably reach it ({list})', { list: names(r.chargers) }))
    return `${riskName(r)}: ${parts.join('; ')}.`
  })
  if (risks.length > NAMED) why.push(tr('More units at risk: {count}.', { count: risks.length - NAMED }))
  return { unitId: risks[0].unitId, why }
}
