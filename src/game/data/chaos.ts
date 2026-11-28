import type { Datasheet, ModelProfile, Weapon } from '../types'
import { times } from './vehicles'
import { tr } from '../../i18n/index'

// Chaos Space Marines (Heretic Astartes), 11th-edition datasheets as transcribed by Wahapedia (App. Chaos Space
// Marines, book 2.8.1, "October 2026", read 2026-11-28). Default loadouts only; the Legionaries carry the special
// weapons of the Combat Patrol miniatures (a heavy bolter and a meltagun per ten). See docs/chaos.md.

const plasma = (skill: number) => [
  { name: tr('Standard'), range: 12, attacks: 1, skill, s: 7, ap: -2, d: 1, keywords: { closeQuarters: true } },
  { name: tr('Supercharge'), range: 12, attacks: 1, skill, s: 8, ap: -3, d: 2, keywords: { closeQuarters: true, hazardous: true } },
]
const hadesAutocannon: Weapon = {
  id: 'hadesAutocannon', name: tr('Hades Autocannon'),
  profiles: [{ name: '', range: 36, attacks: 6, skill: 3, s: 8, ap: -1, d: 2, keywords: {} }],
}
const hadesPair = times(hadesAutocannon, 2)

export const CHAOS_WEAPONS: Record<string, Weapon> = {
  // ---- shared Heretic Astartes wargear
  csmBoltPistol: { id: 'csmBoltPistol', name: tr('Bolt Pistol|chaos'), profiles: [{ name: '', range: 12, attacks: 1, skill: 3, s: 5, ap: -1, d: 1, keywords: { closeQuarters: true } }] },
  csmBoltgun: { id: 'csmBoltgun', name: tr('Boltgun|chaos'), profiles: [{ name: '', range: 24, attacks: 2, skill: 3, s: 5, ap: -1, d: 1, keywords: {} }] },
  csmCcw: { id: 'csmCcw', name: tr('Close Combat Weapon|chaos'), profiles: [{ name: '', range: 'melee', attacks: 3, skill: 3, s: 5, ap: 0, d: 1, keywords: {} }] },
  csmChainsword: { id: 'csmChainsword', name: tr('Astartes Chainsword|chaos'), profiles: [{ name: '', range: 'melee', attacks: 4, skill: 3, s: 5, ap: -1, d: 1, keywords: {} }] },
  accursedWeapon: { id: 'accursedWeapon', name: tr('Accursed Weapon'), profiles: [{ name: '', range: 'melee', attacks: 4, skill: 3, s: 5, ap: -2, d: 1, keywords: {} }] },
  csmHeavyBolter: { id: 'csmHeavyBolter', name: tr('Heavy Bolter|chaos'), profiles: [{ name: '', range: 36, attacks: 3, skill: 4, s: 5, ap: -1, d: 2, keywords: { heavy: true, sustainedHits: 1 } }] },
  csmMeltagun: { id: 'csmMeltagun', name: tr('Meltagun'), profiles: [{ name: '', range: 12, attacks: 1, skill: 3, s: 9, ap: -4, d: 0, randomD: 'D6', keywords: { melta: 2 } }] },
  combiBolter: { id: 'combiBolter', name: tr('Combi-bolter'), profiles: [{ name: '', range: 24, attacks: 2, skill: 3, s: 5, ap: -1, d: 1, keywords: { rapidFire: 2 } }] },
  // ---- Chaos Lord
  lordPlasmaPistol: { id: 'lordPlasmaPistol', name: tr('Plasma Pistol|lord'), profiles: plasma(2) },
  daemonHammer: { id: 'daemonHammer', name: tr('Daemon Hammer'), profiles: [{ name: '', range: 'melee', attacks: 5, skill: 3, s: 8, ap: -2, d: 2, keywords: { devastatingWounds: true } }] },
  // ---- Dark Apostle and Dark Disciples
  accursedCrozius: { id: 'accursedCrozius', name: tr('Accursed Crozius'), profiles: [{ name: '', range: 'melee', attacks: 5, skill: 2, s: 6, ap: -1, d: 2, keywords: {} }] },
  discipleCcw: { id: 'discipleCcw', name: tr('Close Combat Weapon|disciple'), profiles: [{ name: '', range: 'melee', attacks: 1, skill: 4, s: 3, ap: 0, d: 1, keywords: {} }] },
  // ---- Master of Possession
  riteOfPossession: {
    id: 'riteOfPossession', name: tr('Rite of Possession'),
    profiles: [{ name: '', range: 18, attacks: 2, skill: 3, s: 4, ap: -3, d: 2, keywords: { closeQuarters: true, precision: true, psychic: true, anti: { keyword: 'PSYKER', roll: 2 } } }],
  },
  staffOfPossession: {
    id: 'staffOfPossession', name: tr('Staff of Possession'),
    profiles: [{ name: '', range: 'melee', attacks: 4, skill: 3, s: 6, ap: -1, d: 0, randomD: 'D3', keywords: { psychic: true, anti: { keyword: 'PSYKER', roll: 2 } } }],
  },
  // ---- Cultist Mob
  autopistol: { id: 'autopistol', name: tr('Autopistol'), profiles: [{ name: '', range: 12, attacks: 1, skill: 4, s: 3, ap: 0, d: 1, keywords: { closeQuarters: true } }] },
  brutalAssaultWeapon: { id: 'brutalAssaultWeapon', name: tr('Brutal Assault Weapon'), profiles: [{ name: '', range: 'melee', attacks: 2, skill: 4, s: 3, ap: 0, d: 1, keywords: {} }] },
  // ---- Possessed
  hideousMutations: { id: 'hideousMutations', name: tr('Hideous Mutations'), profiles: [{ name: '', range: 'melee', attacks: 4, skill: 3, s: 6, ap: -1, d: 2, keywords: {} }] },
  // ---- Havocs
  csmFlamer: { id: 'csmFlamer', name: tr('Flamer|chaos'), profiles: [{ name: '', range: 12, attacks: 0, randomA: 'D6', skill: null, s: 4, ap: 0, d: 1, keywords: { torrent: true, ignoresCover: true } }] },
  havocAutocannon: { id: 'havocAutocannon', name: tr('Havoc Autocannon'), profiles: [{ name: '', range: 48, attacks: 2, skill: 3, s: 9, ap: -1, d: 3, keywords: {} }] },
  havocLascannon: { id: 'havocLascannon', name: tr('Havoc Lascannon'), profiles: [{ name: '', range: 48, attacks: 1, skill: 3, s: 12, ap: -3, d: 1, randomD: 'D6', keywords: {} }] },
  // ---- Helbrute
  helbruteMissiles: {
    id: 'helbruteMissiles', name: tr('Missile Launcher|helbrute'),
    profiles: [
      { name: tr('Frag'), range: 48, attacks: 0, randomA: 'D6', skill: 3, s: 4, ap: 0, d: 1, keywords: { blast: 1 } },
      { name: tr('Krak'), range: 48, attacks: 1, skill: 3, s: 9, ap: -2, d: 0, randomD: 'D6', keywords: {} },
    ],
  },
  multiMelta: { id: 'multiMelta', name: tr('Multi-melta'), profiles: [{ name: '', range: 18, attacks: 2, skill: 3, s: 9, ap: -4, d: 0, randomD: 'D6', keywords: { melta: 2 } }] },
  helbruteCcw: { id: 'helbruteCcw', name: tr('Close Combat Weapon|helbrute'), profiles: [{ name: '', range: 'melee', attacks: 5, skill: 3, s: 6, ap: 0, d: 1, keywords: {} }] },
  // ---- Forgefiend
  hadesAutocannon,
  [hadesPair.id]: hadesPair,
  forgefiendJaws: { id: 'forgefiendJaws', name: tr('Forgefiend Jaws'), profiles: [{ name: '', range: 'melee', attacks: 5, skill: 3, s: 7, ap: 0, d: 2, keywords: {} }] },
  // ---- Chaos Rhino
  chaosTracks: { id: 'chaosTracks', name: tr('Armoured Tracks|chaos'), profiles: [{ name: '', range: 'melee', attacks: 3, skill: 4, s: 6, ap: 0, d: 1, keywords: {} }] },
}

