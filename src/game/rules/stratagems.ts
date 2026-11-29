import { DATASHEETS } from '../data/datasheets'
import { alive, isDestroyed, unitDistance, unitKeywords } from '../gameState'
import type { GameState, Phase, PlayerId, ReactionWindow, StratagemId, UnitState } from '../types'
import { locale, tr } from '../../i18n/index'

// Core Stratagems of the 11th edition that a player uses in their own turn (stage 1: no reactions in the opponent's
// turn yet). Each costs Command points (CP). A battle-shocked unit cannot be targeted by Stratagems (core rules
// 01.07), a unit can be targeted by one Stratagem per phase, and each Stratagem is used once per phase. Validation and
// effects live in the engine (validate / apply, command type 'stratagem'); this module holds the data and shared checks.

export interface StratagemInfo {
  id: StratagemId
  name: string
  nameEn: string
  cost: number
  phases: Phase[]
  /** what it does, in plain words */
  text: string
  /** when it pays off, for beginners */
  when: string
  /** the unit it targets must match: at least one group, every keyword of that group (datasheet keywords) */
  requires?: Requirement
  /** only this army has it (faction / detachment Stratagems); absent = every army */
  faction?: PlayerId
  /** whose turn: your own (default), either player's while it is your decision (selecting a unit to fight), or the
   * opponent's — a reaction, offered in a reaction window */
  turn?: 'own' | 'either' | 'opponent'
  /** for reactions: the window it is offered in */
  window?: ReactionWindow
  /** a lasting effect on the unit: until the end of the phase or of the turn (read by the engine's attack/move rules) */
  buff?: 'phase' | 'turn'
  /** not a Stratagem but used through the same panel, free and outside the Stratagem limits: a Martial Ka'tah stance
   * (spends the unit's readiness) or a once-per-battle ability */
  free?: 'katah' | 'ability' | 'pact'
}

export interface Requirement {
  /** alternatives: [['EXPLOSIVES'], ['GRENADES']] = EXPLOSIVES or GRENADES; [['INFANTRY', 'SKITARII']] = both */
  any: string[][]
  /** for the player: "unit with EXPLOSIVES or GRENADES" */
  label: string
}

const matchesKeywords = (keywords: string[], r: Requirement) => r.any.some((group) => group.every((k) => keywords.includes(k)))

/** The unit fits the Stratagem's unit requirement (or the Stratagem has none). */
export const meetsRequirement = (u: UnitState, info: StratagemInfo) => !info.requires || matchesKeywords(unitKeywords(u), info.requires)

export interface Availability {
  info: StratagemInfo
  available: boolean
  /** why not, for the army screen: "no unit with EXPLOSIVES or GRENADES" */
  why?: string
}

/** Which Stratagems an army can use at all, given its datasheets: core ones plus its own faction's. */
export function stratagemAvailability(faction: PlayerId, datasheetIds: string[], noDetachment = false): Availability[] {
  const keywords = datasheetIds.map((id) => DATASHEETS[id]?.keywords ?? [])
  return Object.values(STRATAGEMS)
    .filter((info) => !info.faction || info.faction === faction)
    .map((info) => {
      if (info.faction && noDetachment && !info.free) return { info, available: false, why: tr('army without a detachment: only shared Stratagems') }
      const ok = !info.requires || keywords.some((k) => matchesKeywords(k, info.requires!))
      return ok ? { info, available: true } : { info, available: false, why: tr('no unit: {label} needed', { label: info.requires!.label }) }
    })
}

export const STRATAGEMS = {
  commandReroll: {
    id: 'commandReroll',
    name: tr('Command Re-roll'),
    nameEn: 'Command Re-roll',
    cost: 1,
    phases: ['movement', 'charge'],
    text: tr('Re-roll the unit’s Advance roll or charge roll (both dice) that was just made. In the middle of an attack — one die: hit, wound, damage, number of attacks or save (the game will ask when it is worth it).'),
    when: tr('When the charge fell short by 1–3″ or the Advance came out too short, and an important objective depends on it.'),
  },
  insaneBravery: {
    id: 'insaneBravery',
    name: tr('Insane Bravery'),
    nameEn: 'Insane Bravery',
    cost: 1,
    phases: ['command'], window: 'beforeShockTests',
    text: tr('Before this unit’s Battle-shock test in your Command phase: the test is passed automatically (no roll needed). Once per battle.'),
    when: tr('When a unit on an objective is about to take the test and the chance of failing is high: in shock its OC = 0 and it will not hold the objective.'),
  },
  explosives: {
    id: 'explosives',
    name: tr('Explosives'),
    nameEn: 'Explosives',
    cost: 1,
    phases: ['shooting'],
    text: tr('A unit with the EXPLOSIVES (or GRENADES) keyword, instead of shooting, throws 6D6 at a visible enemy no farther than 8″, not in engagement range: each 4+ is a mortal wound.'),
    when: tr('When the unit’s normal shooting deals fewer than ~3 wounds, for example against an armoured target: mortal wounds go through any armour.'),
    requires: { any: [['EXPLOSIVES'], ['GRENADES']], label: tr('unit with EXPLOSIVES or GRENADES') },
  },
  crushingImpact: {
    id: 'crushingImpact',
    name: tr('Crushing Blow'),
    nameEn: 'Crushing Impact',
    cost: 1,
    phases: ['charge'],
    text: tr('A Monster or Vehicle after a charge rolls as many D6 as its Toughness: each 5+ is a mortal wound to an enemy in engagement range, each 1 — to its own unit (max 6 each).'),
    when: tr('Almost always when your Monster or Vehicle has slammed into an enemy and you have CP: on average a third of the dice wound the enemy.'),
    requires: { any: [['MONSTER'], ['VEHICLE']], label: tr('Monster or vehicle (MONSTER, VEHICLE)') },
  },
} as Record<StratagemId, StratagemInfo>

