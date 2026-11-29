import type { Datasheet, ModelProfile, Weapon, WeaponKeywords, WeaponProfile } from '../types'
import { times } from './vehicles'
import { tr } from '../../i18n/index'

// T'au Empire, 11th-edition datasheets as transcribed by Wahapedia (App. T'au Empire, book 2.8.1, "October 2026", read
// 2026-11-28). Drones are wargear, not models (11th edition): a gun or missile drone is one more weapon of its bearer, a
// shield drone +1 Wounds, a marker drone makes the unit MARKERLIGHT, a guardian drone −1 to wound ranged attacks against
// the unit. Indirect Fire is not modelled (the weapons need line of sight). See docs/tau.md.

type P = Omit<WeaponProfile, 'name' | 'keywords'> & { name?: string; keywords?: WeaponKeywords }
const w = (id: string, name: string, ...profiles: P[]): Weapon => ({ id, name, profiles: profiles.map((p) => ({ name: '', keywords: {}, ...p })) })
const r = (range: number, attacks: number, skill: number | null, s: number, ap: number, d: number, keywords: WeaponKeywords = {}, extra: Partial<P> = {}): P =>
  ({ range, attacks, skill, s, ap, d, keywords, ...extra })
const m = (attacks: number, skill: number, s: number, ap: number, d: number, keywords: WeaponKeywords = {}): P =>
  ({ range: 'melee', attacks, skill, s, ap, d, keywords })
const ion = (range: number, a: number, skill: number, std: [number, number, number], over: [number, number, number], extra: Partial<P> = {}, kw: WeaponKeywords = {}): P[] => [
  { ...r(range, a, skill, std[0], std[1], std[2], kw, extra), name: tr('Standard') },
  { ...r(range, a, skill, over[0], over[1], over[2], { ...kw, hazardous: true }, extra), name: tr('Overcharge') },
]

