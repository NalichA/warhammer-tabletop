import { tr } from '../../i18n/index'
import type { AttackContext, AttackGroup } from '../combat/attack'
import { addLog, alive, datasheetOf, hasAbility, hasKeyword, hasWargear, isDestroyed, isMV, leadingAbility, unitDistance, unitNearObjective, unitsOf } from '../gameState'
import type { GameState, PlayerId, UnitState } from '../types'
import { unitCanSee } from './visibility'
import { hasBuff } from './stratagems'
import { WEAPONS } from '../data/datasheets'

// T'au Empire rules (docs/tau.md): For the Greater Good (Observers and Spotted units), the Kauyon detachment (Patient
// Hunter and its Stratagems) and the unit abilities that change attacks. The game picks the Observers at the start of
// the T'au Shooting phase; the player changes them with free entries of the Stratagem panel (`spotTarget`,
// `stopObserving`).

export const TAU: PlayerId = 'tau_empire'
/** Point-Blank Ambush: enemy units within this distance */
export const AMBUSH_RANGE = 9
/** Kauyon: Patient Hunter and the Kauyon Stratagems work from this battle round on (to the fifth) */
export const KAUYON_FROM = 3

const isTau = (u: UnitState) => datasheetOf(u).faction === TAU
const woundsLeft = (u: UnitState) => alive(u).reduce((a, m) => a + m.wounds, 0)

/** MARKERLIGHT: the keyword, or a marker drone carried by one of its models. */
export const markerlight = (u: UnitState) => hasKeyword(u, 'MARKERLIGHT') || hasWargear(u, 'markerDrone')

/** This phase's Spotted units of the player: enemy unit id → Observer unit id. */
export const spottedOf = (s: GameState, p: PlayerId): Record<string, string> => s.players[p]?.spotted ?? {}

/** The enemy unit this Observer has marked this phase, if any. */
export function observedBy(s: GameState, u: UnitState): string | undefined {
  const map = spottedOf(s, u.owner)
  return Object.keys(map).find((e) => map[e] === u.id)
}

/** Patient Hunter (Kauyon): the third, fourth and fifth battle rounds. */
export const patientHunter = (s: GameState, p: PlayerId) => p === TAU && !s.players[p]?.noDetachment && s.round >= KAUYON_FROM && s.round <= 5

/** A unit that can become an Observer: For the Greater Good, on the battlefield, not shot yet, not Battle-shocked. Whether
 * it may shoot after its move (Advance, Fall Back) is decided by the engine (`eligible`). */
export const canObserve = (u: UnitState) => hasAbility(u, 'forGreaterGood') && !isDestroyed(u) && !u.shot && !u.battleShocked && !hasKeyword(u, 'FORTIFICATION')

/** Observers the game offers by default: Pathfinders (Target Uploaded) and Stealth Battlesuits (Forward Observers);
 * without them, the MARKERLIGHT infantry unit with the fewest ranged attacks. */
function autoObservers(s: GameState, eligible: (u: UnitState) => boolean): UnitState[] {
  const mine = unitsOf(s, TAU).filter((u) => canObserve(u) && eligible(u))
  const best = mine.filter((u) => hasAbility(u, 'targetUploaded') || hasAbility(u, 'forwardObservers'))
  if (best.length) return best
  const shots = (u: UnitState) => alive(u).length
  const marker = mine.filter((u) => markerlight(u) && !isMV(u)).sort((a, b) => shots(a) - shots(b) || a.id.localeCompare(b.id))
  return marker.slice(0, 1)
}

/** The enemy unit the game spots for this Observer: the toughest visible one that nobody has spotted yet. */
export function pickSpot(s: GameState, o: UnitState): UnitState | undefined {
  const map = spottedOf(s, o.owner)
  return s.units
    .filter((e) => e.owner !== o.owner && !isDestroyed(e) && alive(e).length && !map[e.id] && unitCanSee(s, o, e))
    .sort((a, b) => woundsLeft(b) - woundsLeft(a) || a.id.localeCompare(b.id))[0]
}

