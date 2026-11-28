import { tr } from '../../i18n/index'
import type { AttackContext, AttackGroup } from '../combat/attack'
import { addLog, alive, datasheetOf, hasAbility, hasKeyword, isDestroyed, leadingAbility, unitDistance, unitNearObjective, unitsOf } from '../gameState'
import type { GameState, UnitState, WeaponProfile } from '../types'
import { hasBuff } from './stratagems'
import { WEAPONS } from '../data/datasheets'

// Chaos Space Marines rules (docs/chaos.md): Dark Pacts, the Veterans of the Long War detachment (Focus of Hatred and
// its Stratagems) and the unit abilities that change attacks. The pacts are free entries of the Stratagem panel
// (rules/stratagems.ts, `free: 'pact'`); the engine rolls the Leadership test.

/** Dark Ascension (Helbrute): a pact of a friendly unit within this distance gives both effects */
export const DARK_ASCENSION_RANGE = 6

const heretic = (u: UnitState) => datasheetOf(u).faction === 'chaos_space_marines' && !hasKeyword(u, 'DAMNED')
const detachment = (s: GameState, u: UnitState) => !s.players[u.owner]?.noDetachment
const woundsLeft = (u: UnitState) => alive(u).reduce((a, m) => a + m.wounds, 0)
const clampWound = (x: number) => Math.max(-1, Math.min(1, x))
export const pacted = (u: UnitState) => hasBuff(u, 'pactLethal') || hasBuff(u, 'pactSustained')

/** A friendly Helbrute is close enough for Dark Ascension. */
export const darkAscension = (s: GameState, u: UnitState) =>
  s.units.some((h) => h.owner === u.owner && h.id !== u.id && !isDestroyed(h) && hasAbility(h, 'darkAscension') && unitDistance(u, h) <= DARK_ASCENSION_RANGE + 1e-9)

/** Focus of Hatred: the enemy unit picked in this player's Command phase, if it still lives. */
export function hatredOf(s: GameState, u: UnitState): string | undefined {
  const id = s.players[u.owner]?.hatredId
  return id && s.units.some((e) => e.id === id && !isDestroyed(e)) ? id : undefined
}

/** Start of the Chaos Command phase: keep the focus of hatred while it lives, otherwise pick the toughest enemy unit. */
export function chaosCommandStart(s: GameState) {
  const p = s.activePlayer
  if (p !== 'chaos_space_marines' || s.players[p]?.noDetachment) return
  const mine = unitsOf(s, p).find((u) => !isDestroyed(u))
  if (!mine || hatredOf(s, mine)) return
  const foe = s.units.filter((e) => e.owner !== p && !isDestroyed(e) && alive(e).length).sort((a, b) => woundsLeft(b) - woundsLeft(a) || a.id.localeCompare(b.id))[0]
  if (!foe) return
  s.players[p].hatredId = foe.id
  addLog(s, tr('Focus of Hatred: “{name}” (picked automatically: the toughest enemy unit; it can be changed in this phase).', { name: foe.name }), 'minimal')
}

/** The unit that offers the Focus of Hatred button: the first living Heretic Astartes unit (one button per enemy). */
export const hatredUnit = (s: GameState, p: GameState['activePlayer']) => unitsOf(s, p).find((u) => !isDestroyed(u) && heretic(u))

const BOLT = new Set(['csmBoltPistol', 'csmBoltgun', 'combiBolter'].map((id) => WEAPONS[id]?.name))