const marine = { m: 6, t: 5, sv: 3, ld: 6 }

export const CHAOS_PROFILES: Record<string, ModelProfile> = {
  chaosLord: { id: 'chaosLord', name: tr('Chaos Lord'), ...marine, w: 5, oc: 1, invuln: 4, baseMm: 40, character: true, weapons: ['lordPlasmaPistol', 'daemonHammer'] },
  darkApostle: { id: 'darkApostle', name: tr('Dark Apostle'), ...marine, w: 4, ld: 5, oc: 1, baseMm: 40, character: true, weapons: ['csmBoltPistol', 'accursedCrozius'] },
  darkDisciple: { id: 'darkDisciple', name: tr('Dark Disciple'), m: 6, t: 5, sv: 6, w: 1, ld: 7, oc: 1, invuln: 4, baseMm: 25, weapons: ['discipleCcw'] },
  masterOfPossession: { id: 'masterOfPossession', name: tr('Master of Possession'), ...marine, m: 8, w: 4, oc: 1, invuln: 5, baseMm: 40, character: true, weapons: ['csmBoltPistol', 'riteOfPossession', 'staffOfPossession'] },
  aspiringChampion: { id: 'aspiringChampion', name: tr('Aspiring Champion'), ...marine, w: 2, oc: 2, baseMm: 32, weapons: ['csmBoltPistol', 'csmBoltgun', 'csmChainsword'] },
  legionary: { id: 'legionary', name: tr('Legionary'), ...marine, w: 2, oc: 2, baseMm: 32, weapons: ['csmBoltPistol', 'csmBoltgun', 'csmCcw'] },
  legionaryHeavyBolter: { id: 'legionaryHeavyBolter', name: tr('Legionary with heavy bolter'), ...marine, w: 2, oc: 2, baseMm: 32, weapons: ['csmBoltPistol', 'csmHeavyBolter', 'csmCcw'] },
  legionaryMelta: { id: 'legionaryMelta', name: tr('Legionary with meltagun'), ...marine, w: 2, oc: 2, baseMm: 32, weapons: ['csmBoltPistol', 'csmMeltagun', 'csmCcw'] },
  chosen: { id: 'chosen', name: tr('Chosen'), ...marine, w: 3, oc: 1, baseMm: 32, weapons: ['csmBoltPistol', 'csmBoltgun', 'accursedWeapon'] },
  cultist: { id: 'cultist', name: tr('Chaos Cultist'), m: 6, t: 3, sv: 6, w: 1, ld: 7, oc: 1, baseMm: 25, weapons: ['autopistol', 'brutalAssaultWeapon'] },
  possessed: { id: 'possessed', name: tr('Possessed'), ...marine, m: 9, t: 6, w: 3, oc: 1, invuln: 5, baseMm: 40, weapons: ['hideousMutations'] },
  chaosTerminator: { id: 'chaosTerminator', name: tr('Chaos Terminator'), m: 5, t: 6, sv: 2, w: 3, ld: 6, oc: 1, invuln: 4, baseMm: 40, weapons: ['combiBolter', 'accursedWeapon'] },
  havocChampion: { id: 'havocChampion', name: tr('Havoc Champion'), ...marine, m: 5, w: 3, oc: 1, baseMm: 40, weapons: ['csmFlamer', 'csmChainsword'] },
  havocAutocannon: { id: 'havocAutocannon', name: tr('Havoc with autocannon'), ...marine, m: 5, w: 3, oc: 1, baseMm: 40, weapons: ['havocAutocannon', 'csmCcw'] },
  havocLascannon: { id: 'havocLascannon', name: tr('Havoc with lascannon'), ...marine, m: 5, w: 3, oc: 1, baseMm: 40, weapons: ['havocLascannon', 'csmCcw'] },
  helbrute: { id: 'helbrute', name: tr('Helbrute'), m: 6, t: 9, sv: 2, w: 8, ld: 6, oc: 3, baseMm: 60, weapons: ['helbruteMissiles', 'multiMelta', 'helbruteCcw'] },
  forgefiend: { id: 'forgefiend', name: tr('Forgefiend'), m: 8, t: 10, sv: 3, w: 12, ld: 6, oc: 3, invuln: 5, baseMm: 105, weapons: [hadesPair.id, 'forgefiendJaws'] },
  chaosRhino: { id: 'chaosRhino', name: tr('Chaos Rhino'), m: 12, t: 9, sv: 3, w: 10, ld: 6, oc: 2, baseMm: 100, weapons: ['combiBolter', 'chaosTracks'] },
}