const list: Weapon[] = [
  // ---- Fire Warriors, Pathfinders, characters on foot
  w('pulseRifle', tr('Pulse Rifle'), r(30, 1, 4, 5, 0, 1, { rapidFire: 1 })),
  w('pulseCarbine', tr('Pulse Carbine'), r(20, 2, 4, 5, 0, 1)),
  w('pulsePistol', tr('Pulse Pistol'), r(12, 1, 4, 5, 0, 1, { closeQuarters: true })),
  w('pulseBlaster', tr('Pulse Blaster'), r(10, 2, 3, 6, -1, 1, { assault: true })),
  w('supportTurret', tr('Support Turret'), r(30, 2, 5, 5, 0, 1, { twinLinked: true })),
  w('tauCcw', tr('Close Combat Weapon|tau'), m(1, 5, 3, 0, 1)),
  w('firebladeRifle', tr('Fireblade Pulse Rifle'), r(30, 1, 3, 5, 0, 2, { rapidFire: 1 })),
  w('firebladeCcw', tr('Close Combat Weapon|fireblade'), m(3, 4, 3, 0, 1)),
  w('honourStave', tr('Honour Stave'), m(2, 4, 5, 0, 1)),
  w('railRifle', tr('Rail Rifle'), r(30, 1, 5, 10, -4, 3, { heavy: true, devastatingWounds: true })),
  w('ionRifle', tr('Ion Rifle'), ...ion(30, 3, 5, [7, -1, 1], [8, -2, 2], {}, { heavy: true })),
  // ---- drones (wargear)
  w('gunDrone', tr('Gun Drone (twin pulse carbine)'), r(20, 2, 5, 5, 0, 1, { assault: true, twinLinked: true })),
  // ---- battlesuit commanders (BS 3+)
  w('cmdBurstCannon', tr('Burst Cannon|commander'), r(18, 4, 3, 5, 0, 1)),
  w('cmdHoBurstCannon', tr('High-output Burst Cannon'), r(18, 8, 3, 5, 0, 1)),
  w('cmdAfp', tr('Airbursting Fragmentation Projector'), r(24, 0, 3, 3, 0, 1, { blast: 1 }, { randomA: 'D6' })),
  w('cmdPlasmaRifle', tr('Plasma Rifle|commander'), r(18, 1, 3, 8, -3, 3)),
  w('cmdFusionBlaster', tr('Fusion Blaster|commander'), r(12, 1, 3, 9, -4, 0, { melta: 2 }, { randomD: 'D6' })),
  w('cmdMissilePod', tr('Missile Pod|commander'), r(30, 2, 3, 7, -1, 2)),
  w('cmdFists', tr('Battlesuit Fists|commander'), m(3, 4, 5, 0, 1)),
  // ---- Crisis, Stealth (BS 4+)
  w('burstCannon', tr('Burst Cannon|tau'), r(18, 4, 4, 5, 0, 1)),
  w('fusionBlaster', tr('Fusion Blaster'), r(12, 1, 4, 9, -4, 0, { melta: 2 }, { randomD: 'D6' })),
  w('tauPlasmaRifle', tr('Plasma Rifle|tau'), r(18, 1, 4, 8, -3, 3)),
  w('tauMissilePod', tr('Missile Pod|tau'), r(30, 2, 4, 7, -1, 2)),
  w('tauFlamer', tr('T’au Flamer'), r(12, 0, null, 4, 0, 1, { torrent: true, ignoresCover: true }, { randomA: 'D6' })),
  w('crisisFists', tr('Battlesuit Fists|crisis'), m(3, 5, 5, 0, 1)),
  w('stealthFists', tr('Battlesuit Fists|stealth'), m(2, 5, 4, 0, 1)),
  // ---- Broadside
  w('heavyRailRifle', tr('Heavy Rail Rifle'), r(60, 2, 4, 12, -4, 1, { heavy: true, devastatingWounds: true }, { randomD: 'D6' })),
  w('highYieldMissilePods', tr('High-yield Missile Pods'), r(30, 6, 4, 7, -1, 2, { twinLinked: true })),
  w('crushingBulk', tr('Crushing Bulk'), m(3, 5, 6, 0, 1)),
  // ---- Kroot
  w('krootRifle', tr('Kroot Rifle'), r(24, 1, 4, 4, 0, 1, { rapidFire: 1 })),
  w('krootPistol', tr('Kroot Pistol'), r(12, 1, 4, 4, 0, 1, { closeQuarters: true })),
  w('krootCcw', tr('Close Combat Weapon|kroot'), m(2, 3, 4, 0, 1)),
  // ---- Hammerhead, Devilfish
  w('railgun', tr('Railgun'), r(72, 1, 4, 20, -5, 6, { heavy: true, devastatingWounds: true }, { randomD: 'D6' })),
  w('ionCannon', tr('Ion Cannon'), ...ion(60, 3, 4, [7, -1, 2], [8, -2, 3], { randomA: 'D6' }, { blast: 1 })),
  w('twinPulseCarbine', tr('Twin Pulse Carbine'), r(20, 2, 4, 5, 0, 1, { twinLinked: true })),
  w('twinPulseCarbineAssault', tr('Twin Pulse Carbine|devilfish'), r(20, 2, 4, 5, 0, 1, { assault: true, twinLinked: true })),
  w('acceleratorBurstCannon', tr('Accelerator Burst Cannon'), r(18, 4, 4, 6, -1, 1)),
  w('tauArmouredHull', tr('Armoured Hull|tau'), m(3, 5, 6, 0, 1)),
  // ---- Ghostkeel
  w('fusionCollider', tr('Fusion Collider'), r(18, 2, 4, 12, -4, 0, { melta: 2 }, { randomD: 'D6' })),
  w('cyclicIonRaker', tr('Cyclic Ion Raker'), ...ion(36, 6, 4, [7, -1, 2], [8, -2, 3])),
  w('twinTauFlamer', tr('Twin T’au Flamer'), r(12, 0, null, 4, 0, 1, { torrent: true, ignoresCover: true, twinLinked: true }, { randomA: 'D6' })),
  w('ghostkeelFists', tr('Ghostkeel Fists'), m(3, 5, 6, 0, 2)),
  // ---- Riptide
  w('heavyBurstCannon', tr('Heavy Burst Cannon'), r(36, 12, 4, 6, -1, 2)),
  w('ionAccelerator', tr('Ion Accelerator'),
    { ...r(72, 6, 4, 9, -2, 3), name: tr('Standard') },
    { ...r(72, 6, 4, 10, -3, 4, { hazardous: true }), name: tr('Supercharge') }),
  w('twinPlasmaRifle', tr('Twin Plasma Rifle'), r(18, 1, 4, 8, -3, 3, { twinLinked: true })),
  w('riptideFists', tr('Riptide Fists'), m(6, 5, 6, 0, 2)),
]
const pairs = [times(list.find((x) => x.id === 'twinPulseCarbine')!, 2), times(list.find((x) => x.id === 'twinPulseCarbineAssault')!, 2), times(list.find((x) => x.id === 'fusionBlaster')!, 2), times(list.find((x) => x.id === 'cmdFusionBlaster')!, 2), times(list.find((x) => x.id === 'cmdMissilePod')!, 3)]

