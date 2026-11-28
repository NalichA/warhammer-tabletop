import type { Datasheet, ModelProfile, Weapon } from '../types'
import { times } from './vehicles'
import { tr } from '../../i18n/index'

// Adeptus Custodes, 11th-edition datasheets as transcribed by Wahapedia (book 2.8.1, "last update October 2026", read
// 2026-11-28). The 1500-point preset is the Combat Patrol: Adeptus Custodes box of 17.10.2026 (Shield-Captain, six
// Sentinel Guard, three Venatari, Contemptor-Achillus). Default loadouts only. See docs/custodes.md.


const lastrumStormBolter: Weapon = {
  id: 'lastrumStormBolter', name: tr('Lastrum Storm Bolter'),
  profiles: [{ name: '', range: 24, attacks: 3, skill: 2, s: 5, ap: -1, d: 1, keywords: { rapidFire: 3 } }],
}
const lastrumPair = times(lastrumStormBolter, 2)

export const CUSTODES_WEAPONS: Record<string, Weapon> = {
  // ---- Shield-Captain
  pyrithiteSpearShot: {
    id: 'pyrithiteSpearShot', name: tr('Pyrithite Spear|ranged'),
    profiles: [{ name: '', range: 12, attacks: 1, skill: 2, s: 10, ap: -3, d: 2, randomD: 'D3', keywords: { assault: true, melta: 2 } }],
  },
  pyrithiteSpear: {
    id: 'pyrithiteSpear', name: tr('Pyrithite Spear'),
    profiles: [{ name: '', range: 'melee', attacks: 8, skill: 2, s: 8, ap: -2, d: 2, keywords: { cleave: 1 } }],
  },
  // ---- Sentinel Guard
  sentinelBladeShot: {
    id: 'sentinelBladeShot', name: tr('Sentinel Blade|ranged'),
    profiles: [{ name: '', range: 12, attacks: 4, skill: 2, s: 5, ap: -1, d: 2, keywords: { assault: true, closeQuarters: true } }],
  },
  sentinelBlade: {
    id: 'sentinelBlade', name: tr('Sentinel Blade'),
    profiles: [{ name: '', range: 'melee', attacks: 5, skill: 2, s: 6, ap: -2, d: 2, keywords: {} }],
  },
  // ---- Custodian Guard, Custodian Wardens, Allarus Custodians
  guardianSpearShot: {
    id: 'guardianSpearShot', name: tr('Guardian Spear|ranged'),
    profiles: [{ name: '', range: 24, attacks: 2, skill: 2, s: 5, ap: -1, d: 2, keywords: { assault: true, rapidFire: 2 } }],
  },
  guardianSpear: {
    id: 'guardianSpear', name: tr('Guardian Spear'),
    profiles: [{ name: '', range: 'melee', attacks: 6, skill: 2, s: 8, ap: -2, d: 2, keywords: {} }],
  },
  balistusGrenadeLauncher: {
    id: 'balistusGrenadeLauncher', name: tr('Balistus Grenade Launcher'),
    profiles: [{ name: '', range: 18, attacks: 3, skill: 2, s: 5, ap: -1, d: 1, keywords: { assault: true, blast: 1 } }],
  },
  // ---- Venatari with Kinetic Destroyers
  kineticDestroyer: {
    id: 'kineticDestroyer', name: tr('Kinetic Destroyer'),
    profiles: [{ name: '', range: 18, attacks: 4, skill: 2, s: 6, ap: -2, d: 1, keywords: { assault: true, closeQuarters: true, sustainedHits: 1 } }],
  },
  tarsusBuckler: {
    id: 'tarsusBuckler', name: tr('Tarsus Buckler'),
    profiles: [{ name: '', range: 'melee', attacks: 5, skill: 2, s: 6, ap: -2, d: 1, keywords: { sustainedHits: 1 } }],
  },
  // ---- Contemptor-Achillus Dreadnought
  dreadspearShot: {
    id: 'dreadspearShot', name: tr('Dreadspear|ranged'),
    profiles: [{ name: '', range: 18, attacks: 2, skill: 2, s: 10, ap: -3, d: 2, randomD: 'D3', keywords: {} }],
  },
  dreadspear: {
    id: 'dreadspear', name: tr('Dreadspear'),
    profiles: [{ name: '', range: 'melee', attacks: 5, skill: 2, s: 12, ap: -3, d: 3, randomD: 'D3', keywords: { lance: true } }],
  },
  lastrumStormBolter,
  [lastrumPair.id]: lastrumPair,
  // ---- Contemptor-Galatus Dreadnought
  warbladeFlames: {
    id: 'warbladeFlames', name: tr('Warblade|ranged'),
    profiles: [{ name: '', range: 12, attacks: 4, skill: null, s: 6, ap: -1, d: 2, keywords: { blast: 2, torrent: true, twinLinked: true } }],
  },
  warblade: {
    id: 'warblade', name: tr('Warblade'),
    profiles: [{ name: '', range: 'melee', attacks: 8, skill: 2, s: 10, ap: -2, d: 3, keywords: { cleave: 1, sustainedHits: 1, sustainedNonMV: true } }],
  },
  // ---- Blade Champion: Vaultswords (the Victus profile; the other two are in the unit card)
  vaultswordsVictus: {
    id: 'vaultswordsVictus', name: tr('Vaultswords — Victus'),
    profiles: [{ name: '', range: 'melee', attacks: 8, skill: 2, s: 8, ap: -3, d: 2, keywords: { precision: true } }],
  },
}