/** Start of the T'au Shooting phase: each automatic Observer marks the toughest visible enemy unit not spotted yet. */
export function tauShootingStart(s: GameState, eligible: (u: UnitState) => boolean) {
  if (s.activePlayer !== TAU || !s.players[TAU]) return
  const map: Record<string, string> = {}
  s.players[TAU].spotted = map
  for (const o of autoObservers(s, eligible)) {
    const foe = pickSpot(s, o)
    if (!foe) continue
    map[foe.id] = o.id
    addLog(s, tr('For the Greater Good: “{name}” observes “{target}” (picked automatically; the buttons in the Stratagem panel change it).', { name: o.name, target: foe.name }), 'minimal')
  }
}

/** The Observer that spotted `target` for `unit`'s army, if any. */
function observerOf(s: GameState, unit: UnitState, target: UnitState): UnitState | undefined {
  const id = spottedOf(s, unit.owner)[target.id]
  return id ? s.units.find((u) => u.id === id) : undefined
}

/** Guided: a For the Greater Good unit that is not an Observer shooting at a Spotted unit. */
export function guidedBy(s: GameState, unit: UnitState, target: UnitState): UnitState | undefined {
  if (!hasAbility(unit, 'forGreaterGood') || observedBy(s, unit)) return undefined
  return observerOf(s, unit, target)
}

/** Ranged modifiers of For the Greater Good, Kauyon, its Stratagems and the T'au unit abilities, on one attack group. */
export function tauShooting(s: GameState, unit: UnitState, target: UnitState, g: AttackGroup & { ctx: AttackContext }, first = true) {
  if (!isTau(unit)) return
  const ctx = g.ctx
  const better = (why: string) => {
    ctx.skillWorsen -= 1
    ctx.skillNote = [ctx.skillNote, why].filter(Boolean).join(', ')
  }
  // the cover penalty is the only positive skillWorsen of a T'au ranged attack at this point; it is tracked apart from
  // the BS bonuses below, which would otherwise hide it (BS +1 and Ignores Cover both apply)
  let covered = ctx.skillWorsen > 0
  const noCover = (why: string) => {
    if (!covered) return
    covered = false
    ctx.skillWorsen -= 1
    g.notes.push(why)
  }
  const hunter = patientHunter(s, unit.owner)
  // Volley Fire (Cadre Fireblade): +1 attack for every ranged weapon of the unit it leads
  if (leadingAbility(unit, 'volleyFire')) { g.attacks += g.models; g.notes.push(tr('Volley Fire: +1 attack')) }
  // Patient Hunter: Sustained Hits 1 in rounds 3-5
  if (hunter && !(g.sustainedHits ?? g.profile.keywords.sustainedHits)) { g.sustainedHits = 1; g.notes.push(tr('Patient Hunter: Sustained Hits 1')) }
  const obs = guidedBy(s, unit, target)
  if (obs) {
    better(tr('For the Greater Good: BS +1'))
    if (markerlight(obs)) noCover(tr('Markerlight: ignores cover'))
    if (hasAbility(obs, 'forwardObservers')) {
      ctx.rerollHits ??= 'ones'
      ctx.rerollWounds ??= 'ones'
      g.notes.push(tr('Forward Observers: re-roll 1s'))
    }
    if (hunter && (ctx.hitMod < 0 || covered)) {
      if (ctx.hitMod < 0) ctx.hitMod = 0
      if (covered) { covered = false; ctx.skillWorsen -= 1 }
      g.notes.push(tr('Patient Hunter: penalties ignored'))
    }
  } else if (observedBy(s, unit) === target.id) {
    // the Observer's own attacks at its Spotted unit: Target Uploaded (Pathfinders), Coordinate to Engage
    if (hasAbility(unit, 'targetUploaded')) { better(tr('Target Uploaded: BS +1')); noCover(tr('Target Uploaded: ignores cover')) }
    else if (hasBuff(unit, 'coordinateToEngage')) { better(tr('Coordinate to Engage: BS +1')); if (markerlight(unit)) noCover(tr('Markerlight: ignores cover')) }
  }
  // Kauyon Stratagems
  if (hasBuff(unit, 'pointBlankAmbush') && unitDistance(unit, target) <= AMBUSH_RANGE + 1e-9) { g.profile = { ...g.profile, ap: g.profile.ap - 1 }; g.notes.push(tr('Point-Blank Ambush: AP +1')) }
  const trap = s.players[unit.owner]?.trapId
  const trapObj = trap ? s.objectives.find((o) => o.id === trap) : undefined
  if (hasBuff(unit, 'temptingTrap') && trapObj && unitNearObjective(target, trapObj)) {
    ctx.woundMod = Math.min(1, (ctx.woundMod ?? 0) + 1)
    ctx.woundModNote = [ctx.woundModNote, tr('A Tempting Trap +1')].filter(Boolean).join(', ')
  }
  // unit abilities
  if (hasAbility(unit, 'breachAndClear') && s.objectives.some((o) => unitNearObjective(target, o))) { ctx.rerollWounds = 'all'; g.notes.push(tr('Breach and Clear: re-roll wounds')) }
  if (hasAbility(unit, 'fireknife')) {
    const full = alive(target).length >= target.startingModels
    if (ctx.rerollHits !== 'all') ctx.rerollHits = full ? 'all' : 'ones'
    g.notes.push(full ? tr('Fireknife: re-roll hits (target at full strength)') : tr('Fireknife: re-roll 1s'))
  }
  if (hasAbility(unit, 'weaponSupport') && ctx.hitMod < 0) { ctx.hitMod = 0; g.notes.push(tr('Weapon Support System: penalties ignored')) }
  if (hasAbility(unit, 'starscythe') && !isMV(target)) { g.profile = { ...g.profile, ap: g.profile.ap - 1 }; g.notes.push(tr('Starscythe: AP +1')) }
  if (hasAbility(unit, 'sunforge') && isMV(target)) { ctx.rerollWounds = 'all'; g.notes.push(tr('Sunforge: re-roll wounds')) }
  if (hasAbility(unit, 'armourHunter') && isMV(target)) { ctx.hitMod = Math.min(1, ctx.hitMod + 1); ctx.hitModNotes.push(tr('Armour Hunter +1')) }
  // Targeting Array: once per volley, so only the first weapon group gets the re-roll
  if (hasAbility(unit, 'targetingArray') && first) { ctx.rerollOne = true; g.notes.push(tr('Targeting Array: re-roll one hit and one wound')) }
  if (hasBuff(unit, 'novaCharge') && NOVA_WEAPONS.has(g.weaponName)) { g.profile = { ...g.profile, keywords: { ...g.profile.keywords, devastatingWounds: true } }; g.notes.push(tr('Nova Charge: Devastating Wounds')) }
}