export const TAU_WEAPONS: Record<string, Weapon> = Object.fromEntries([...list, ...pairs].map((x) => [x.id, x]))
const pair = (id: string, n = 2) => `${id}X${n}`

const warrior = { m: 6, t: 3, sv: 4, w: 1, ld: 7, oc: 2, baseMm: 25 }
const crisis = { m: 10, t: 5, sv: 3, w: 4, ld: 7, oc: 2, baseMm: 50 }
const enforcer = { m: 8, t: 5, sv: 2, w: 6, ld: 7, oc: 2, baseMm: 60, character: true }
const coldstar = { m: 12, t: 5, sv: 3, w: 6, ld: 7, oc: 2, baseMm: 60, character: true }
const SHIELD_GEN = 4

export const TAU_PROFILES: Record<string, ModelProfile> = {
  // ---- commanders (loadouts: the default burst cannon, the Combat Patrol's “Cloudspear”, fusion, missiles)
  commanderEnforcer: { id: 'commanderEnforcer', name: tr('Commander in Enforcer Battlesuit'), ...enforcer, weapons: ['cmdBurstCannon', 'cmdFists'] },
  commanderEnforcerCloudspear: { id: 'commanderEnforcerCloudspear', name: tr('Commander in Enforcer Battlesuit'), ...enforcer, wargear: ['markerDrone'], weapons: ['cmdAfp', 'cmdPlasmaRifle', 'gunDrone', 'cmdFists'] },
  commanderEnforcerFusion: { id: 'commanderEnforcerFusion', name: tr('Commander in Enforcer Battlesuit'), ...enforcer, invuln: SHIELD_GEN, w: 8, weapons: [pair('cmdFusionBlaster'), 'cmdPlasmaRifle', 'cmdFists'] },
  commanderEnforcerMissiles: { id: 'commanderEnforcerMissiles', name: tr('Commander in Enforcer Battlesuit'), ...enforcer, weapons: ['cmdBurstCannon', pair('cmdMissilePod', 3), 'cmdFists'] },
  commanderColdstar: { id: 'commanderColdstar', name: tr('Commander in Coldstar Battlesuit'), ...coldstar, weapons: ['cmdHoBurstCannon', 'cmdFists'] },
  commanderColdstarMarker: { id: 'commanderColdstarMarker', name: tr('Commander in Coldstar Battlesuit'), ...coldstar, wargear: ['markerDrone'], weapons: ['cmdHoBurstCannon', 'cmdMissilePod', 'gunDrone', 'cmdFists'] },
  commanderColdstarFusion: { id: 'commanderColdstarFusion', name: tr('Commander in Coldstar Battlesuit'), ...coldstar, invuln: SHIELD_GEN, weapons: ['cmdHoBurstCannon', pair('cmdFusionBlaster'), 'cmdFists'] },
  // ---- characters on foot
  cadreFireblade: { id: 'cadreFireblade', name: tr('Cadre Fireblade'), m: 6, t: 3, sv: 4, w: 3, ld: 7, oc: 1, baseMm: 25, character: true, weapons: ['firebladeRifle', 'firebladeCcw'] },
  cadreFirebladeDrones: { id: 'cadreFirebladeDrones', name: tr('Cadre Fireblade'), m: 6, t: 3, sv: 4, w: 4, ld: 7, oc: 1, baseMm: 25, character: true, wargear: ['markerDrone'], weapons: ['firebladeRifle', 'firebladeCcw'] },
  ethereal: { id: 'ethereal', name: tr('Ethereal'), m: 6, t: 3, sv: 5, w: 3, ld: 6, oc: 1, invuln: 5, baseMm: 40, character: true, weapons: ['honourStave'] },
  etherealShield: { id: 'etherealShield', name: tr('Ethereal'), m: 6, t: 3, sv: 5, w: 5, ld: 6, oc: 1, invuln: 5, baseMm: 40, character: true, weapons: ['honourStave'] },
  // ---- Strike Team, Breacher Team (the Shas'ui carries the DS8 support turret: it fires only if the unit stood still)
  strikeShasui: { id: 'strikeShasui', name: tr('Fire Warrior Shas’ui'), ...warrior, weapons: ['pulseRifle', 'pulsePistol', 'supportTurret', 'tauCcw'] },
  strikeShasuiDrones: { id: 'strikeShasuiDrones', name: tr('Fire Warrior Shas’ui'), ...warrior, w: 2, wargear: ['guardianDrone'], weapons: ['pulseRifle', 'pulsePistol', 'supportTurret', 'tauCcw'] },
  fireWarrior: { id: 'fireWarrior', name: tr('Fire Warrior'), ...warrior, weapons: ['pulseRifle', 'pulsePistol', 'tauCcw'] },
  fireWarriorCarbine: { id: 'fireWarriorCarbine', name: tr('Fire Warrior with pulse carbine'), ...warrior, weapons: ['pulseCarbine', 'pulsePistol', 'tauCcw'] },
  breacherShasui: { id: 'breacherShasui', name: tr('Breacher Shas’ui'), ...warrior, weapons: ['pulseBlaster', 'pulsePistol', 'supportTurret', 'tauCcw'] },
  breacherShasuiDrones: { id: 'breacherShasuiDrones', name: tr('Breacher Shas’ui'), ...warrior, w: 2, wargear: ['guardianDrone'], weapons: ['pulseBlaster', 'pulsePistol', 'supportTurret', 'tauCcw'] },
  breacherWarrior: { id: 'breacherWarrior', name: tr('Breacher Fire Warrior'), ...warrior, weapons: ['pulseBlaster', 'pulsePistol', 'tauCcw'] },
  // ---- Pathfinders
  pathfinderShasui: { id: 'pathfinderShasui', name: tr('Pathfinder Shas’ui'), ...warrior, m: 7, oc: 1, weapons: ['pulseCarbine', 'pulsePistol', 'tauCcw'] },
  pathfinder: { id: 'pathfinder', name: tr('Pathfinder'), ...warrior, m: 7, oc: 1, weapons: ['pulseCarbine', 'pulsePistol', 'tauCcw'] },
  pathfinderRail: { id: 'pathfinderRail', name: tr('Pathfinder with rail rifle'), ...warrior, m: 7, oc: 1, weapons: ['railRifle', 'pulsePistol', 'tauCcw'] },
  pathfinderIon: { id: 'pathfinderIon', name: tr('Pathfinder with ion rifle'), ...warrior, m: 7, oc: 1, weapons: ['ionRifle', 'pulsePistol', 'tauCcw'] },
  // ---- battlesuits
  stealthShasvre: { id: 'stealthShasvre', name: tr('Stealth Shas’vre'), m: 8, t: 4, sv: 3, w: 2, ld: 7, oc: 1, baseMm: 32, weapons: ['burstCannon', 'stealthFists'] },
  stealthSuit: { id: 'stealthSuit', name: tr('Stealth Shas’ui'), m: 8, t: 4, sv: 3, w: 2, ld: 7, oc: 1, baseMm: 32, weapons: ['burstCannon', 'stealthFists'] },
  stealthFusion: { id: 'stealthFusion', name: tr('Stealth Shas’ui with fusion blaster'), m: 8, t: 4, sv: 3, w: 2, ld: 7, oc: 1, baseMm: 32, weapons: ['fusionBlaster', 'stealthFists'] },
  fireknife: { id: 'fireknife', name: tr('Crisis Fireknife Battlesuit'), ...crisis, weapons: ['tauPlasmaRifle', 'tauMissilePod', 'crisisFists'] },
  starscythe: { id: 'starscythe', name: tr('Crisis Starscythe Battlesuit'), ...crisis, weapons: ['burstCannon', 'tauFlamer', 'crisisFists'] },
  sunforge: { id: 'sunforge', name: tr('Crisis Sunforge Battlesuit'), ...crisis, invuln: 4, weapons: [pair('fusionBlaster'), 'crisisFists'] },
  broadside: { id: 'broadside', name: tr('Broadside Battlesuit'), m: 5, t: 6, sv: 2, w: 8, ld: 7, oc: 2, baseMm: 60, weapons: ['heavyRailRifle', 'crushingBulk'] },
  broadsideMissiles: { id: 'broadsideMissiles', name: tr('Broadside with missile pods'), m: 5, t: 6, sv: 2, w: 8, ld: 7, oc: 2, baseMm: 60, weapons: ['highYieldMissilePods', 'crushingBulk'] },
  ghostkeel: { id: 'ghostkeel', name: tr('Ghostkeel Battlesuit'), m: 10, t: 8, sv: 2, w: 12, ld: 7, oc: 3, baseMm: 90, weapons: ['fusionCollider', 'twinTauFlamer', 'ghostkeelFists'] },
  ghostkeelRaker: { id: 'ghostkeelRaker', name: tr('Ghostkeel with cyclic ion raker'), m: 10, t: 8, sv: 2, w: 12, ld: 7, oc: 3, baseMm: 90, weapons: ['cyclicIonRaker', 'twinTauFlamer', 'ghostkeelFists'] },
  riptide: { id: 'riptide', name: tr('Riptide Battlesuit'), m: 10, t: 9, sv: 2, w: 14, ld: 7, oc: 4, invuln: 4, baseMm: 105, weapons: ['heavyBurstCannon', 'twinPlasmaRifle', 'riptideFists'] },
  riptideIon: { id: 'riptideIon', name: tr('Riptide with ion accelerator'), m: 10, t: 9, sv: 2, w: 14, ld: 7, oc: 4, invuln: 4, baseMm: 105, weapons: ['ionAccelerator', 'twinPlasmaRifle', 'riptideFists'] },
  // ---- Kroot
  longQuill: { id: 'longQuill', name: tr('Kroot Long-quill'), m: 7, t: 3, sv: 6, w: 1, ld: 7, oc: 2, baseMm: 28, weapons: ['krootPistol', 'krootRifle', 'krootCcw'] },
  krootCarnivore: { id: 'krootCarnivore', name: tr('Kroot Carnivore'), m: 7, t: 3, sv: 6, w: 1, ld: 7, oc: 2, baseMm: 28, weapons: ['krootRifle', 'krootCcw'] },
  // ---- vehicles
  hammerhead: { id: 'hammerhead', name: tr('Hammerhead Gunship'), m: 10, t: 10, sv: 3, w: 14, ld: 7, oc: 3, baseMm: 100, weapons: ['railgun', pair('twinPulseCarbine'), 'tauArmouredHull'] },
  hammerheadIon: { id: 'hammerheadIon', name: tr('Hammerhead with ion cannon'), m: 10, t: 10, sv: 3, w: 14, ld: 7, oc: 3, baseMm: 100, weapons: ['ionCannon', pair('twinPulseCarbine'), 'tauArmouredHull'] },
  devilfish: { id: 'devilfish', name: tr('Devilfish'), m: 12, t: 9, sv: 3, w: 13, ld: 7, oc: 2, baseMm: 100, weapons: ['acceleratorBurstCannon', pair('twinPulseCarbineAssault'), 'tauArmouredHull'] },
}

