import { expectedGroupDamage } from './ai/ai'
import { chargeForecast, type ChargeForecast } from './chargeAdvice'
import { engagementAdvice, type EngagementAdvice } from './engagementAdvice'
import { unitProfile } from './army/roles'
import { maxMove, shootPlan } from './engine'
import { dist } from './geometry/geometry'
import { alive, CHARGE_RANGE, enemiesOf, ENGAGEMENT_RANGE, isEngaged, profileOf, unitDistance, unitsOf, weaponsOf } from './gameState'
import { unitCanSee } from './rules/visibility'
import type { GameState, ModelState, PlayerId, UnitState, Vec } from './types'
import { tr } from '../i18n/index'

// "What happens if I stand here?" for the movement phase: from the planned positions of one unit, which enemy units it
// could shoot in the coming shooting phase (and the expected damage), which it sees but cannot reach, and which enemy
// units could shoot it or reach it with a charge in their next turn. Pure: the state is never changed.

export interface SightRow {
  unitId: string
  name: string
  /** expected wounds (an average over all dice, see ai/ai.ts expectedGroupDamage) */
  dmg: number
  /** own shooting: how many models of the unit would fire at it (in range and sight), and how many there are */
  firing?: number
  models?: number
}

export interface ChargeThreat {
  unitId: string
  name: string
  /** distance the charge has to cover after the enemy's normal move, inches */
  need: number
  /** chance that 2D6 covers it (terrain on the way is ignored) */
  p: number
}

export interface MovePreview {
  /** you can shoot these from the new spot */
  canShoot: SightRow[]
  /** you see these, but no weapon reaches (or only Assault weapons may fire after an Advance) */
  seenOutOfRange: SightRow[]
  /** these can shoot you there, if they stay where they are */
  shotBy: SightRow[]
  /** these may charge you next turn */
  chargedBy: ChargeThreat[]
  /** what the move mode means for shooting */
  note: string | null
  /** the best target is reached by fewer than half of the unit's models: move so that the whole unit fires */
  partial: SightRow | null
  /** the charges this unit could declare from the planned spot (normal move only), best first */
  charges: ChargeForecast[]
  /** a unit locked in combat: stay or fall back (computed on where it stands now) */
  engagement: EngagementAdvice | null
}

const P2D6_AT_LEAST: number[] = [1, 1, 1, 35 / 36, 33 / 36, 30 / 36, 26 / 36, 21 / 36, 15 / 36, 10 / 36, 6 / 36, 3 / 36, 1 / 36]

/** Chance that a 2D6 charge roll covers `need` inches (a roll of 2 always fails, as in the engine). */
export function chargeChance(need: number): number {
  const n = Math.max(3, Math.ceil(need - 1e-9))
  return n > 12 ? 0 : P2D6_AT_LEAST[n]
}

/** The unit as it would stand after the move: positions from the draft, move mode and distance set. */
function movedUnit(u: UnitState, draft: Record<string, Vec>, mode: UnitState['move']): UnitState {
  let moved = 0
  const models = u.models.map((m) => {
    const p = draft[m.id]
    if (!p) return m
    moved = Math.max(moved, dist(m.pos, p))
    return { ...m, pos: p }
  })
  return { ...u, models, move: mode, movedDistance: moved }
}

/** Enemy unit as it would be at the start of its next turn (not moved yet, so Heavy and the like apply). */
const fresh = (u: UnitState): UnitState => ({ ...u, move: 'none', movedDistance: 0 })

const expected = (s: GameState, shooter: UnitState, target: UnitState): number | null => volley(s, shooter, target)?.dmg ?? null

/** Expected wounds and the number of models that fire, or null when the unit cannot shoot the target at all. */
function volley(s: GameState, shooter: UnitState, target: UnitState): { dmg: number; firing: number } | null {
  const plan = shootPlan(s, shooter, target)
  return plan.problem ? null : { dmg: plan.groups.reduce((a, g) => a + expectedGroupDamage(g, target), 0), firing: plan.firingModels.length }
}