export const EXPLOSIVES_RANGE = 8
export const EXPLOSIVES_DICE = 6
/** Crushing Impact: at most this many mortal wounds per unit (the enemy's and your own) */
export const CRUSHING_MAX = 6

export const hasExplosives = (u: UnitState) => meetsRequirement(u, STRATAGEMS.explosives)

/** Used this phase by this player (each Stratagem once per phase). */
export const usedThisPhase = (s: GameState, p: PlayerId, id: StratagemId) => (s.players[p].stratagemsThisPhase ?? []).includes(id)

/** The unit was already the target of a Stratagem this phase (one per unit per phase). */
export const targetedThisPhase = (s: GameState, u: UnitState) => (s.players[u.owner].stratagemUnitsThisPhase ?? []).includes(u.id)

/** Explosives reach: an enemy unit within 8″ (visibility is checked by the engine). */
export const explosivesReach = (u: UnitState, e: UnitState) => !isDestroyed(e) && alive(e).length > 0 && unitDistance(u, e) <= EXPLOSIVES_RANGE + 1e-9

// ---------------------------------------------------------------- army (detachment) Stratagems

/** The detachment each army plays here: the generic one of its 11th edition faction page (Wahapedia). */
export const DETACHMENT: Record<PlayerId, string> = {
  marines: 'Gladius Task Force',
  orks: 'War Horde',
  tyranids: 'Invasion Fleet',
  necrons: 'Awakened Dynasty',
  aeldari: 'Warhost',
  adeptus_mechanicus: 'Rad-Zone Corps',
  adeptus_custodes: 'Guardians of the Throne',
  chaos_space_marines: 'Veterans of the Long War',
  tau_empire: 'Kauyon',
}

