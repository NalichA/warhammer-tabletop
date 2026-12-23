import { damageModFor, hitRoll, invulnFor, pickModelForDamage, saveTarget, toughness, woundTarget } from '../game/combat/attack'
import { meleePlan, shootPlan } from '../game/engine'
import { alive, datasheetOf, findUnit, fmt, isMV, profileOf, unitDistance } from '../game/gameState'
import { hasBuff } from '../game/rules/stratagems'
import { chargeForecast } from '../game/chargeAdvice'
import type { Command, GameState, Phase } from '../game/types'
import { quote, tr } from '../i18n/index'

// Tabletop mode: before an attack the player names the rolls they need, as they would at a real table. The answers come
// from the same plan the engine resolves (shootPlan / meleePlan, hitRoll, woundTarget, saveTarget), so the exam never
// disagrees with the dice. A reaction Stratagem played after the attack is declared can still change the numbers.

export type ExamKind = 'hit' | 'wound' | 'save' | 'damage' | 'charge' | 'mastery' | 'distance'

export interface ExamQuestion {
  /** same numbers = same question, whatever weapon asks it */
  key: string
  kind: ExamKind
  ask: string
  /** the roll needed, 2..6; NO_ROLL when no roll on a D6 succeeds */
  answer: number
  why: string
  /** answers other than rolls (a choice), shown instead of the roll buttons */
  choices?: { value: number; label: string }[]
  /** the picked answer changes the command (e.g. the Martial Mastery the player chose) */
  patch?: (cmd: Command, value: number) => Command
}

export const NO_ROLL = 7
export const EXAM_OPTIONS: Record<ExamKind, number[]> = { hit: [2, 3, 4, 5, 6], wound: [2, 3, 4, 5, 6], save: [2, 3, 4, 5, 6, NO_ROLL], damage: [1, 2, 3, 4, 5, 6], mastery: [], distance: [], charge: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }
export const rollLabel = (n: number, kind?: ExamKind) => (kind === 'damage' ? String(n) : kind === 'charge' ? `${n}+` : n >= NO_ROLL ? tr('no save') : `${n}+`)

/** Upper ends of the distance bands of the eye test, inches (the last band is open). */
const BANDS = [3, 6, 9, 12, 18, 24]
const bandOf = (d: number) => { const i = BANDS.findIndex((b) => d <= b + 1e-9); return i < 0 ? BANDS.length : i }
const bandLabel = (i: number) => (i === 0 ? `≤ ${BANDS[0]}″` : i === BANDS.length ? `> ${BANDS.at(-1)}″` : `${BANDS[i - 1]}–${BANDS[i]}″`)

/** The eye test, asked first: how far is the target, before the tape measure says it. */
export function distanceQuestion(game: GameState, unitId: string, targetId: string): ExamQuestion | null {
  const unit = findUnit(game, unitId)
  const target = findUnit(game, targetId)
  if (!unit || !target) return null
  const d = unitDistance(unit, target)
  return {
    key: 'distance',
    kind: 'distance',
    ask: tr('By eye, before measuring: how far is {name}?', { name: quote(target.name) }),
    answer: bandOf(d),
    why: tr('It is {dist}″ base edge to base edge. For the table: 6″ is about a palm with the fingers, 12″ a school ruler (30 cm).', { dist: fmt(d) }),
    choices: Array.from({ length: BANDS.length + 1 }, (_, i) => ({ value: i, label: bandLabel(i) })),
  }
}

/** Before a charge: the 2D6 roll needed for each enemy in reach (the three nearest), as the charge forecast counts it. */
export function chargeExam(game: GameState, unitId: string): ExamQuestion[] {
  const unit = findUnit(game, unitId)
  if (!unit) return []
  return chargeForecast(game, unit)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map((f) => {
      // the same roll chargeForecast prices with p2d6AtLeast: the gap rounded up, and a 2 is never enough
      const need = Math.max(3, Math.ceil(f.distance - 1e-9))
      return {
        key: `charge|${f.targetId}`,
        kind: 'charge' as const,
        answer: need,
        ask: tr('Charge at {name}: measure the gap with the ruler (R). What do you need on 2D6?', { name: quote(f.name) }),
        why: tr('The gap is {dist}″ base edge to base edge: the 2D6 roll must cover it, rounded up — {need}. A roll of 2 never makes it.', { dist: fmt(f.distance), need: `${need}+` }),
      }
    })
}

const clamp = (n: number) => Math.min(6, Math.max(2, n))