const TAU = 'T’AU EMPIRE'

export const TAU_DATASHEETS: Record<string, Datasheet> = {
  commanderEnforcer: {
    id: 'commanderEnforcer', name: tr('Commander in Enforcer Battlesuit|army'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'CHARACTER', 'BATTLESUIT', 'COMMANDER IN ENFORCER BATTLESUIT', TAU],
    abilities: ['forGreaterGood', 'deepStrike', 'enforcerCommander'],
    leads: ['crisisFireknife', 'crisisStarscythe', 'crisisSunforge'],
    description: tr('Heavily armoured battlesuit commander (2+ save, BS 3+): ranged attacks against the Crisis team it leads have AP 1 worse.'),
  },
  commanderColdstar: {
    id: 'commanderColdstar', name: tr('Commander in Coldstar Battlesuit|army'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'CHARACTER', 'BATTLESUIT', 'COMMANDER IN COLDSTAR BATTLESUIT', TAU],
    abilities: ['forGreaterGood', 'deepStrike', 'coldstarCommander'],
    leads: ['crisisFireknife', 'crisisStarscythe', 'crisisSunforge'],
    description: tr('Fast battlesuit commander: a high-output burst cannon (8 shots); the Crisis team it leads moves 12″ and its guns are Assault.'),
  },
  cadreFireblade: {
    id: 'cadreFireblade', name: tr('Cadre Fireblade|army'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'CHARACTER', 'GRENADES', 'CADRE FIREBLADE', TAU],
    abilities: ['forGreaterGood', 'volleyFire', 'crackShot'],
    leads: ['strikeTeam', 'breacherTeam'],
    description: tr('Veteran Fire Warrior: the Fire Warrior team he leads gets +1 attack with every ranged weapon.'),
  },
  ethereal: {
    id: 'ethereal', name: tr('Ethereal|army'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'CHARACTER', 'ETHEREAL', TAU],
    abilities: ['forGreaterGood', 'failureNotOption', 'coordinatedLeadership'],
    leads: ['strikeTeam', 'breacherTeam'],
    description: tr('Spiritual leader: the unit he leads has Feel No Pain 5+; at the end of your Command phase, on a 4+ you gain 1 CP.'),
  },
  strikeTeam: {
    id: 'strikeTeam', name: tr('Strike Team'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'BATTLELINE', 'GRENADES', 'MARKERLIGHT', 'FIRE WARRIOR', 'STRIKE TEAM', TAU],
    abilities: ['forGreaterGood', 'suppressionVolley', 'supportTurret'],
    description: tr('Line Fire Warriors: 30″ pulse rifles; enemy infantry they hit is suppressed (−1 to hit until your next turn).'),
  },
  breacherTeam: {
    id: 'breacherTeam', name: tr('Breacher Team'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'BATTLELINE', 'GRENADES', 'MARKERLIGHT', 'FIRE WARRIOR', 'BREACHER TEAM', TAU],
    abilities: ['forGreaterGood', 'breachAndClear', 'supportTurret'],
    description: tr('Close-range Fire Warriors: pulse blasters (10″, BS 3+, S6 AP−1); they re-roll wound rolls against enemies on an objective.'),
  },
  pathfinderTeam: {
    id: 'pathfinderTeam', name: tr('Pathfinder Team'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'GRENADES', 'MARKERLIGHT', 'PATHFINDER TEAM', TAU],
    abilities: ['forGreaterGood', 'scouts7', 'targetUploaded'],
    description: tr('Scouts with markerlights: the best Observers; three rail rifles, and against their own Spotted unit BS +1 and Ignores Cover.'),
  },
  stealthBattlesuits: {
    id: 'stealthBattlesuits', name: tr('Stealth Battlesuits'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'FLY', 'BATTLESUIT', 'GRENADES', 'MARKERLIGHT', 'STEALTH', TAU],
    abilities: ['forGreaterGood', 'infiltrators', 'stealth', 'forwardObservers'],
    description: tr('Cloaked battlesuits (Infiltrators, Stealth): as Observers, the Guided units re-roll hit and wound rolls of 1 against their target.'),
  },
  crisisFireknife: {
    id: 'crisisFireknife', name: tr('Crisis Fireknife Battlesuits'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'BATTLESUIT', 'CRISIS', 'FIREKNIFE', TAU],
    abilities: ['forGreaterGood', 'deepStrike', 'fireknife', 'weaponSupport'],
    description: tr('Crisis team with plasma rifles and missile pods: re-roll hit rolls of 1 (all of them against a unit at full strength), penalties to hit ignored.'),
  },
  crisisStarscythe: {
    id: 'crisisStarscythe', name: tr('Crisis Starscythe Battlesuits'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'BATTLESUIT', 'CRISIS', 'STARSCYTHE', TAU],
    abilities: ['forGreaterGood', 'deepStrike', 'starscythe', 'battlesuitSupport'],
    description: tr('Crisis team with burst cannons and flamers: AP 1 better against infantry; it shoots even after a Fall Back.'),
  },
  crisisSunforge: {
    id: 'crisisSunforge', name: tr('Crisis Sunforge Battlesuits'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'BATTLESUIT', 'CRISIS', 'SUNFORGE', TAU],
    abilities: ['forGreaterGood', 'deepStrike', 'sunforge'],
    description: tr('Tank hunters: two fusion blasters each and a 4+ invulnerable save; they re-roll wound rolls against vehicles and monsters.'),
  },
  broadsides: {
    id: 'broadsides', name: tr('Broadside Battlesuits'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'BATTLESUIT', 'BROADSIDE', TAU],
    abilities: ['forGreaterGood', 'advancedArmour'],
    description: tr('Heavy battlesuits: a 60″ heavy rail rifle (S12 AP−4, Devastating Wounds); Feel No Pain 4+ against mortal wounds.'),
  },
  krootCarnivores: {
    id: 'krootCarnivores', name: tr('Kroot Carnivores'), faction: 'tau_empire',
    keywords: ['INFANTRY', 'GRENADES', 'KROOT', 'CARNIVORES', TAU],
    abilities: ['scouts7', 'stealth', 'fieldcraft'],
    description: tr('Kroot mercenaries (no For the Greater Good): Stealth, good in melee for T’au, an objective they hold stays yours.'),
  },
  hammerhead: {
    id: 'hammerhead', name: tr('Hammerhead Gunship'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'FLY', 'FRAME', 'HAMMERHEAD GUNSHIP', TAU],
    abilities: ['forGreaterGood', 'armourHunter', 'targetingArray', 'damaged1to5', 'deadlyDemiseD3'],
    description: tr('Main battle tank: a 72″ railgun (S20 AP−5, D6+6), +1 to hit against vehicles and monsters.'),
  },
  devilfish: {
    id: 'devilfish', name: tr('Devilfish'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'FLY', 'FRAME', 'TRANSPORT', 'DEDICATED TRANSPORT', 'DEVILFISH', TAU],
    abilities: ['forGreaterGood', 'deadlyDemiseD3', 'rapidDeployment'],
    description: tr('Transport skimmer: carries 12 T’au infantry (no battlesuits or Kroot), M12″.'),
    transport: { capacity: 12, keywords: ['INFANTRY', TAU], exclude: ['BATTLESUIT', 'KROOT'], label: tr('T’au Empire INFANTRY (no battlesuits or Kroot)') },
  },
  ghostkeel: {
    id: 'ghostkeel', name: tr('Ghostkeel Battlesuit'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'SMOKE', 'BATTLESUIT', 'GHOSTKEEL', TAU],
    abilities: ['forGreaterGood', 'infiltrators', 'stealth', 'loneOperative', 'stealthDrones', 'damaged1to4', 'deadlyDemiseD3'],
    description: tr('Stealth battlesuit: a fusion collider and a twin flamer; Stealth and Lone Operative (shot only from 12″).'),
  },
  riptide: {
    id: 'riptide', name: tr('Riptide Battlesuit'), faction: 'tau_empire',
    keywords: ['VEHICLE', 'WALKER', 'FLY', 'BATTLESUIT', 'RIPTIDE', TAU],
    abilities: ['forGreaterGood', 'novaCharge', 'weaponSupport', 'battlesuitSupport', 'damaged1to4', 'deadlyDemiseD6'],
    description: tr('Big battlesuit: a heavy burst cannon (12 shots S6 AP−1 D2), 4+ invulnerable save; once per battle Nova Charge gives its main gun Devastating Wounds.'),
  },
}