export const FACTION_STRATAGEMS: StratagemInfo[] = [
  {
    id: 'stormOfDevastation', faction: 'marines', name: tr('Devastating Storm'), nameEn: 'Storm of Devastation', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: until the end of the phase its ranged weapons ignore cover (Ignores Cover).'),
    when: tr('When the target sits in ruins or a crater: cover makes your shooting skill 1 worse.'),
  },
  {
    id: 'closeRangeDakka', faction: 'orks', name: tr('Close-range Dakka'), nameEn: 'Close-Range Dakka', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: until the end of the phase its ranged weapons get Rapid Fire 1 (or +1 to what they have) — an extra attack at half range.'),
    when: tr('When a big unit of Boyz stands at half range of its guns from the target.'),
  },
  {
    id: 'fungusFuelInjection', faction: 'orks', name: tr('Fungus Fuel'), nameEn: 'Fungus-Fuel Injection', cost: 1, phases: ['movement'], buff: 'phase',
    text: tr('A vehicle or mounted unit (VEHICLE, MOUNTED) that has not moved yet: +2″ to movement in this phase.'),
    when: tr('When a Deff Dread is a couple of inches short of an objective or charge range.'),
    requires: { any: [['VEHICLE'], ['MOUNTED']], label: tr('vehicle or mounted unit (VEHICLE, MOUNTED)') },
  },
  {
    id: 'hitEmHarder', faction: 'orks', name: tr('Hit ’Em Harder!'), nameEn: "Hit 'Em Harder", cost: 1, phases: ['fight'], turn: 'either', buff: 'phase',
    text: tr('A unit that is about to fight: its melee weapons get Lethal Hits — a 6 to hit wounds at once.'),
    when: tr('Against tough targets (vehicles, monsters, heavy infantry) where ordinary wounds go badly.'),
  },
  {
    id: 'adrenalSurge', faction: 'tyranids', name: tr('Adrenal Surge'), nameEn: 'Adrenal Surge', cost: 2, phases: ['fight'], buff: 'phase',
    text: tr('In your Fight phase a unit that has not fought yet: until the end of the phase a hit on 5+ counts as critical (Sustained and Lethal Hits trigger more often). Here — one unit at a time.'),
    when: tr('For a unit with Sustained or Lethal Hits that is about to strike an important target.'),
  },
  {
    id: 'suddenStorm', faction: 'necrons', name: tr('Sudden Storm Protocol'), nameEn: 'Protocol of the Sudden Storm', cost: 1, phases: ['movement'], buff: 'turn',
    text: tr('Until the end of the turn the unit’s ranged weapons get Assault: after an Advance it still shoots with all its weapons.'),
    when: tr('When you need to take an objective quickly without losing your shooting.'),
  },
  {
    id: 'conqueringTyrant', faction: 'necrons', name: tr('Conqueror Tyrant Protocol'), nameEn: 'Protocol of the Conquering Tyrant', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: against targets at half weapon range — re-roll hit rolls of 1, and if the unit is led by a character — re-roll any misses.'),
    when: tr('When a unit with a character shoots at a close target.'),
  },
  {
    id: 'hungryVoid', faction: 'necrons', name: tr('Hungry Void Protocol'), nameEn: 'Protocol of the Hungry Void', cost: 1, phases: ['fight'], turn: 'either', buff: 'phase',
    text: tr('A unit that has not fought yet: +1 to the Strength of its melee weapons, and if the unit is led by a character — another +1 to armour penetration (AP).'),
    when: tr('When Strength is not enough to wound the target on 3+ or 2+ (for example against Toughness 5 and higher).'),
  },
  {
    id: 'blitzingFirepower', faction: 'aeldari', name: tr('Lightning Fire'), nameEn: 'Blitzing Firepower', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: against targets within 12″ its ranged weapons get Sustained Hits 1 (those that already have it — critical on 5+).'),
    when: tr('When a unit with many shots stands within 12″ of the target.'),
  },
  {
    id: 'feignedRetreat', faction: 'aeldari', name: tr('Feigned Retreat'), nameEn: 'Feigned Retreat', cost: 1, phases: ['movement'], buff: 'turn',
    text: tr('Right after a Fall Back: until the end of the turn the unit can shoot and declare a charge as if it had not fallen back.'),
    when: tr('When a unit is locked in melee but its fire is needed: step back and shoot at once.'),
  },
  {
    id: 'lethalDosage', faction: 'adeptus_mechanicus', name: tr('Deadly Dose'), nameEn: 'Lethal Dosage', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: until the end of the phase its ranged weapons get Lethal Hits — a 6 to hit wounds at once.'),
    when: tr('Against vehicles and monsters: sixes go through without a wound roll where 5+ or 6+ is usually needed.'),
  },
  {
    id: 'aggressorImperative', faction: 'adeptus_mechanicus', name: tr('Aggressor Imperative'), nameEn: 'Aggressor Imperative', cost: 1, phases: ['movement'],
    text: tr('A Skitarii unit that has not moved yet: an Advance without a roll — straight +6″.'),
    when: tr('When you must reliably reach an objective or cover instead of hoping for the dice.'),
    requires: { any: [['SKITARII']], label: tr('Skitarii unit (SKITARII)') },
  },
  {
    id: 'extinctionOrder', faction: 'adeptus_mechanicus', name: tr('Order of Eradication'), nameEn: 'Extinction Order', cost: 1, phases: ['command'],
    text: tr('The Tech-Priest picks an objective on the field within 24″: each enemy unit on that objective rolls a D6 — on a 4+ it takes a mortal wound and takes a Battle-shock test.'),
    when: tr('When an enemy stands on an objective: shock zeroes its OC and the objective is easier to take.'),
    requires: { any: [['TECH-PRIEST']], label: tr('Tech-Priest (TECH-PRIEST)') },
  },
]
for (const x of FACTION_STRATAGEMS) STRATAGEMS[x.id] = x