const custodian = { m: 8, t: 7, sv: 2, ld: 5, invuln: 4, baseMm: 40 }
const contemptor = { m: 9, t: 10, sv: 2, w: 12, ld: 5, oc: 3, baseMm: 60 }

export const CUSTODES_PROFILES: Record<string, ModelProfile> = {
  shieldCaptain: { id: 'shieldCaptain', name: tr('Shield-Captain'), ...custodian, w: 8, oc: 2, character: true, weapons: ['pyrithiteSpearShot', 'pyrithiteSpear'] },
  sentinelGuard: { id: 'sentinelGuard', name: tr('Sentinel Guard'), ...custodian, w: 5, oc: 3, weapons: ['sentinelBladeShot', 'sentinelBlade'] },
  custodianGuard: { id: 'custodianGuard', name: tr('Custodian Guard'), ...custodian, w: 5, oc: 3, weapons: ['guardianSpearShot', 'guardianSpear'] },
  custodianWarden: { id: 'custodianWarden', name: tr('Custodian Warden'), ...custodian, w: 6, oc: 2, weapons: ['guardianSpearShot', 'guardianSpear'] },
  allarus: { id: 'allarus', name: tr('Allarus Custodian'), ...custodian, m: 7, t: 8, w: 6, oc: 2, weapons: ['balistusGrenadeLauncher', 'guardianSpearShot', 'guardianSpear'] },
  venatari: { id: 'venatari', name: tr('Venatari'), ...custodian, m: 12, w: 5, oc: 2, weapons: ['kineticDestroyer', 'tarsusBuckler'] },
  bladeChampion: { id: 'bladeChampion', name: tr('Blade Champion'), ...custodian, w: 7, oc: 2, character: true, weapons: ['vaultswordsVictus'] },
  contemptorAchillus: { id: 'contemptorAchillus', name: tr('Contemptor-Achillus Dreadnought'), ...contemptor, invuln: 5, weapons: ['dreadspearShot', lastrumPair.id, 'dreadspear'] },
  contemptorGalatus: { id: 'contemptorGalatus', name: tr('Contemptor-Galatus Dreadnought'), ...contemptor, invuln: 4, weapons: ['warbladeFlames', 'warblade'] },
}

const ARMY = ['martialKatah', 'aegisOfEmperor'] as const
const CUSTODIAN = ['INFANTRY', 'IMPERIUM', 'ADEPTUS CUSTODES']