const HERETIC = ['CHAOS', 'HERETIC ASTARTES']

export const CHAOS_DATASHEETS: Record<string, Datasheet> = {
  chaosLord: {
    id: 'chaosLord', name: tr('Chaos Lord|army'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'CHARACTER', 'GRENADES', 'CHAOS LORD', ...HERETIC],
    abilities: ['darkPacts', 'lordOfChaos', 'chanceForGlory'],
    leads: ['legionaries', 'chosen'],
    description: tr('Warband leader: a daemon hammer with Devastating Wounds and a 4+ invulnerable save; once per battle round a Stratagem on his unit costs 1 CP less.'),
  },
  darkApostle: {
    id: 'darkApostle', name: tr('Dark Apostle|army'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'CHARACTER', 'GRENADES', 'DARK APOSTLE', ...HERETIC],
    abilities: ['darkPacts', 'darkZealotry', 'demagogue', 'malignSacrifice'],
    leads: ['legionaries', 'chosen', 'cultistMob'],
    description: tr('Preacher with two disciples: the unit he leads gets +1 to wound in melee.'),
  },
  masterOfPossession: {
    id: 'masterOfPossession', name: tr('Master of Possession|army'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'CHARACTER', 'PSYKER', 'MASTER OF POSSESSION', ...HERETIC],
    abilities: ['darkPacts', 'daemonkin', 'sacrificialDagger'],
    leads: ['legionaries', 'chosen', 'possessed'],
    description: tr('Psyker of the daemon-bound: a precise psychic witchfire, and the unit he leads gets +1 to its Advance and charge rolls.'),
  },
  legionaries: {
    id: 'legionaries', name: tr('Legionaries'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'BATTLELINE', 'GRENADES', 'LEGIONARIES', ...HERETIC],
    abilities: ['darkPacts', 'veteransLongWar'],
    description: tr('Line Chaos Space Marines: boltguns, a heavy bolter and a meltagun; in melee they re-roll wound rolls of 1 (all failed ones against an enemy on an objective).'),
  },
  chosen: {
    id: 'chosen', name: tr('Chosen'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'GRENADES', 'CHOSEN', ...HERETIC],
    abilities: ['darkPacts', 'chosenMarauders'],
    description: tr('Veterans with accursed weapons: they shoot and charge even after an Advance or a Fall Back.'),
  },
  cultistMob: {
    id: 'cultistMob', name: tr('Cultist Mob'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'BATTLELINE', 'GRENADES', 'DAMNED', 'CULTIST MOB', ...HERETIC],
    abilities: ['forTheDarkGods'],
    description: tr('Cheap fanatics (no Dark Pacts): bodies for objectives, and an objective they hold stays yours after they leave.'),
  },
  possessed: {
    id: 'possessed', name: tr('Possessed'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'DAEMON', 'POSSESSED', ...HERETIC],
    abilities: ['darkPacts', 'unholyBloodshed'],
    description: tr('Daemon-ridden marines: M9″, T6, 5+ invulnerable save, only melee; once per battle a Dark Pact gives them Devastating Wounds.'),
  },
  chaosTerminators: {
    id: 'chaosTerminators', name: tr('Chaos Terminator Squad'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'TERMINATOR', 'CHAOS TERMINATOR SQUAD', ...HERETIC],
    abilities: ['darkPacts', 'deepStrike', 'despoilers'],
    description: tr('Heavy veterans: 2+ save, 4+ invulnerable save, Deep Strike; after a Dark Pact they re-roll hit rolls.'),
  },
  havocs: {
    id: 'havocs', name: tr('Havocs'), faction: 'chaos_space_marines',
    keywords: ['INFANTRY', 'HAVOCS', ...HERETIC],
    abilities: ['darkPacts', 'stabilisationTalons'],
    description: tr('Heavy weapons team: two autocannons and two lascannons at 48″; penalties to their hit rolls are ignored.'),
  },
  helbrute: {
    id: 'helbrute', name: tr('Helbrute'), faction: 'chaos_space_marines',
    keywords: ['VEHICLE', 'WALKER', 'HELBRUTE', ...HERETIC],
    abilities: ['darkPacts', 'darkAscension', 'deadlyDemise1'],
    description: tr('Mad walker: a multi-melta and a missile launcher; Dark Pacts of friendly units within 6″ give both effects.'),
  },
  forgefiend: {
    id: 'forgefiend', name: tr('Forgefiend'), faction: 'chaos_space_marines',
    keywords: ['VEHICLE', 'WALKER', 'DAEMON', 'FORGEFIEND', ...HERETIC],
    abilities: ['darkPacts', 'daemonicOrdnance', 'damaged1to4', 'deadlyDemiseD3'],
    description: tr('Daemon engine: two Hades autocannons, 12 shots S8 at 36″; it can fire them with Devastating Wounds at the risk of hazards.'),
  },
  chaosRhino: {
    id: 'chaosRhino', name: tr('Chaos Rhino'), faction: 'chaos_space_marines',
    keywords: ['VEHICLE', 'DEDICATED TRANSPORT', 'FRAME', 'SMOKE', 'TRANSPORT', 'RHINO', ...HERETIC],
    abilities: ['deadlyDemiseD3', 'firingDeck'],
    description: tr('Armoured transport: carries 12 Chaos Space Marines (M12″); two passengers shoot from its Firing Deck.'),
    transport: { capacity: 12, keywords: ['INFANTRY', 'HERETIC ASTARTES'], exclude: ['TERMINATOR', 'JUMP PACK', 'POSSESSED'], label: tr('Heretic Astartes INFANTRY (no Terminators, Jump Packs or Possessed)'), firingDeck: 2 },
  },
}