/** Adeptus Custodes: Guardians of the Throne Stratagems, the Martial Ka'tah stances and the Venatari's mine. */
export const CUSTODES_STRATAGEMS: StratagemInfo[] = [
  {
    id: 'primeTarget', faction: 'adeptus_custodes', name: tr('Prime Target'), nameEn: 'Prime Target', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: its ranged attacks re-roll one failed hit roll and one failed wound roll.'),
    when: tr('Before a volley of a few strong shots (a melta spear, a dreadspear): one missed shot is a big loss.'),
    requires: { any: [['ADEPTUS CUSTODES']], label: tr('Adeptus Custodes unit') },
  },
  {
    id: 'unlimitedEndurance', faction: 'adeptus_custodes', name: tr('Unlimited Endurance'), nameEn: 'Unlimited Endurance', cost: 1, phases: ['movement'], buff: 'turn',
    text: tr('A unit that has just advanced: until the end of the turn its ranged weapons have Assault, and it can still charge.'),
    when: tr('When an Advance brings the unit within charge range: it advances and still charges this turn.'),
    requires: { any: [['ADEPTUS CUSTODES']], label: tr('Adeptus Custodes unit') },
  },
  {
    id: 'superhumanFocus', faction: 'adeptus_custodes', name: tr('Superhuman Focus'), nameEn: 'Superhuman Focus', cost: 1, phases: ['command', 'movement', 'shooting', 'charge', 'fight'],
    text: tr('A unit that has used its ka’tah becomes readied again (once per battle round per unit).'),
    when: tr('When the unit needs a second ka’tah this round: Salvus in the shooting and Rendax or Kaptaris in the fight.'),
    requires: { any: [['ADEPTUS CUSTODES']], label: tr('Adeptus Custodes unit') },
  },
  {
    id: 'salvus', faction: 'adeptus_custodes', free: 'katah', name: tr('Salvus'), nameEn: 'Salvus', cost: 0, phases: ['shooting'], buff: 'phase',
    text: tr('Ka’tah: when the unit shoots, penalties to its BS, hit rolls and wound rolls are ignored (cover, “damaged”, −1 to hit).'),
    when: tr('When the target is in cover or a penalty to hit applies: the shots hit as if nothing was in the way.'),
  },
  {
    id: 'dacatarai', faction: 'adeptus_custodes', free: 'katah', name: tr('Dacatarai'), nameEn: 'Dacatarai', cost: 0, phases: ['fight'], turn: 'either', buff: 'phase',
    text: tr('Ka’tah: in this Fight phase the unit’s melee attacks re-roll hit rolls of 1 against non-MONSTER/VEHICLE targets.'),
    when: tr('Before fighting infantry: every 1 to hit is rolled again.'),
  },
  {
    id: 'rendax', faction: 'adeptus_custodes', free: 'katah', name: tr('Rendax'), nameEn: 'Rendax', cost: 0, phases: ['fight'], turn: 'either', buff: 'phase',
    text: tr('Ka’tah: in this Fight phase the unit’s melee attacks have Lethal Hits against MONSTER/VEHICLE targets.'),
    when: tr('Before fighting a vehicle or monster with high Toughness: every 6 to hit wounds automatically.'),
  },
  {
    id: 'cascadeMine', faction: 'adeptus_custodes', free: 'ability', name: tr('Neutronium Cascade Mine'), nameEn: 'Neutronium Cascade Mine', cost: 0, phases: ['command', 'movement', 'shooting', 'charge', 'fight'],
    text: tr('Once per battle: an enemy unit within 3″ — on a D6 of 2+ it suffers D3 mortal wounds (2D3 against a vehicle or monster).'),
    when: tr('When the Venatari stand next to a vehicle or monster: on average 4 mortal wounds that ignore saves.'),
    requires: { any: [['VENATARI']], label: tr('Venatari') },
  },
]
for (const x of CUSTODES_STRATAGEMS) STRATAGEMS[x.id] = x

/** Chaos Space Marines: Veterans of the Long War Stratagems, the Dark Pacts, Daemonic Ordnance and Focus of Hatred. */
export const CHAOS_STRATAGEMS: StratagemInfo[] = [
  {
    id: 'letTheGalaxyBurn', faction: 'chaos_space_marines', name: tr('Let the Galaxy Burn'), nameEn: 'Let the Galaxy Burn', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('A unit that has not shot yet: until the end of the phase its ranged weapons ignore cover, and its Torrent weapons make 6 attacks.'),
    when: tr('When the target sits in cover, or the unit has flamers.'),
    requires: { any: [['HERETIC ASTARTES']], label: tr('Heretic Astartes unit') },
  },
  {
    id: 'blackCrusade', faction: 'chaos_space_marines', name: tr('Black Crusade'), nameEn: 'Black Crusade', cost: 1, phases: ['movement'], buff: 'turn',
    text: tr('Infantry: until the end of the turn the unit can shoot after an Advance or a Fall Back, and its bolt pistols, boltguns and combi-bolters have Devastating Wounds.'),
    when: tr('When Legionaries must run to an objective and still shoot, or leave a melee and shoot.'),
    requires: { any: [['INFANTRY', 'HERETIC ASTARTES']], label: tr('Heretic Astartes INFANTRY') },
  },
  {
    id: 'pactLethal', faction: 'chaos_space_marines', free: 'pact', name: tr('Dark Pact: Lethal Hits'), nameEn: 'Dark Pact (Lethal Hits)', cost: 0, phases: ['shooting', 'fight'], turn: 'either', buff: 'phase',
    text: tr('Dark Pact: a Leadership test (a fail = D3 mortal wounds to the unit), then until the end of the phase its weapons have Lethal Hits.'),
    when: tr('Against tough targets that the weapons wound only on 5+ or 6+: every 6 to hit wounds automatically.'),
  },
  {
    id: 'pactSustained', faction: 'chaos_space_marines', free: 'pact', name: tr('Dark Pact: Sustained Hits'), nameEn: 'Dark Pact (Sustained Hits)', cost: 0, phases: ['shooting', 'fight'], turn: 'either', buff: 'phase',
    text: tr('Dark Pact: a Leadership test (a fail = D3 mortal wounds to the unit), then until the end of the phase its weapons have Sustained Hits 1.'),
    when: tr('Against infantry the weapons wound easily: every 6 to hit is one more hit.'),
  },
  {
    id: 'daemonicOrdnance', faction: 'chaos_space_marines', free: 'ability', name: tr('Daemonic Ordnance'), nameEn: 'Daemonic Ordnance', cost: 0, phases: ['shooting'], buff: 'phase',
    text: tr('Before the Forgefiend shoots: until the end of the phase its ranged weapons have Devastating Wounds and Hazardous.'),
    when: tr('Against vehicles and elite infantry: each 6 to wound is mortal wounds, at the risk of a hazard roll per gun.'),
    requires: { any: [['FORGEFIEND']], label: tr('Forgefiend') },
  },
  {
    id: 'focusOfHatred', faction: 'chaos_space_marines', free: 'ability', name: tr('Focus of Hatred'), nameEn: 'Focus of Hatred', cost: 0, phases: ['command'],
    text: tr('Pick another enemy unit as the focus of hatred: until your next Command phase your Heretic Astartes re-roll hit rolls against it.'),
    when: tr('When the unit you will attack most this turn is not the toughest one.'),
  },
]
for (const x of CHAOS_STRATAGEMS) STRATAGEMS[x.id] = x

