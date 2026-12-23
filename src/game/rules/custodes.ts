import { tr } from '../../i18n/index'
import type { AttackContext, AttackGroup } from '../combat/attack'
import { woundTarget } from '../combat/attack'
import { addLog, alive, attackToughness, datasheetOf, hasAbility, isDestroyed, isMV, modelHasAbility, profileOf, sidesOf, unitNearObjective, unitsOf } from '../gameState'
import type { GameState, ModelState, UnitState, WeaponProfile } from '../types'
import { hasBuff } from './stratagems'
import { FACTION_NAME } from '../data/datasheets'

// Adeptus Custodes rules (docs/custodes.md): Martial Ka'tah readiness, Aquila Commander, and the attack modifiers of
// their abilities, ka'tahs, detachment rule and Stratagems. The ka'tahs themselves are used like Stratagems that cost
// nothing (rules/stratagems.ts, `free: 'katah'`); the engine spends the readiness.

const custodes = (u: UnitState) => datasheetOf(u).faction === 'adeptus_custodes'
const detachment = (s: GameState, u: UnitState) => !s.players[u.owner]?.noDetachment
const nearObjective = (s: GameState, a: UnitState, b: UnitState) => s.objectives.some((o) => unitNearObjective(a, o) || unitNearObjective(b, o))
/** wound roll modifiers never go beyond ±1 */
const clampWound = (x: number) => Math.max(-1, Math.min(1, x))

/** Start of a Command phase: the active player's Custodes are readied; at the start of a battle round an army with a
 * living Aquila Commander gains 1 CP. */
export function custodesCommandStart(s: GameState) {
  const ready = unitsOf(s, s.activePlayer).filter((u) => hasAbility(u, 'martialKatah') && !isDestroyed(u))
  for (const u of ready) u.readied = true
  if (ready.length) addLog(s, tr('{faction}: Martial Ka’tah — {n} units are readied.', { faction: FACTION_NAME[s.activePlayer], n: ready.length }), 'standard')
  if (s.activePlayer !== s.firstPlayer) return
  for (const p of sidesOf(s))
    if (unitsOf(s, p).some((u) => !isDestroyed(u) && hasAbility(u, 'aquilaCommander'))) {
      s.players[p].cp++
      addLog(s, tr('{faction}: Aquila Commander — +1 CP at the start of the battle round.', { faction: FACTION_NAME[p] }), 'minimal')
    }
}

/** A ka'tah was used: the unit is no longer readied, unless Master of Ka'tahs readies it again (once per battle round). */
export function spendReadiness(s: GameState, u: UnitState) {
  u.readied = false
  if (hasAbility(u, 'masterOfKatahs') && u.masterRound !== s.round) {
    u.masterRound = s.round
    u.readied = true
    addLog(s, tr('{name}: Master of Ka’tahs — the unit is readied again.', { name: u.name }), 'standard')
  }
}

/** Armour of Contempt, In Auramite Clad, Living Fortress: the AP of attacks against `target` is worse by 1 (never twice). */
export function apWorse(target: UnitState): string {
  if (hasBuff(target, 'armourOfContempt')) return tr('Armour of Contempt: AP worse by 1')
  if (hasBuff(target, 'inAuramiteClad')) return tr('In Auramite Clad: AP worse by 1')
  if (hasAbility(target, 'livingFortress')) return tr('Living Fortress: AP worse by 1')
  return ''
}

/** Sword of the Throne: the enemy unit the Blade Champion's unit has marked — the one picked at the start of the battle
 * while it lives, then the toughest enemy unit left. */
export function swordMark(s: GameState, u: UnitState): string | undefined {
  const foes = s.units.filter((e) => e.owner !== u.owner && !isDestroyed(e) && alive(e).length)
  if (u.markId && foes.some((e) => e.id === u.markId)) return u.markId
  return toughest(foes)?.id
}
const woundsLeft = (u: UnitState) => alive(u).reduce((a, m) => a + m.wounds, 0)
const toughest = (foes: UnitState[]) => [...foes].sort((a, b) => woundsLeft(b) - woundsLeft(a) || a.id.localeCompare(b.id))[0]

/** Start of the battle: every Blade Champion marks the toughest enemy unit. */
export function markSwords(s: GameState) {
  for (const u of s.units.filter((x) => hasAbility(x, 'swordOfThrone'))) {
    const mark = toughest(s.units.filter((e) => e.owner !== u.owner && !isDestroyed(e)))
    if (!mark) continue
    u.markId = mark.id
    addLog(s, tr('{name}: Sword of the Throne — “{mark}” is marked (+1 to wound against it).', { name: u.name, mark: mark.name }), 'standard')
  }
}