export const CHAOS_ABILITY_TEXT: Record<string, string> = {
  darkPacts: tr('Dark Pacts: when the unit is selected to shoot or fight, it may make a Dark Pact (a button in the Stratagem panel): it takes a Leadership test, and on a fail suffers D3 mortal wounds; then until the end of the phase its weapons have Lethal Hits or Sustained Hits 1 (your choice).'),
  lordOfChaos: tr('Lord of Chaos: once per battle round, a Stratagem used on his unit costs 1 CP less.'),
  chanceForGlory: tr('Chance for Glory: once per battle, +1 to the Strength, Attacks, AP and Damage of his melee weapons for a Fight phase. [Not implemented yet.]'),
  darkZealotry: tr('Dark Zealotry: while the Dark Apostle leads the unit, its melee attacks get +1 to the wound roll.'),
  demagogue: tr('Demagogue: once per battle, remove Battle-shock from a friendly unit within 12″. [Not implemented yet.]'),
  malignSacrifice: tr('Malign Sacrifice: at the start of the Fight phase a Dark Disciple is sacrificed to inflict mortal wounds on an engaged enemy unit. [Not implemented yet.]'),
  daemonkin: tr('Daemonkin: while the Master of Possession leads the unit, +1 to its Advance and charge rolls.'),
  sacrificialDagger: tr('Sacrificial Dagger: once per phase his unit suffers 1 mortal wound for +1 to hit and wound with psychic attacks. [Not implemented yet.]'),
  veteransLongWar: tr('Veterans of the Long War: melee attacks re-roll wound rolls of 1; against an enemy unit within range of an objective, any failed wound roll.'),
  chosenMarauders: tr('Chosen Marauders: the unit can shoot and charge in a turn in which it Advanced or Fell Back.'),
  forTheDarkGods: tr('For the Dark Gods: at the end of your Command phase, an objective you control with this unit on it stays yours until the enemy’s level of control is higher.'),
  unholyBloodshed: tr('Unholy Bloodshed: once per battle, when the unit makes a Dark Pact, its weapons get Devastating Wounds until the end of the phase.'),
  despoilers: tr('Despoilers: after a Dark Pact the unit re-rolls its hit rolls until the end of the phase.'),
  stabilisationTalons: tr('Stabilisation Talons: penalties to the unit’s ranged hit rolls and BS are ignored.'),
  darkAscension: tr('Dark Ascension: a friendly Heretic Astartes unit within 6″ that makes a Dark Pact gets both effects (Lethal Hits and Sustained Hits 1).'),
  daemonicOrdnance: tr('Daemonic Ordnance: when the Forgefiend shoots, it may give its ranged weapons Devastating Wounds and Hazardous until the end of the phase (a button in the Stratagem panel).'),
}