/** T'au Empire: Kauyon Stratagems, the For the Greater Good buttons (free) and Nova Charge (free, once per battle). */
export const TAU_STRATAGEMS: StratagemInfo[] = [
  {
    id: 'temptingTrap', faction: 'tau_empire', name: tr('A Tempting Trap'), nameEn: 'A Tempting Trap', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('From the third battle round, a unit that has not shot yet: until the end of the phase +1 to wound against enemy units within range of your Trap objective (chosen the first time, not in the opponent’s deployment zone).'),
    when: tr('When the enemy has come to the objective you were waiting at.'),
    requires: { any: [['T’AU EMPIRE']], label: tr('T’au Empire unit') },
  },
  {
    id: 'pointBlankAmbush', faction: 'tau_empire', name: tr('Point-Blank Ambush'), nameEn: 'Point-Blank Ambush', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('From the third battle round, a unit that has not shot yet: until the end of the phase its ranged attacks against enemy units within 9″ have AP 1 better.'),
    when: tr('When the enemy is close and your guns lack AP: pulse rifles against marines.'),
    requires: { any: [['T’AU EMPIRE']], label: tr('T’au Empire unit') },
  },
  {
    id: 'coordinateToEngage', faction: 'tau_empire', name: tr('Coordinate to Engage'), nameEn: 'Coordinate to Engage', cost: 1, phases: ['shooting'], buff: 'phase',
    text: tr('An Observer unit: until the end of the phase its own attacks against its Spotted unit have BS 1 better and, if it is a MARKERLIGHT unit, Ignores Cover.'),
    when: tr('When the Observer itself has good guns (Stealth Battlesuits, Strike Team).'),
  },
  {
    id: 'spotTarget', faction: 'tau_empire', free: 'ability', name: tr('Spot a target'), nameEn: 'For the Greater Good (Observer)', cost: 0, phases: ['shooting'],
    text: tr('For the Greater Good: the unit becomes an Observer and marks this visible enemy unit as Spotted until the end of the phase (instead of its earlier target). Your other units shoot at it with BS 1 better, and with Ignores Cover after a MARKERLIGHT Observer.'),
    when: tr('Mark the enemy most of your guns will shoot at this phase. A unit that is not an Observer yet gets one button: the game picks the toughest enemy it sees; then it can pick another.'),
  },
  {
    id: 'stopObserving', faction: 'tau_empire', free: 'ability', name: tr('Stop observing'), nameEn: 'For the Greater Good (no Observer)', cost: 0, phases: ['shooting'],
    text: tr('The unit stops being an Observer: its Spotted unit loses the mark, and the unit itself can be Guided again.'),
    when: tr('When this unit should rather shoot with the bonus at a target spotted by another unit.'),
  },
  {
    id: 'novaCharge', faction: 'tau_empire', free: 'ability', name: tr('Nova Charge'), nameEn: 'Nova Charge', cost: 0, phases: ['shooting'], buff: 'phase',
    text: tr('Once per battle, before the Riptide shoots: until the end of the phase its main gun has Devastating Wounds.'),
    when: tr('Against vehicles and elite infantry: each 6 to wound is mortal wounds.'),
    requires: { any: [['RIPTIDE']], label: tr('Riptide') },
  },
]
for (const x of TAU_STRATAGEMS) STRATAGEMS[x.id] = x