export const CUSTODES_DATASHEETS: Record<string, Datasheet> = {
  shieldCaptain: {
    id: 'shieldCaptain', name: tr('Shield-Captain|army'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'CHARACTER', 'SHIELD-CAPTAIN'],
    abilities: [...ARMY, 'aquilaCommander', 'deepStrike', 'masterOfKatahs', 'vengefulSurge', 'captainShield'],
    leads: ['sentinelGuard', 'custodianGuard', 'custodianWardens'],
    description: tr('Commander of the Custodes: a pyrithite spear (a melta shot of 12″ and 8 attacks in melee), a shield that cuts the damage of each attack by 1. Readies the unit he leads for a second ka’tah each round.'),
  },
  bladeChampion: {
    id: 'bladeChampion', name: tr('Blade Champion|army'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'CHARACTER', 'BLADE CHAMPION'],
    abilities: [...ARMY, 'deepStrike', 'swiftOnslaught', 'swordOfThrone'],
    leads: ['sentinelGuard', 'custodianGuard', 'custodianWardens'],
    description: tr('Duellist: no gun, 8 precise attacks in melee; re-rolls Advance and charge rolls, +1 to wound against the enemy unit it has marked.'),
  },
  sentinelGuard: {
    id: 'sentinelGuard', name: tr('Sentinel Guard Sodality'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'BATTLELINE', 'TRUSTED SENTINEL', 'SENTINEL GUARD'],
    abilities: [...ARMY, 'deepStrike', 'standVigil', 'praesidiumShield'],
    description: tr('Line Custodians with blades and storm shields: 3 models with 5 wounds each, OC 3. Near an objective their attacks get Lethal Hits; Strength above their Toughness wounds them worse.'),
  },
  custodianGuard: {
    id: 'custodianGuard', name: tr('Custodian Guard Sodality'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'BATTLELINE', 'TRUSTED SENTINEL', 'CUSTODIAN GUARD'],
    abilities: [...ARMY, 'deepStrike', 'impenetrableDefence'],
    description: tr('Line Custodians with guardian spears: shoot at 24″ and strike hard in melee; near an objective their attacks get Sustained Hits 1.'),
  },
  custodianWardens: {
    id: 'custodianWardens', name: tr('Custodian Wardens'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'TRUSTED SENTINEL', 'CUSTODIAN WARDENS'],
    abilities: [...ARMY, 'deepStrike', 'livingFortress'],
    description: tr('Veteran bodyguards: 6 wounds each, and the AP of every attack against them is worse by 1.'),
  },
  allarus: {
    id: 'allarus', name: tr('Allarus Custodians'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'TERMINATOR', 'ALLARUS CUSTODIANS'],
    abilities: [...ARMY, 'deepStrike', 'slayerOfTyrants'],
    description: tr('Terminator-armoured Custodians: Toughness 8, grenade launchers and spears; +1 to wound in melee against tougher targets.'),
  },
  venatari: {
    id: 'venatari', name: tr('Venatari with Kinetic Destroyers'), faction: 'adeptus_custodes',
    keywords: [...CUSTODIAN, 'EXPLOSIVES', 'FLY', 'JUMP PACK', 'VENATARI'],
    abilities: [...ARMY, 'deepStrike', 'takeWing', 'cascadeMine', 'strikeFromSkies'],
    description: tr('Jump-pack Custodians: M12″, fly; kinetic destroyers with Sustained Hits 1, once per battle a neutronium mine against an enemy within 3″.'),
  },
  contemptorAchillus: {
    id: 'contemptorAchillus', name: tr('Contemptor-Achillus Dreadnought'), faction: 'adeptus_custodes',
    keywords: ['VEHICLE', 'WALKER', 'DREADNOUGHT', 'IMPERIUM', 'ADEPTUS CUSTODES'],
    abilities: [...ARMY, 'unyieldingAncient', 'damaged1to4', 'deadlyDemiseD3'],
    description: tr('Ancient walker: the dreadspear shoots a melta-like bolt at 18″ and in melee hits with S12 and D3+3 (+1 to wound after a charge); two storm bolters.'),
  },
  contemptorGalatus: {
    id: 'contemptorGalatus', name: tr('Contemptor-Galatus Dreadnought'), faction: 'adeptus_custodes',
    keywords: ['VEHICLE', 'WALKER', 'DREADNOUGHT', 'IMPERIUM', 'ADEPTUS CUSTODES'],
    abilities: [...ARMY, 'unyieldingAncient', 'damaged1to4', 'deadlyDemiseD3'],
    description: tr('Shield walker: 4+ invulnerable save, a warblade that burns at 12″ and cuts 8 times in melee.'),
  },
}