export function movePreview(s: GameState, unitId: string, draft: Record<string, Vec>, mode: 'normal' | 'advance' | 'fallBack'): MovePreview | null {
  const u0 = s.units.find((u) => u.id === unitId)
  if (!u0 || !alive(u0).length) return null
  const me = movedUnit(u0, draft, mode)
  const hypo: GameState = { ...s, units: s.units.map((u) => (u.id === me.id ? me : u.owner !== me.owner ? fresh(u) : u)) }
  const foes = enemiesOf(hypo, me).filter((e) => alive(e).length)
  const out: MovePreview = { canShoot: [], seenOutOfRange: [], shotBy: [], chargedBy: [], note: null, partial: null, charges: [], engagement: null }
  if (mode === 'advance') out.note = tr('After an Advance only Assault weapons shoot, and the unit cannot charge.')
  if (mode === 'fallBack') out.note = tr('After falling back (Fall Back) the unit neither shoots nor charges this turn.')

  for (const e of foes) {
    const row = { unitId: e.id, name: e.name }
    if (mode !== 'fallBack') {
      const v = volley(hypo, me, e)
      if (v) out.canShoot.push({ ...row, dmg: v.dmg, firing: v.firing, models: alive(me).length })
      else if (unitCanSee(hypo, me, e)) out.seenOutOfRange.push({ ...row, dmg: 0 })
    }
    const back = expected(hypo, e, me)
    if (back !== null) out.shotBy.push({ ...row, dmg: back })
    // charge next turn: a normal move of M first (it cannot end within Engagement Range), then 2D6
    const m = Math.min(...alive(e).map((x) => profileOf(x).m))
    const need = Math.max(unitDistance(e, me) - m, ENGAGEMENT_RANGE)
    if (need <= CHARGE_RANGE) out.chargedBy.push({ ...row, need, p: chargeChance(need) })
  }
  // charges from the new spot: only after a normal move (no charge after Advance or Fall Back)
  if (mode === 'normal') out.charges = chargeForecast(hypo, me)
  if (mode === 'fallBack') out.engagement = engagementAdvice(s, u0)
  out.canShoot.sort((a, b) => b.dmg - a.dmg)
  // the most common slip in the battles: a unit that ends its move where only part of it sees the target
  const best = out.canShoot[0]
  if (best && best.models! > 1 && best.firing! * 2 < best.models!) out.partial = best
  out.shotBy.sort((a, b) => b.dmg - a.dmg)
  out.chargedBy.sort((a, b) => b.p - a.p)
  return out
}

export interface IdleGuns {
  unitId: string
  name: string
  /** the most models that can fire at one enemy unit from here (0: no target at all), and how many have a gun */
  firing: number
  models: number
  /** the enemy unit most of them reach (null: none) */
  target: string | null
}

/** A gun to stand and shoot with: not a pistol, and not a missile fired once per battle. */
const hasGun = (m: ModelState) => weaponsOf(m).some(({ profiles: [p] }) => p.range !== 'melee' && !p.keywords.closeQuarters && !p.keywords.oneShot)

/**
 * End of the Movement phase: the units of `player` whose guns would stay (mostly) silent in the Shooting phase from
 * where they stand. Either half of their models or fewer reach the same enemy unit, or no enemy is a target although
 * one was within reach of the move. Left out: units built for melee, units in combat, and units that Advanced, fell
 * back or carry out a mission action, because those gave up their shooting on purpose.
 */
export function idleGuns(s: GameState, player: PlayerId): IdleGuns[] {
  const out: IdleGuns[] = []
  for (const u of unitsOf(s, player)) {
    if (u.move === 'advance' || u.move === 'fallBack' || u.action || isEngaged(s, u) || unitProfile(u).role === 'assault') continue
    const guns = new Set(alive(u).filter(hasGun))
    if (!guns.size) continue
    const foes = enemiesOf(s, u)
    const rows = foes.flatMap((e) => {
      const plan = shootPlan(s, u, e, { rangeFirst: true }) // the same models fire, without tracing sight to units out of range
      if (plan.problem) return []
      return [{ e, firing: plan.firingModels.filter((m) => guns.has(m)).length }]
    })
    const best = rows.reduce<(typeof rows)[number] | null>((a, r) => (r.firing > (a?.firing ?? 0) ? r : a), null)
    const row = { unitId: u.id, name: u.name, models: guns.size }
    if (best) {
      if (guns.size > 1 && best.firing * 2 <= guns.size) out.push({ ...row, firing: best.firing, target: best.e.name })
      continue
    }
    // nothing to shoot: worth a word only when the move left could have brought an enemy into range (sight is assumed,
    // so this is an estimate); early in the battle many units are simply too far away
    const left = u.setUpThisTurn ? 0 : Math.max(0, maxMove(u) - u.movedDistance)
    if (foes.some((e) => shootPlan(s, u, e, { assumeSight: true, assumeReach: left }).firingModels.some((m) => guns.has(m)))) out.push({ ...row, firing: 0, target: null })
  }
  return out
}