/** Stratagems of the same detachments that are not playable yet: they are used in the opponent's turn or need rules the
 * game does not have. Listed on the army screen so the player knows what the full detachment has. */
export interface LaterStratagem { faction: PlayerId; name: string; nameEn: string; cost: number; why: string }
export const LATER_STRATAGEMS: LaterStratagem[] = [
  { faction: 'marines', name: tr('Might of the Angels'), nameEn: 'Might of Angels', cost: 1, why: tr('needs the Lance rule') },
  { faction: 'marines', name: tr('Adaptive Strategy|stratagem'), nameEn: 'Adaptive Strategy', cost: 1, why: tr('will appear later') },
  { faction: 'marines', name: tr('Counter-tactics'), nameEn: 'Responsive Tactics', cost: 1, why: tr('needs movement in the opponent’s turn') },
  { faction: 'orks', name: tr('Knock Some Sense'), nameEn: "Breakin' Heads", cost: 1, why: tr('will appear later') },
  { faction: 'orks', name: tr('Mow Them Down!'), nameEn: "Mow 'Em Down", cost: 1, why: tr('only non-WALKER vehicles, the Orks have none here') },
  { faction: 'tyranids', name: tr('Overwhelm'), nameEn: 'Overrun', cost: 1, why: tr('needs a consolidation choice after combat') },
  { faction: 'tyranids', name: tr('Predatory Imperative'), nameEn: 'Predatory Imperative', cost: 1, why: tr('needs hyper-adaptations') },
  { faction: 'tyranids', name: tr('Endless Swarm'), nameEn: 'Endless Swarm', cost: 1, why: tr('needs models returning to the field') },
  { faction: 'necrons', name: tr('Eternal Return Protocol'), nameEn: 'Protocol of the Eternal Revenant', cost: 1, why: tr('triggers at the moment of death') },
  { faction: 'necrons', name: tr('Vengeful Stars Protocol'), nameEn: 'Protocol of the Vengeful Stars', cost: 2, why: tr('needs shooting in the opponent’s turn') },
  { faction: 'aeldari', name: tr('Celestial Refuge'), nameEn: 'Skyborne Sanctuary', cost: 1, why: tr('needs a transport') },
  { faction: 'aeldari', name: tr('Shoot and Scoot'), nameEn: 'Fire and Fade', cost: 1, why: tr('needs movement after shooting') },
  { faction: 'aeldari', name: tr('Webway Tunnel'), nameEn: 'Webway Tunnel', cost: 1, why: tr('in the opponent’s turn, needs reserves') },
  { faction: 'adeptus_mechanicus', name: tr('Pre-set Purge'), nameEn: 'Pre-Calibrated Purge Solution', cost: 1, why: tr('will appear later') },
  { faction: 'adeptus_custodes', name: tr('Shield of Honour'), nameEn: 'Shield of Honour', cost: 1, why: tr('needs the choice of targets of each enemy model') },
  { faction: 'adeptus_custodes', name: tr('Swift as the Eagle'), nameEn: 'Swift as the Eagle', cost: 1, why: tr('needs movement in the opponent’s turn') },
  { faction: 'chaos_space_marines', name: tr('Endless Ire'), nameEn: 'Endless Ire', cost: 2, why: tr('the focus of hatred can be changed in your Command phase') },
  { faction: 'chaos_space_marines', name: tr('Bringers of Despair'), nameEn: 'Bringers of Despair', cost: 1, why: tr('will appear later') },
  { faction: 'chaos_space_marines', name: tr('Millennia of Experience'), nameEn: 'Millennia of Experience', cost: 1, why: tr('needs movement in the opponent’s turn') },
  { faction: 'tau_empire', name: tr('Combat Embarkation'), nameEn: 'Combat Embarkation', cost: 1, why: tr('needs a reaction to an enemy charge') },
  { faction: 'tau_empire', name: tr('Photon Grenades'), nameEn: 'Photon Grenades', cost: 1, why: tr('needs a reaction to an enemy charge') },
  { faction: 'tau_empire', name: tr('Wall of Mirrors'), nameEn: 'Wall of Mirrors', cost: 1, why: tr('needs an action at the end of the opponent’s Fight phase') },
]

// ---------------------------------------------------------------- reactions (core, 11th edition)