/** The questions for a shoot or fight command (empty for any other command or when nothing would attack). */
export function attackExam(game: GameState, cmd: Command): ExamQuestion[] {
  if (cmd.type !== 'shoot' && cmd.type !== 'fight') return []
  const unit = findUnit(game, cmd.unitId)
  const target = findUnit(game, cmd.targetId)
  if (!unit || !target) return []
  const groups = cmd.type === 'shoot' ? shootPlan(game, unit, target, cmd).groups : meleePlan(game, unit, target)
  const t = toughness(target)
  // the model that takes the first wound: its save is the one the defender rolls first
  const victim = pickModelForDamage(target)
  // the unit's name, unless its models save differently (a character leading it): then the model's
  const mixed = new Set(alive(target).map((m) => `${profileOf(m).sv}|${profileOf(m).invuln}`)).size > 1
  const byKey = new Map<string, ExamQuestion & { weapons: string[]; text: (w: string) => string }>()
  const add = (key: string, kind: ExamKind, weapon: string, answer: number, text: (w: string) => string, why: string) => {
    const q = byKey.get(key)
    if (!q) byKey.set(key, { key, kind, ask: '', answer, why, weapons: [weapon], text })
    else if (!q.weapons.includes(weapon)) q.weapons.push(weapon)
  }
  let lethalWeight = 0
  let sustainedWeight = 0
  for (const g of groups) {
    const p = g.profile
    const weapon = `${g.weaponName}${p.name ? ` (${p.name})` : ''}`
    // hit: as resolveGroup counts it (Psychic ignores the penalties, keeps the bonuses)
    if (p.skill !== null) {
      const hr = hitRoll(p, g.ctx)
      const psy = !!p.keywords.psychic
      const skill = psy ? clamp(p.skill) : (hr.skill as number)
      const mod = psy ? Math.max(0, hr.mod) : hr.mod
      const need = clamp(skill - mod)
      const notes = [
        skill > p.skill ? tr('cover: skill {skill}+ → {skill2}+', { skill: p.skill, skill2: skill }) : '',
        skill < p.skill ? tr('{value}: skill {skill}+ → {skill2}+', { value: g.ctx.skillNote ?? tr('bonus'), skill: p.skill, skill2: skill }) : '',
        mod ? tr('modifier {value}{mod} ({list})', { value: mod > 0 ? '+' : '', mod, list: g.ctx.hitModNotes.join(', ') }) : '',
      ].filter(Boolean)
      add(`hit|${p.skill}|${need}`, 'hit', weapon, need,
        (w) => tr('{weapon}: skill {skill}+. What do you need to hit?', { weapon: w, skill: p.skill }),
        tr('Skill {skill}+{notes}: you need {need}. A 1 always misses, a 6 always hits.', { skill: p.skill, notes: notes.length ? ` (${notes.join('; ')})` : '', need: `${need}+` }))
    }
    // wound: Strength against Toughness
    const wt = woundTarget(p.s, t)
    const wmod = g.ctx.woundMod ?? 0
    const wneed = clamp(wt - wmod)
    if (wneed >= 5) lethalWeight += g.attacks
    else sustainedWeight += g.attacks
    add(`wound|${p.s}|${wneed}`, 'wound', weapon, wneed,
      (w) => tr('{weapon}: Strength {s} against Toughness {t}. What do you need to wound?', { weapon: w, s: p.s, t }),
      tr('S {s} against T {t} gives {wt}: twice the Toughness or more — 2+, higher — 3+, equal — 4+, lower — 5+, half or less — 6+.', { s: p.s, t, wt: `${wt}+` })
        + (wmod ? tr('; modifier {wmod} ({woundModNote})', { wmod, woundModNote: g.ctx.woundModNote }) : ''))
    // save: the defender's armour worsened by AP, or the invulnerable save, whichever is better
    if (victim) {
      const vp = profileOf(victim)
      const inv = [vp.invuln, invulnFor(g.ctx, victim)].filter((x): x is number => x !== undefined)
      const best = inv.length ? Math.min(...inv) : undefined
      const armour = vp.sv - p.ap
      const need = saveTarget(victim, p.ap, invulnFor(g.ctx, victim)).need
      const answer = need > 6 ? NO_ROLL : clamp(need)
      const invText = best !== undefined ? `, ${best}++` : ''
      add(`save|${p.ap}|${answer}`, 'save', weapon, answer,
        (w) => tr('{weapon}, AP {ap}, against {name} (Sv {sv}+{inv}). What does the defender need to save?', { weapon: w, ap: p.ap, name: quote(mixed ? vp.name : target.name), sv: vp.sv, inv: invText }),
        [
          tr('AP worsens the armour: Sv {sv}+ with AP {ap} is {armour}.', { sv: vp.sv, ap: p.ap, armour: armour > 6 ? tr('no save') : `${armour}+` }),
          best !== undefined ? tr('An invulnerable save ignores AP: {inv}++. The defender rolls the better of the two.', { inv: best }) : '',
        ].filter(Boolean).join(' '))
      // damage of one unsaved attack: fixed Damage only (a random D is rolled, not named); D1 with no modifier is skipped
      const dmod = damageModFor(g.ctx, victim)
      if (!p.randomD && (p.d > 1 || dmod)) {
        const dmg = Math.max(1, p.d + dmod)
        add(`damage|${p.d}|${dmg}`, 'damage', weapon, dmg,
          (w) => tr('{weapon}, D {d}, against {name} (W {w}). How many wounds does one unsaved attack take?', { weapon: w, d: p.d, name: quote(mixed ? vp.name : target.name), w: vp.w }),
          [
            dmod ? tr('{name} reduces the Damage of each attack by {n} (never below 1): {d} → {dmg}.', { name: quote(vp.name), n: -dmod, d: p.d, dmg }) : tr('Each unsaved attack deals its D: {dmg}.', { dmg }),
            dmg > vp.w ? tr('The model has only {w} W: the excess is lost, it does not carry over to the next model.', { w: vp.w }) : '',
          ].filter(Boolean).join(' '))
      }
    }
  }
  const out: ExamQuestion[] = [...byKey.values()].map(({ weapons, text, ...q }) => ({ ...q, ask: text(weapons.join(', ')) }))
  // Martial Mastery (Guardians of the Throne): the player picks Lethal or Sustained Hits for this fight
  if (cmd.type === 'fight' && datasheetOf(unit).faction === 'adeptus_custodes' && !game.players[unit.owner]?.noDetachment) {
    const lethal = lethalWeight > sustainedWeight
    out.push({
      key: 'mastery',
      kind: 'mastery',
      ask: tr('Martial Mastery: your melee attacks get Lethal Hits or Sustained Hits 1. Which one against {name}?', { name: quote(target.name) }),
      answer: lethal ? MASTERY_LETHAL : MASTERY_SUSTAINED,
      why: lethal
        ? tr('Most of your attacks wound only on 5+ or 6+: Lethal Hits turn every 6 to hit into a wound without the wound roll.')
        : tr('Your attacks wound easily (4+ or better): Sustained Hits 1 turn every 6 to hit into an extra hit, and that hit wounds as easily.'),
      choices: [{ value: MASTERY_LETHAL, label: tr('Lethal Hits') }, { value: MASTERY_SUSTAINED, label: tr('Sustained Hits 1') }],
      patch: (c, v) => (c.type === 'fight' ? { ...c, mastery: v === MASTERY_LETHAL ? 'lethal' : 'sustained' } : c),
    })
  }
  return out
}