export const CUSTODES_ABILITY_TEXT: Record<string, string> = {
  martialKatah: tr('Martial Ka’tah: at the start of your Command phase the unit becomes readied. A readied unit can use one ka’tah, then it is no longer readied: Salvus (when it shoots: ignore penalties to BS, hit and wound rolls), Dacatarai (in the Fight phase: re-roll hit rolls of 1 against non-MONSTER/VEHICLE), Rendax (in the Fight phase: Lethal Hits against MONSTER/VEHICLE), Kaptaris (when an enemy picks it as a melee target: −1 to those hit rolls). [Not implemented: Conservai (actions) and Calistus (moving through models).]'),
  aegisOfEmperor: tr('Aegis of the Emperor: Feel No Pain 5+ against mortal wounds.'),
  aquilaCommander: tr('Aquila Commander: while this model is on the battlefield, its army gains 1 CP at the start of each battle round. [Simplification: the game has no Warlord choice; the Shield-Captain is taken as the Warlord.]'),
  masterOfKatahs: tr('Master of Ka’tahs: once per battle round, when the unit he leads spends its readiness, it becomes readied again.'),
  vengefulSurge: tr('Vengeful Surge: once per battle, after an enemy unit has shot it, the unit may surge up to D6+2″. [Not implemented: a move in the opponent’s turn.]'),
  captainShield: tr('Praesidium Shield (Shield-Captain): each attack allocated to this model has its Damage reduced by 1.'),
  standVigil: tr('Stand Vigil: while the unit or its target is within range of an objective, its attacks have Lethal Hits against non-MONSTER/VEHICLE targets.'),
  praesidiumShield: tr('Praesidium Shield: an attack with Strength greater than the unit’s Toughness gets −1 to the wound roll.'),
  impenetrableDefence: tr('Impenetrable Defence: while the unit or its target is within range of an objective, its attacks have Sustained Hits 1 against non-MONSTER/VEHICLE targets.'),
  takeWing: tr('Take Wing: at the end of the opponent’s Fight phase, if not engaged, the unit may go into Strategic Reserves. [Not implemented: a move in the opponent’s turn.]'),
  cascadeMine: tr('Neutronium Cascade Mine: once per battle, in your turn, pick an enemy unit within 3″ and roll a D6: on 2+ it suffers D3 mortal wounds (2D3 against VEHICLE or MONSTER). [Simplification: in your own turn only.]'),
  strikeFromSkies: tr('Strike from the Skies: in a turn when the unit arrived from reserves, its ranged attacks re-roll hit rolls.'),
  unyieldingAncient: tr('Unyielding Ancient: an attack with Strength greater than its Toughness gets −1 to the wound roll.'),
  livingFortress: tr('Living Fortress: the AP of attacks against this unit is worse by 1.'),
  slayerOfTyrants: tr('Slayer of Tyrants: melee attacks against a unit with a higher Toughness get +1 to the wound roll.'),
  swiftOnslaught: tr('Swift Onslaught: re-roll a failed charge roll, and an Advance roll of 1–2.'),
  swordOfThrone: tr('Sword of the Throne: at the start of the battle the Blade Champion marks an enemy unit (the toughest one); attacks against it get +1 to the wound roll. When the mark is destroyed, a new one is chosen.'),
}