export const REACTION_STRATAGEMS: StratagemInfo[] = [
  {
    id: 'fireOverwatch', name: tr('Fire Overwatch'), nameEn: 'Fire Overwatch', cost: 1, phases: ['movement'], turn: 'opponent', window: 'beforeShooting',
    text: tr('At the end of the opponent’s Movement phase your unit that is not in engagement range shoots at a visible enemy within 24″ — hits only on a “6” (Snap Shooting), no re-rolls.'),
    when: tr('When a unit has many shots or a Torrent weapon (flamers hit automatically), and the enemy has come close.'),
  },
  {
    id: 'smokescreen', name: tr('Smokescreen'), nameEn: 'Smokescreen', cost: 1, phases: ['movement'], turn: 'opponent', window: 'beforeShooting', buff: 'turn',
    text: tr('At the start of the opponent’s Shooting phase your unit with the SMOKE keyword gets the Benefit of Cover until the end of the phase.'),
    when: tr('When this unit is under heavy fire: cover makes the enemy’s skill 1 worse.'),
    requires: { any: [['SMOKE']], label: tr('unit with the SMOKE keyword') },
  },
  {
    id: 'heroicIntervention', name: tr('Heroic Intervention'), nameEn: 'Heroic Intervention (Leap to Defend)', cost: 1, phases: ['charge'], turn: 'opponent', window: 'afterCharges',
    text: tr('At the end of the opponent’s Charge phase your unit that is not in engagement range, within 12″ of an enemy that charged in this phase, rolls 2D6 and charges into combat with it (without Fights First). A vehicle can only if it is a character or a walker.'),
    when: tr('When a strong melee unit is nearby and the enemy has just charged into your shooters: help them in combat.'),
  },
  {
    id: 'epicChallenge', name: tr('Epic Challenge'), nameEn: 'Epic Challenge', cost: 1, phases: ['fight'], turn: 'either', buff: 'phase',
    text: tr('A character unit that is about to fight: until the end of the phase its melee attacks get Precision — wounds can be allocated to the enemy character.'),
    when: tr('When the enemy unit has a character (leader) that needs to be picked off.'),
    requires: { any: [['CHARACTER']], label: tr('character (CHARACTER)') },
  },
]
for (const x of REACTION_STRATAGEMS) STRATAGEMS[x.id] = x

// ---------------------------------------------------------------- army (detachment) reactions

/** Used when an enemy unit has selected one of your units as the target of its attacks, before any dice (`onTargeted`),
 * or after its attacks destroyed models of your unit (`afterAttacks`). The unit is the one the window is about. */