/** Nova Charge: the Riptide's main gun (heavy burst cannon or ion accelerator) */
const NOVA_WEAPONS = new Set(['heavyBurstCannon', 'ionAccelerator'].map((id) => WEAPONS[id]?.name))

/** Ranged attacks against a T'au unit: Enforcer Commander (AP 1 worse) and the guardian drone (−1 to wound). */
export function tauRangedDefence(target: UnitState, g: AttackGroup & { ctx: AttackContext }) {
  if (!isTau(target)) return
  if (leadingAbility(target, 'enforcerCommander') && g.profile.ap < 0) { g.profile = { ...g.profile, ap: g.profile.ap + 1 }; g.notes.push(tr('Enforcer Commander: AP worse by 1')) }
  if (hasWargear(target, 'guardianDrone')) {
    g.ctx.woundMod = Math.max(-1, (g.ctx.woundMod ?? 0) - 1)
    g.ctx.woundModNote = [g.ctx.woundModNote, tr('Guardian drone')].filter(Boolean).join(', ')
  }
}

/** Suppression Volley: the unit is suppressed while the Strike Team that suppressed it lives (−1 to its hit rolls). */
export function suppressed(s: GameState, u: UnitState): boolean {
  if (!u.suppressedBy) return false
  const by = s.units.find((x) => x.id === u.suppressedBy)
  return !!by && !isDestroyed(by)
}

/** Start of a T'au turn: Suppression Volley ends. */
export function endSuppression(s: GameState) {
  for (const u of s.units) if (u.suppressedBy && s.units.find((x) => x.id === u.suppressedBy)?.owner === s.activePlayer) delete u.suppressedBy
}

/** The unit offers the For the Greater Good buttons: MARKERLIGHT units only (the useful Observers, fewer buttons). An
 * Observer gets one button per enemy to change its target; another unit one button, and the game picks the target. */
export const offersSpotting = (u: UnitState) => isTau(u) && markerlight(u) && hasAbility(u, 'forGreaterGood')