export const TAU_ABILITY_TEXT: Record<string, string> = {
  forGreaterGood: tr('For the Greater Good: at the start of your Shooting phase Observer units mark one visible enemy unit each as Spotted; the other units shoot at a Spotted unit with BS 1 better, and with Ignores Cover if a MARKERLIGHT unit spotted it. The game picks the Observers; the buttons in the Stratagem panel change them.'),
  enforcerCommander: tr('Enforcer Commander: while it leads a unit, ranged attacks against that unit have AP 1 worse.'),
  coldstarCommander: tr('Coldstar Commander: while it leads a unit, the unit has Move 12″ and its ranged weapons are Assault.'),
  volleyFire: tr('Volley Fire: while the Fireblade leads a unit, ranged weapons of the unit get +1 attack.'),
  crackShot: tr('Crack Shot: a Critical Wound of the Fireblade’s ranged attack has AP −3. [Not implemented yet.]'),
  failureNotOption: tr('Failure Is Not an Option: while the Ethereal leads a unit, the unit has Feel No Pain 5+.'),
  coordinatedLeadership: tr('Coordinated Leadership: at the end of your Command phase roll a D6: on a 4+ you gain 1 CP.'),
  suppressionVolley: tr('Suppression Volley: after the unit shoots, an enemy INFANTRY unit it hit is suppressed until the start of your next turn while this unit lives: −1 to its hit rolls.'),
  supportTurret: tr('DS8 Support Turret: if the unit Remained Stationary, its Shas’ui also fires the support turret (30″, 2 shots, Twin-linked), until the start of your next turn. Indirect Fire is not modelled.'),
  breachAndClear: tr('Breach and Clear: ranged attacks against an enemy unit within range of an objective re-roll the wound roll.'),
  targetUploaded: tr('Target Uploaded: the unit’s attacks against its own Spotted unit have BS 1 better and Ignores Cover.'),
  forwardObservers: tr('Forward Observers: while the unit is an Observer, Guided units re-roll hit and wound rolls of 1 against its Spotted unit.'),
  fireknife: tr('Fireknife: ranged attacks re-roll hit rolls of 1; against a unit at its Starting Strength, any hit roll.'),
  weaponSupport: tr('Weapon Support System: modifiers to the hit roll of its ranged attacks are ignored (only penalties matter here).'),
  starscythe: tr('Starscythe: ranged attacks against units that are not MONSTERS or VEHICLES have AP 1 better.'),
  battlesuitSupport: tr('Battlesuit Support System: the unit can shoot in a turn in which it Fell Back.'),
  sunforge: tr('Sunforge: ranged attacks against a MONSTER or VEHICLE re-roll the wound roll (the damage re-roll is not implemented yet).'),
  advancedArmour: tr('Advanced Armour: Feel No Pain 4+ against mortal wounds.'),
  fieldcraft: tr('Fieldcraft: at the end of your Command phase, an objective you control with this unit on it stays yours until the enemy’s level of control is higher.'),
  armourHunter: tr('Armour Hunter: +1 to hit against MONSTERS and VEHICLES.'),
  targetingArray: tr('Targeting Array: when it shoots, it re-rolls one hit roll or one wound roll (here: one of each, for its first weapon).'),
  rapidDeployment: tr('Rapid Deployment: units can disembark after the Devilfish Advanced. [Not implemented yet.]'),
  stealthDrones: tr('Stealth Drones: twice per battle the Damage of an attack allocated to the Ghostkeel becomes 0. [Not implemented yet.]'),
  novaCharge: tr('Nova Charge: once per battle, when the Riptide shoots, its main gun gets Devastating Wounds until the end of the phase (a button in the Stratagem panel).'),
  scouts7: tr('Scouts 7″: pre-battle move of up to 7″. [Not implemented: there is no pre-battle movement.]'),
  loneOperative: tr('Lone Operative: unless it is part of an attached unit, it can be shot only from within 12″.'),
}

/** Loadout profiles that borrow the token and portrait of their base profile (assets/manifest.ts, tokenArt.ts). */
export const TAU_VARIANT_FROM: Record<string, string> = {
  commanderEnforcerCloudspear: 'commanderEnforcer', commanderEnforcerFusion: 'commanderEnforcer', commanderEnforcerMissiles: 'commanderEnforcer',
  commanderColdstarMarker: 'commanderColdstar', commanderColdstarFusion: 'commanderColdstar',
  cadreFirebladeDrones: 'cadreFireblade', etherealShield: 'ethereal', strikeShasuiDrones: 'strikeShasui', fireWarriorCarbine: 'fireWarrior',
  breacherShasuiDrones: 'breacherShasui', broadsideMissiles: 'broadside', ghostkeelRaker: 'ghostkeel', riptideIon: 'riptide', hammerheadIon: 'hammerhead',
}