const MASTERY_LETHAL = 1
const MASTERY_SUSTAINED = 2

/** The teacher's word on the ka'tahs before a Custodes unit attacks: one wasted on this target, or one left unused. */
export function katahNotes(game: GameState, cmd: Command): string[] {
  if (cmd.type !== 'shoot' && cmd.type !== 'fight') return []
  const unit = findUnit(game, cmd.unitId)
  const target = findUnit(game, cmd.targetId)
  if (!unit || !target || datasheetOf(unit).faction !== 'adeptus_custodes') return []
  const mv = isMV(target)
  if (cmd.type === 'fight') {
    if (hasBuff(unit, 'rendax') && !mv) return [tr('Rendax gives Lethal Hits only against MONSTER or VEHICLE: against this target it does nothing.')]
    if (hasBuff(unit, 'dacatarai') && mv) return [tr('Dacatarai does not work against MONSTER or VEHICLE: Rendax was the ka’tah for this target.')]
    if (unit.readied && !hasBuff(unit, 'rendax') && !hasBuff(unit, 'dacatarai'))
      return [mv ? tr('The unit is readied: before fighting you can use Rendax (Lethal Hits against MONSTER or VEHICLE). Close the exam and pick it in the Stratagem panel.') : tr('The unit is readied: before fighting you can use Dacatarai (re-roll hit rolls of 1). Close the exam and pick it in the Stratagem panel.')]
    return []
  }
  if (unit.readied && !hasBuff(unit, 'salvus')) {
    const penalty = shootPlan(game, unit, target, cmd).groups.some((g) => g.ctx.hitMod < 0 || g.ctx.skillWorsen > 0 || (g.ctx.woundMod ?? 0) < 0)
    if (penalty) return [tr('The unit is readied and this volley has a penalty: Salvus would ignore it. Close the exam and pick it in the Stratagem panel.')]
  }
  return []
}

/** How to check the rule that was broken with real models, a tape measure and dice. */
export const TABLE_TIP: Record<Phase, string> = {
  command: tr('At the table: take your Command Point and check which units are below half strength — they test for Battle-shock.'),
  movement: tr('At the table: measure each model with a tape from its base, no further than its M. Keep out of engagement range of enemies and keep the unit coherent.'),
  shooting: tr('At the table: crouch to the model’s eye level to see whether it sees the target, then measure from its base edge to the nearest model of the target.'),
  charge: tr('At the table: measure base edge to base edge to the nearest enemy model — it must be within 12″ to declare a charge.'),
  fight: tr('At the table: check base edge to base edge which models are in engagement range; the units that charged fight first.'),
}