export const FACTION_REACTIONS: StratagemInfo[] = [
  {
    id: 'armourOfContempt', faction: 'marines', name: tr('Armour of Contempt'), nameEn: 'Armour of Contempt', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('When an enemy unit has picked your unit as a target (in the opponent’s shooting or in combat): the AP of its attacks against you is 1 worse until it finishes attacking.'),
    when: tr('Against weapons with AP −1…−2 on well-armoured infantry: the 3+ save works again.'),
  },
  {
    id: 'aWorthyDeath', faction: 'marines', name: tr('Honourable Death'), nameEn: 'A Worthy Death', cost: 1, phases: ['fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('In combat, when the enemy has picked your unit that has not fought yet: each model killed on a 4+ manages to strike. Here — right after the enemy’s attack, against that enemy (on the tabletop — together with its unit later in the phase).'),
    when: tr('When a strong enemy strikes the unit and your models have dangerous melee weapons.'),
  },
  {
    id: 'orksNeverBeaten', faction: 'orks', name: tr('Orks Is Never Beaten'), nameEn: 'Orks Is Never Beaten', cost: 1, phases: ['fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('In combat, when the enemy has picked your unit (except TITANIC) that has not fought yet: each model killed on a 4+ (on a 3+ if the unit is enraged by WAAAGH!) manages to strike. Here — right after the enemy’s attack, against that enemy.'),
    when: tr('When a big unit of Boyz is about to lose many models in melee.'),
  },
  {
    id: 'rapidRegeneration', faction: 'tyranids', name: tr('Rapid Regeneration'), nameEn: 'Rapid Regeneration', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('When the enemy has picked your unit (in the opponent’s shooting or in combat): until the end of the phase the models have Feel No Pain 6+ (5+ in Synapse range) — each lost wound can be cancelled by a roll.'),
    when: tr('When a lot of damage is flying at a big monster: 5+ in Synapse saves a third of the wounds.'),
  },
  {
    id: 'deathFrenzy', faction: 'tyranids', name: tr('Death Throes Fury'), nameEn: 'Death Frenzy', cost: 1, phases: ['fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('In combat, when the enemy has picked your unit that has not fought yet: each model killed on a 4+ manages to strike right after the enemy’s attack.'),
    when: tr('When a strong enemy strikes a unit of gaunts or warriors, and they will not get another chance to answer.'),
  },
  {
    id: 'lightningFastReactions', faction: 'aeldari', name: tr('Lightning-fast Reactions'), nameEn: 'Lightning-Fast Reactions', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('When the enemy has picked your unit (not a WRAITH CONSTRUCT; in the opponent’s shooting or in combat): until the end of the phase −1 to hit rolls against that unit.'),
    when: tr('Against weapons that hit on 3+ or 4+: every sixth attack misses.'),
  },
  {
    id: 'balefulHalo', faction: 'adeptus_mechanicus', name: tr('Sinister Halo'), nameEn: 'Baleful Halo', cost: 2, phases: ['fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('In combat, when the enemy has picked your unit (not a VEHICLE): until the end of the phase −1 to wound rolls against it.'),
    when: tr('When strong melee that wounds on 2+ or 3+ strikes infantry.'),
  },
  {
    id: 'bulwarkImperative', faction: 'adeptus_mechanicus', name: tr('Bulwark Imperative'), nameEn: 'Bulwark Imperative', cost: 2, phases: ['shooting'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('In the opponent’s shooting, when the enemy has picked your Skitarii unit: until the end of the phase the models have a 4+ invulnerable save.'),
    when: tr('Against armour-piercing weapons (AP −2 and better): a 4+ save instead of almost none.'),
    requires: { any: [['SKITARII']], label: tr('Skitarii unit (SKITARII)') },
  },
  {
    id: 'undyingLegions', faction: 'necrons', name: tr('Immortal Legions Protocol'), nameEn: 'Protocol of the Undying Legions', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'afterAttacks',
    text: tr('After enemy attacks (in the opponent’s shooting or in combat) that killed models of your unit: the unit immediately runs reanimation protocols — heals D3 wounds (D3+1 if a character leads it) and returns models.'),
    when: tr('When a unit of warriors has lost several models: on average two models return to the line.'),
  },
]
FACTION_REACTIONS.push(
  {
    id: 'contemptuousDisregard', faction: 'chaos_space_marines', name: tr('Contemptuous Disregard'), nameEn: 'Contemptuous Disregard', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('When an enemy unit has picked your Heretic Astartes unit (not the Damned) as a target: the AP of its attacks against you is 1 worse until it finishes attacking.'),
    when: tr('Against AP −1…−2 weapons on marines: the 3+ save works again.'),
    requires: { any: [['HERETIC ASTARTES']], label: tr('Heretic Astartes unit') },
  },
  {
    id: 'inAuramiteClad', faction: 'adeptus_custodes', name: tr('In Auramite Clad'), nameEn: 'In Auramite Clad', cost: 1, phases: ['shooting', 'fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('When an enemy unit has picked your Adeptus Custodes unit (not Custodian Wardens) as a target: the AP of its attacks against you is 1 worse until it finishes attacking.'),
    when: tr('Against AP −2…−3 weapons: the Custodians’ 2+ armour saves on 4+ or 5+ instead of falling back on the invulnerable save.'),
    requires: { any: [['ADEPTUS CUSTODES']], label: tr('Adeptus Custodes unit') },
  },
  {
    id: 'kaptaris', faction: 'adeptus_custodes', free: 'katah', name: tr('Kaptaris'), nameEn: 'Kaptaris', cost: 0, phases: ['fight'], turn: 'either', window: 'onTargeted', buff: 'phase',
    text: tr('Ka’tah: in this Fight phase melee attacks against the unit get −1 to the hit roll.'),
    when: tr('When a strong enemy is about to strike the unit in melee and its readiness is not needed for Rendax or Dacatarai.'),
  },
)
for (const x of FACTION_REACTIONS) STRATAGEMS[x.id] = x

/** The other languages show their translated name with the official English one beside it; English shows only the official name. */
export const showOfficialName = locale !== 'en'

/** The cost label of a free entry: a ka'tah, a Dark Pact or a free ability (undefined for a real Stratagem). */
export const freeLabel = (info: StratagemInfo): string | undefined =>
  info.free === 'katah' ? tr('ka’tah, free') : info.free === 'pact' ? tr('Dark Pact, free') : info.free ? tr('free') : undefined
if (!showOfficialName) {
  for (const x of Object.values(STRATAGEMS)) x.name = x.nameEn
  for (const x of LATER_STRATAGEMS) x.name = x.nameEn
}

/** Reactions whose fallen models strike back right after the enemy's attacks (A Worthy Death and its cousins). */
export const LAST_STAND: StratagemId[] = ['aWorthyDeath', 'orksNeverBeaten', 'deathFrenzy']

export const STRATAGEM_IDS = Object.keys(STRATAGEMS) as StratagemId[]

/** Reactions offered in this window. */
export const reactionsIn = (window: ReactionWindow) => Object.values(STRATAGEMS).filter((x) => x.window === window).map((x) => x.id)

/** The unit carries this Stratagem's lasting effect (see `buff`). */
export const hasBuff = (u: UnitState, id: StratagemId) => !!u.phaseBuffs?.includes(id) || !!u.turnBuffs?.includes(id)