/** Shooting modifiers of the pacts, the detachment and the unit abilities, on one attack group. */
export function chaosShooting(s: GameState, unit: UnitState, target: UnitState, g: AttackGroup & { ctx: AttackContext }) {
  if (datasheetOf(unit).faction !== 'chaos_space_marines') return
  pactEffects(s, unit, g.ctx, g.notes, (sus) => { if (!(g.sustainedHits ?? g.profile.keywords.sustainedHits)) g.sustainedHits = sus })
  if (hasBuff(unit, 'unholyBloodshed') || hasBuff(unit, 'daemonicOrdnance') || (hasBuff(unit, 'blackCrusade') && BOLT.has(g.weaponName))) {
    g.profile = { ...g.profile, keywords: { ...g.profile.keywords, devastatingWounds: true } }
    g.notes.push(hasBuff(unit, 'daemonicOrdnance') ? tr('Daemonic Ordnance: Devastating Wounds') : hasBuff(unit, 'unholyBloodshed') ? tr('Unholy Bloodshed: Devastating Wounds') : tr('Black Crusade: Devastating Wounds'))
  }
  if (hasBuff(unit, 'letTheGalaxyBurn') && g.profile.keywords.torrent) {
    g.attacks = 6 * g.models
    g.randomAttacks = 0
    g.notes.push(tr('Let the Galaxy Burn: 6 attacks'))
  }
  if (hasAbility(unit, 'stabilisationTalons') && (g.ctx.hitMod < 0 || g.ctx.skillWorsen > 0)) {
    if (g.ctx.hitMod < 0) g.ctx.hitMod = 0
    if (g.ctx.skillWorsen > 0) g.ctx.skillWorsen = 0
    g.notes.push(tr('Stabilisation Talons: penalties ignored'))
  }
  hatred(s, unit, target, g.ctx, g.notes)
}

/** Melee modifiers of the pacts, the detachment and the unit abilities. */
export function chaosMelee(s: GameState, unit: UnitState, target: UnitState, p0: WeaponProfile, ctx: AttackContext, notes: string[]) {
  let p = p0
  if (datasheetOf(unit).faction !== 'chaos_space_marines') return { profile: p, ctx, notes }
  pactEffects(s, unit, ctx, notes, (sus) => { if (!p.keywords.sustainedHits) p = { ...p, keywords: { ...p.keywords, sustainedHits: sus } } })
  if (hasBuff(unit, 'unholyBloodshed')) { p = { ...p, keywords: { ...p.keywords, devastatingWounds: true } }; notes.push(tr('Unholy Bloodshed: Devastating Wounds')) }
  if (hasAbility(unit, 'veteransLongWar') && !ctx.rerollWounds) {
    const all = s.objectives.some((o) => unitNearObjective(target, o))
    ctx.rerollWounds = all ? 'all' : 'ones'
    notes.push(all ? tr('Veterans of the Long War: re-roll wounds (target on an objective)') : tr('Veterans of the Long War: re-roll 1s to wound'))
  }
  if (leadingAbility(unit, 'darkZealotry')) {
    ctx.woundMod = clampWound((ctx.woundMod ?? 0) + 1)
    ctx.woundModNote = [ctx.woundModNote, tr('Dark Zealotry +1')].filter(Boolean).join(', ')
  }
  hatred(s, unit, target, ctx, notes)
  return { profile: p, ctx, notes }
}

function pactEffects(s: GameState, unit: UnitState, ctx: AttackContext, notes: string[], sustained: (n: number) => void) {
  if (!pacted(unit)) return
  if (hasBuff(unit, 'pactLethal') && !ctx.lethalHits) { ctx.lethalHits = true; notes.push(tr('Dark Pact: Lethal Hits')) }
  if (hasBuff(unit, 'pactSustained')) { sustained(1); notes.push(tr('Dark Pact: Sustained Hits 1')) }
  if (hasAbility(unit, 'despoilers')) { ctx.rerollHits = 'all'; notes.push(tr('Despoilers: re-roll hits')) }
  void s
}

function hatred(s: GameState, unit: UnitState, target: UnitState, ctx: AttackContext, notes: string[]) {
  if (!heretic(unit) || !detachment(s, unit) || hatredOf(s, unit) !== target.id) return
  ctx.rerollHits = 'all'
  notes.push(tr('Focus of Hatred: re-roll hits'))
}