/** Shooting modifiers of Custodes abilities, ka'tahs and Stratagems, on one attack group. */
export function custodesShooting(s: GameState, unit: UnitState, target: UnitState, g: AttackGroup & { ctx: AttackContext }) {
  const mv = isMV(target)
  if (g.profile.keywords.sustainedNonMV && mv) g.sustainedHits = 0
  const near = nearObjective(s, unit, target)
  if (hasAbility(unit, 'standVigil') && near && !mv && !g.ctx.lethalHits) { g.ctx.lethalHits = true; g.notes.push(tr('Stand Vigil: Lethal Hits')) }
  if (hasAbility(unit, 'impenetrableDefence') && near && !mv && !(g.sustainedHits ?? g.profile.keywords.sustainedHits)) { g.sustainedHits = 1; g.notes.push(tr('Impenetrable Defence: Sustained Hits 1')) }
  if (hasBuff(unit, 'salvus')) {
    const any = g.ctx.hitMod < 0 || g.ctx.skillWorsen > 0 || (g.ctx.woundMod ?? 0) < 0
    if (g.ctx.hitMod < 0) g.ctx.hitMod = 0
    if (g.ctx.skillWorsen > 0) g.ctx.skillWorsen = 0
    if ((g.ctx.woundMod ?? 0) < 0) g.ctx.woundMod = 0
    g.notes.push(any ? tr('Salvus: penalties ignored') : tr('Salvus: no penalties to ignore'))
  }
  if (hasBuff(unit, 'primeTarget')) { g.ctx.rerollOne = true; g.notes.push(tr('Prime Target: re-roll one hit and one wound')) }
  if (hasAbility(unit, 'strikeFromSkies') && alive(unit).some((m) => profileOf(m).weapons.includes('kineticDestroyer')) && unit.setUpThisTurn && s.activePlayer === unit.owner) { g.ctx.rerollHits = 'all'; g.notes.push(tr('Strike from the Skies: re-roll hits')) }
}

/** Melee modifiers of Custodes abilities, ka'tahs and the Martial Mastery detachment rule. */
export function custodesMelee(s: GameState, unit: UnitState, target: UnitState, p0: WeaponProfile, ctx: AttackContext, notes: string[], m?: ModelState) {
  let p = p0
  const mv = isMV(target)
  if (p.keywords.sustainedNonMV && mv) p = { ...p, keywords: { ...p.keywords, sustainedHits: 0 } }
  const near = nearObjective(s, unit, target)
  if (hasAbility(unit, 'standVigil') && near && !mv && !ctx.lethalHits) { ctx.lethalHits = true; notes.push(tr('Stand Vigil: Lethal Hits')) }
  if (hasAbility(unit, 'impenetrableDefence') && near && !mv && !p.keywords.sustainedHits) { p = { ...p, keywords: { ...p.keywords, sustainedHits: 1 } }; notes.push(tr('Impenetrable Defence: Sustained Hits 1')) }
  if (hasBuff(unit, 'rendax') && mv && !ctx.lethalHits) { ctx.lethalHits = true; notes.push(tr('Rendax: Lethal Hits')) }
  if (hasBuff(unit, 'dacatarai') && !mv && !ctx.rerollHits) { ctx.rerollHits = 'ones'; notes.push(tr('Dacatarai: re-roll 1s to hit')) }
  if (hasBuff(target, 'kaptaris')) { ctx.hitMod = Math.max(-1, ctx.hitMod - 1); ctx.hitModNotes = [...ctx.hitModNotes, tr('Kaptaris −1')] }
  let wmod = ctx.woundMod ?? 0
  const woundNotes: string[] = ctx.woundModNote ? [ctx.woundModNote] : []
  if (p.keywords.lance && unit.charged) { wmod++; woundNotes.push(tr('Lance +1')) }
  const own = (a: string) => (m ? modelHasAbility(unit, m, a) : hasAbility(unit, a))
  const myT = m ? profileOf(m).t : attackToughness(unit)
  if (own('slayerOfTyrants') && attackToughness(target) > myT) { wmod++; woundNotes.push(tr('Slayer of Tyrants +1')) }
  if (own('swordOfThrone') && swordMark(s, unit) === target.id) { wmod++; woundNotes.push(tr('Sword of the Throne +1')) }
  if (wmod !== (ctx.woundMod ?? 0)) { ctx.woundMod = clampWound(wmod); ctx.woundModNote = woundNotes.join(', ') }
  // Martial Mastery (Guardians of the Throne): Lethal Hits when the weapon wounds only on 5+/6+, else Sustained Hits 1
  if (custodes(unit) && detachment(s, unit)) {
    const need = woundTarget(p.s, attackToughness(target)) - (ctx.woundMod ?? 0)
    const lethal = unit.mastery ? unit.mastery === 'lethal' : need >= 5
    if (lethal && !ctx.lethalHits) { ctx.lethalHits = true; notes.push(tr('Martial Mastery: Lethal Hits')) }
    else if (!lethal && !p.keywords.sustainedHits) { p = { ...p, keywords: { ...p.keywords, sustainedHits: 1 } }; notes.push(tr('Martial Mastery: Sustained Hits 1')) }
  }
  return { profile: p, ctx, notes }
}
