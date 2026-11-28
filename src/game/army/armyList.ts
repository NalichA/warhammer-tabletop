import { composeLoadout, loadoutProblems, WARGEAR, type Loadout } from './wargear'
import { DATASHEETS, PROFILES } from '../data/datasheets'
import { legalSizes, listedCost } from '../data/points'
import { FACTIONS, type PlayerId } from '../types'
import { attachKind, canLead, isCharacterDatasheet, leadsOf } from '../rules/attached'
import { tr } from '../../i18n/index'

// Army lists built in the army builder. A list is a points limit plus units, each a datasheet
// at a unit size the Munitorum Field Manual lists. Models and their loadouts come from
// COMPOSITION, positions from army/placement.ts.

export const POINTS_LIMITS = [500, 1000, 1500, 2000, 2500] as const
export type PointsLimit = (typeof POINTS_LIMITS)[number]

export interface ListEntry {
  datasheetId: string
  size: number
  /** chosen wargear (see army/wargear.ts); absent = the default equipment */
  loadout?: Loadout
  /** a Leader or Support character: the index of the unit in `units` it joins, null = it stays on its own, absent = the
   * game picks a unit (`attachments`) */
  attachTo?: number | null
}

export interface ArmyList {
  limit: PointsLimit
  units: ListEntry[]
  /** a pure custom army: played without the detachment rule and the detachment Stratagems (absent = with them) */
  noDetachment?: true
}

/** Copies of one datasheet allowed in a list: 3, or 6 for BATTLELINE (the usual "rule of three"). */
/** Copies of one datasheet in an army: an EPIC HERO is unique, BATTLELINE up to 6, the rest up to 3. */
export const maxCopies = (datasheetId: string) => {
  const kw = DATASHEETS[datasheetId]?.keywords ?? []
  return kw.includes('EPIC HERO') ? 1 : kw.includes('BATTLELINE') ? 6 : 3
}

/** Datasheets a faction can take, in the order they appear in the data. */
export const datasheetsOf = (faction: PlayerId) => Object.values(DATASHEETS).filter((d) => d.faction === faction)

/** Short Russian name of a datasheet: the part before the English name in brackets. */
export const shortName = (datasheetId: string) => DATASHEETS[datasheetId].name.replace(/\s*\(.*\)\s*$/, '')

/**
 * How a unit of a given size is made up: `leader` (if any) is the first model, then `pattern`
 * repeats until the unit is full. The loadouts follow the default training rosters, so a 10-model
 * unit carries twice the special weapons of a 5-model one.
 */
export const COMPOSITION: Record<string, { leader?: string; pattern: string[] }> = {
  lieutenant: { pattern: ['lieutenant'] },
  intercessors: { leader: 'intercessorSergeant', pattern: ['intercessor', 'intercessorGL', 'intercessor', 'intercessor'] },
  assaultIntercessors: { leader: 'assaultSergeant', pattern: ['assaultIntercessor'] },
  redemptor: { pattern: ['redemptor'] },
  captain: { pattern: ['captain'] },
  hellblasters: { leader: 'hellblasterSergeant', pattern: ['hellblaster'] },
  infernus: { leader: 'infernusSergeant', pattern: ['infernusMarine'] },
  bladeguard: { leader: 'bladeguardSergeant', pattern: ['bladeguardVeteran'] },
  boyz: {
    leader: 'nob',
    pattern: ['boy', 'boy', 'boy', 'boy', 'boyBigShoota', 'boy', 'boy', 'boy', 'boy', 'boy', 'boy', 'boy', 'boy', 'boyRokkit', 'boy', 'boy', 'boy', 'boy'],
  },
  deffDread: { pattern: ['deffDread'] },
  warboss: { pattern: ['warboss'] },
  nobz: { pattern: ['nobzNob'] },
  gretchin: { pattern: ['gretchin'] },
  kommandos: { leader: 'kommandoNob', pattern: ['kommando'] },
  hiveTyrant: { pattern: ['hiveTyrant'] },
  termagants: { pattern: ['termagant', 'termagant', 'termagantShard', 'termagant', 'termagant', 'termagantSpike', 'termagant', 'termagant', 'termagantWeb', 'termagant'] },
  hormagaunts: { pattern: ['hormagaunt'] },
  tyranidWarriors: { leader: 'tyranidPrime', pattern: ['tyranidWarriorVenom', 'tyranidWarriorStrangler', 'tyranidWarrior', 'tyranidWarrior', 'tyranidWarrior'] },
  wingedPrime: { pattern: ['wingedPrime'] },
  zoanthropes: { leader: 'neurothrope', pattern: ['zoanthrope'] },
  carnifexes: { pattern: ['carnifex'] },
  barbgaunts: { pattern: ['barbgaunt'] },
  overlord: { pattern: ['overlord'] },
  necronWarriors: { pattern: ['necronWarrior'] },
  skorpekhDestroyers: { pattern: ['skorpekh'] },
  scarabSwarms: { pattern: ['scarab'] },
  royalWarden: { pattern: ['royalWarden'] },
  immortals: { pattern: ['immortal'] },
  lychguard: { pattern: ['lychguard'] },
  canoptekWraiths: { pattern: ['canoptekWraith'] },
  farseer: { pattern: ['farseer'] },
  guardianDefenders: { pattern: [...Array<string>(10).fill('guardian'), 'heavyPlatform'] },
  direAvengers: { leader: 'exarch', pattern: ['direAvenger'] },
  windriders: { pattern: ['windrider', 'windriderLaser', 'windriderCannon'] },
  autarch: { pattern: ['autarch'] },
  aeldariRangers: { pattern: ['aeldariRanger'] },
  wraithguard: { pattern: ['wraithguard'] },
  swoopingHawks: { leader: 'hawkExarch', pattern: ['swoopingHawk'] },
  techDominus: { pattern: ['techDominus'] },
  techManipulus: { pattern: ['techManipulus'] },
  techEnginseer: { pattern: ['techEnginseer'] },
  belisariusCawl: { pattern: ['belisariusCawl'] },
  rangers: { leader: 'rangerAlpha', pattern: ['ranger', 'ranger', 'rangerArc', 'ranger', 'ranger', 'rangerCaliver', 'ranger', 'rangerOmnispex', 'ranger'] },
  vanguard: { leader: 'vanguardAlpha', pattern: ['vanguard', 'vanguard', 'vanguardArc', 'vanguard', 'vanguard', 'vanguardCaliver', 'vanguard', 'vanguard', 'vanguard'] },
  breachers: { pattern: ['breacher', 'breacherTorsion', 'breacherHydraulic'] },
  destroyers: { pattern: ['destroyer', 'destroyer', 'destroyerCulverin'] },
  sicarians: { leader: 'sicarianPrinceps', pattern: ['sicarian', 'sicarianTaser'] },
  kastelans: { pattern: ['kastelanGun', 'kastelan'] },
  sulphurhounds: { leader: 'sulphurhoundAlpha', pattern: ['sulphurhound', 'sulphurhound', 'sulphurhoundCarbine'] },
  ironstriders: { pattern: ['ironstrider'] },
  onager: { pattern: ['onager'] },
  electroPriests: { pattern: ['electroPriest'] },
  dunerider: { pattern: ['dunerider'] },
  rhino: { pattern: ['rhino'] },
  predatorAnnihilator: { pattern: ['predatorAnnihilator'] },
  trukk: { pattern: ['trukk'] },
  battlewagon: { pattern: ['battlewagon'] },
  ghostArk: { pattern: ['ghostArk'] },
  doomsdayArk: { pattern: ['doomsdayArk'] },
  waveSerpent: { pattern: ['waveSerpent'] },
  firePrism: { pattern: ['firePrism'] },
  exocrine: { pattern: ['exocrine'] },
  tyrannofex: { pattern: ['tyrannofex'] },
  shieldCaptain: { pattern: ['shieldCaptain'] },
  bladeChampion: { pattern: ['bladeChampion'] },
  sentinelGuard: { pattern: ['sentinelGuard'] },
  custodianGuard: { pattern: ['custodianGuard'] },
  custodianWardens: { pattern: ['custodianWarden'] },
  allarus: { pattern: ['allarus'] },
  venatari: { pattern: ['venatari'] },
  contemptorAchillus: { pattern: ['contemptorAchillus'] },
  contemptorGalatus: { pattern: ['contemptorGalatus'] },
  chaosLord: { pattern: ['chaosLord'] },
  darkApostle: { leader: 'darkApostle', pattern: ['darkDisciple'] },
  masterOfPossession: { pattern: ['masterOfPossession'] },
  legionaries: { leader: 'aspiringChampion', pattern: ['legionary', 'legionary', 'legionaryHeavyBolter', 'legionary', 'legionary', 'legionary', 'legionaryMelta', 'legionary', 'legionary'] },
  chosen: { pattern: ['chosen'] },
  cultistMob: { pattern: ['cultist'] },
  possessed: { pattern: ['possessed'] },
  chaosTerminators: { pattern: ['chaosTerminator'] },
  havocs: { leader: 'havocChampion', pattern: ['havocAutocannon', 'havocAutocannon', 'havocLascannon', 'havocLascannon'] },
  helbrute: { pattern: ['helbrute'] },
  forgefiend: { pattern: ['forgefiend'] },
  chaosRhino: { pattern: ['chaosRhino'] },
  commanderEnforcer: { pattern: ['commanderEnforcerCloudspear'] },
  commanderColdstar: { pattern: ['commanderColdstarMarker'] },
  cadreFireblade: { pattern: ['cadreFireblade'] },
  ethereal: { pattern: ['ethereal'] },
  strikeTeam: { leader: 'strikeShasui', pattern: ['fireWarrior'] },
  breacherTeam: { leader: 'breacherShasui', pattern: ['breacherWarrior'] },
  pathfinderTeam: { leader: 'pathfinderShasui', pattern: ['pathfinderRail', 'pathfinder', 'pathfinder', 'pathfinderRail', 'pathfinder', 'pathfinder', 'pathfinderRail', 'pathfinder', 'pathfinder'] },
  stealthBattlesuits: { leader: 'stealthShasvre', pattern: ['stealthSuit'] },
  crisisFireknife: { pattern: ['fireknife'] },
  crisisStarscythe: { pattern: ['starscythe'] },
  crisisSunforge: { pattern: ['sunforge'] },
  broadsides: { pattern: ['broadside'] },
  krootCarnivores: { leader: 'longQuill', pattern: ['krootCarnivore'] },
  hammerhead: { pattern: ['hammerhead'] },
  devilfish: { pattern: ['devilfish'] },
  ghostkeel: { pattern: ['ghostkeel'] },
  riptide: { pattern: ['riptide'] },
}

/** Model profile ids of a unit of `size` models, with the chosen wargear if any. */
export function composeUnit(datasheetId: string, size: number, loadout?: Loadout): string[] {
  const spec = WARGEAR[datasheetId]
  if (spec && loadout) return composeLoadout(spec, size, loadout)
  const c = COMPOSITION[datasheetId]
  if (!c) throw new Error(tr('No datasheet for “{datasheetId}”.', { datasheetId }))
  const out = c.leader ? [c.leader] : []
  for (let i = 0; out.length < size; i++) out.push(c.pattern[i % c.pattern.length])
  return out
}

/** Cost of each entry in list order (copies of the same datasheet are numbered in that order). */
export function entryCosts(list: ArmyList): number[] {
  const seen: Record<string, number> = {}
  return list.units.map((e) => {
    seen[e.datasheetId] = (seen[e.datasheetId] ?? 0) + 1
    return listedCost(e.datasheetId, e.size, seen[e.datasheetId]) ?? 0
  })
}

export const listPoints = (list: ArmyList) => entryCosts(list).reduce((a, b) => a + b, 0)

/**
 * Which unit each entry joins (core rules 19, 25.04): the index of its bodyguard unit, or null. A character with its own
 * choice (`attachTo`) gets it when it is legal; the others are placed by the game: each joins a unit its datasheet lists
 * that has no character of its kind yet, preferring a unit with no character at all, then the biggest, then the first.
 * A unit takes one Leader and one Support.
 */
export function attachments(list: ArmyList): (number | null)[] {
  const out: (number | null)[] = list.units.map(() => null)
  const taken = new Set<string>()
  const busy = (j: number) => out.some((t) => t === j)
  const fits = (i: number, j: number) => {
    const e = list.units[i], b = list.units[j]
    return !!b && j !== i && !isCharacterDatasheet(b.datasheetId) && canLead(e.datasheetId, b.datasheetId) && !taken.has(`${j}:${attachKind(e.datasheetId)}`)
  }
  const join = (i: number, j: number) => {
    out[i] = j
    taken.add(`${j}:${attachKind(list.units[i].datasheetId)}`)
  }
  list.units.forEach((e, i) => {
    if (typeof e.attachTo === 'number' && isCharacterDatasheet(e.datasheetId) && fits(i, e.attachTo)) join(i, e.attachTo)
  })
  list.units.forEach((e, i) => {
    if (e.attachTo !== undefined || !isCharacterDatasheet(e.datasheetId)) return
    const pick = list.units
      .map((b, j) => ({ j, free: !busy(j), size: b.size }))
      .filter((c) => fits(i, c.j))
      .sort((a, b) => Number(b.free) - Number(a.free) || b.size - a.size || a.j - b.j)[0]
    if (pick) join(i, pick.j)
  })
  return out
}

/** The list without entry `i`; the characters' choices keep pointing at the same units. */
export function withoutEntry(list: ArmyList, i: number): ArmyList {
  const units = list.units.filter((_, k) => k !== i).map((e) => {
    if (typeof e.attachTo !== 'number') return e
    const { attachTo, ...rest } = e
    // its unit is gone: the game picks one again
    if (attachTo === i) return rest
    return { ...rest, attachTo: attachTo > i ? attachTo - 1 : attachTo }
  })
  return { ...list, units }
}

/** Everything that makes the list unplayable, in Russian; empty when it is fine. */
export function listProblems(faction: PlayerId, list: ArmyList): string[] {
  const out: string[] = []
  if (!list.units.length) out.push(tr('The army has no units.'))
  const counts: Record<string, number> = {}
  for (const e of list.units) {
    const ds = DATASHEETS[e.datasheetId]
    if (!ds || ds.faction !== faction) {
      out.push(tr('Unit “{datasheetId}” is not from this faction.', { datasheetId: e.datasheetId }))
      continue
    }
    if (!legalSizes(e.datasheetId).includes(e.size)) out.push(tr('{shortName}: size {size} is not from the handbook (allowed: {list}).', { shortName: shortName(e.datasheetId), size: e.size, list: legalSizes(e.datasheetId).join(tr(' or ')) }))
    if (e.loadout) for (const p of loadoutProblems(e.datasheetId, e.size, e.loadout)) out.push(`${shortName(e.datasheetId)}: ${p}`)
    counts[e.datasheetId] = (counts[e.datasheetId] ?? 0) + 1
  }
  for (const [id, n] of Object.entries(counts))
    if (n > maxCopies(id)) out.push(tr('{shortName}: no more than {maxCopies} units (currently {n}).', { shortName: shortName(id), maxCopies: maxCopies(id), n }))
  const pts = listPoints(list)
  if (pts > list.limit) out.push(tr('Over the points limit: {pts} of {limit}.', { pts, limit: list.limit }))
  const joined = attachments(list)
  list.units.forEach((e, i) => {
    if (!DATASHEETS[e.datasheetId] || !isCharacterDatasheet(e.datasheetId)) return
    if (typeof e.attachTo === 'number' && joined[i] === null)
      out.push(tr('{shortName} cannot join that unit: it is not on its list, or the unit already has a character of this kind.', { shortName: shortName(e.datasheetId) }))
    else if (attachKind(e.datasheetId) === 'support' && joined[i] === null)
      out.push(tr('{shortName} (Support) must join a unit: {list}.', { shortName: shortName(e.datasheetId), list: leadsOf(e.datasheetId).map(shortName).join(', ') }))
  })
  return out
}

const u = (datasheetId: string, size: number, copies = 1): ListEntry[] => Array.from({ length: copies }, () => ({ datasheetId, size }))

/** Ready-made lists for every faction at every limit (each one is legal, within its limit and fits every deployment map; see tests). */
export const PRESETS: Record<PlayerId, Record<PointsLimit, ListEntry[]>> = {
  marines: {
    500: [...u('captain', 1), ...u('lieutenant', 1), ...u('intercessors', 5), ...u('hellblasters', 5), ...u('infernus', 5), ...u('bladeguard', 3)],
    1000: [...u('captain', 1), ...u('lieutenant', 1, 2), ...u('intercessors', 10), ...u('hellblasters', 10), ...u('infernus', 5), ...u('bladeguard', 6), ...u('redemptor', 1)],
    1500: [...u('captain', 1), ...u('lieutenant', 1, 2), ...u('intercessors', 10, 2), ...u('assaultIntercessors', 10), ...u('hellblasters', 10), ...u('infernus', 5, 2), ...u('bladeguard', 6), ...u('redemptor', 1), ...u('predatorAnnihilator', 1)],
    2000: [...u('captain', 1), ...u('lieutenant', 1, 3), ...u('intercessors', 10, 2), ...u('assaultIntercessors', 10), ...u('hellblasters', 10), ...u('hellblasters', 5), ...u('infernus', 10), ...u('bladeguard', 6), ...u('redemptor', 1, 2), ...u('predatorAnnihilator', 1, 2)],
    2500: [...u('captain', 1, 2), ...u('lieutenant', 1, 2), ...u('intercessors', 10, 3), ...u('assaultIntercessors', 10, 2), ...u('hellblasters', 10), ...u('hellblasters', 5), ...u('infernus', 10), ...u('infernus', 5), ...u('bladeguard', 6), ...u('bladeguard', 3), ...u('redemptor', 1, 2), ...u('predatorAnnihilator', 1, 2)],
  },
  orks: {
    500: [...u('warboss', 1), ...u('boyz', 20), ...u('nobz', 5), ...u('kommandos', 10), ...u('gretchin', 10)],
    1000: [...u('warboss', 1), ...u('boyz', 20, 2), ...u('boyz', 10), ...u('nobz', 5), ...u('kommandos', 10), ...u('gretchin', 20), ...u('deffDread', 1, 2)],
    1500: [...u('warboss', 1, 2), ...u('boyz', 20, 3), ...u('nobz', 10), ...u('nobz', 5), ...u('kommandos', 10), ...u('gretchin', 20), ...u('deffDread', 1, 2), ...u('battlewagon', 1)],
    2000: [...u('warboss', 1, 2), ...u('boyz', 20, 5), ...u('nobz', 10), ...u('nobz', 5), ...u('kommandos', 10), ...u('gretchin', 20, 2), ...u('deffDread', 1, 3), ...u('battlewagon', 1)],
    2500: [...u('warboss', 1, 3), ...u('boyz', 20, 6), ...u('nobz', 10), ...u('nobz', 5), ...u('kommandos', 10, 2), ...u('gretchin', 20), ...u('gretchin', 10), ...u('deffDread', 1, 3), ...u('battlewagon', 1, 2)],
  },
  tyranids: {
    500: [...u('wingedPrime', 1), ...u('tyranidWarriors', 3), ...u('termagants', 20), ...u('zoanthropes', 3), ...u('carnifexes', 1), ...u('barbgaunts', 5)],
    1000: [...u('hiveTyrant', 1), ...u('wingedPrime', 1), ...u('tyranidWarriors', 6), ...u('termagants', 20), ...u('hormagaunts', 20), ...u('zoanthropes', 3), ...u('carnifexes', 2), ...u('barbgaunts', 10)],
    1500: [...u('hiveTyrant', 1), ...u('wingedPrime', 1), ...u('tyranidWarriors', 6), ...u('termagants', 20), ...u('hormagaunts', 20, 2), ...u('zoanthropes', 3), ...u('carnifexes', 2), ...u('barbgaunts', 10), ...u('barbgaunts', 5), ...u('exocrine', 1), ...u('tyrannofex', 1)],
    2000: [...u('hiveTyrant', 1, 2), ...u('wingedPrime', 1, 2), ...u('tyranidWarriors', 6), ...u('termagants', 20, 2), ...u('hormagaunts', 20), ...u('zoanthropes', 6), ...u('carnifexes', 2), ...u('barbgaunts', 10), ...u('barbgaunts', 5), ...u('exocrine', 1), ...u('tyrannofex', 1, 2)],
    2500: [...u('hiveTyrant', 1, 2), ...u('wingedPrime', 1, 2), ...u('tyranidWarriors', 6, 2), ...u('termagants', 20, 2), ...u('hormagaunts', 20, 2), ...u('zoanthropes', 6), ...u('carnifexes', 2, 2), ...u('barbgaunts', 10), ...u('exocrine', 1, 2), ...u('tyrannofex', 1, 2)],
  },
  necrons: {
    500: [...u('overlord', 1), ...u('royalWarden', 1), ...u('immortals', 10), ...u('lychguard', 5), ...u('canoptekWraiths', 3), ...u('scarabSwarms', 3)],
    1000: [...u('overlord', 1), ...u('royalWarden', 1), ...u('necronWarriors', 20), ...u('immortals', 10, 2), ...u('lychguard', 10), ...u('canoptekWraiths', 3), ...u('skorpekhDestroyers', 3), ...u('scarabSwarms', 3)],
    1500: [...u('overlord', 1), ...u('royalWarden', 1), ...u('necronWarriors', 20), ...u('immortals', 10, 2), ...u('lychguard', 10), ...u('canoptekWraiths', 3), ...u('skorpekhDestroyers', 6), ...u('scarabSwarms', 3), ...u('doomsdayArk', 1, 2)],
    2000: [...u('overlord', 1, 2), ...u('royalWarden', 1), ...u('necronWarriors', 20, 2), ...u('immortals', 10, 2), ...u('immortals', 5), ...u('lychguard', 10, 2), ...u('canoptekWraiths', 3), ...u('skorpekhDestroyers', 6), ...u('scarabSwarms', 3), ...u('doomsdayArk', 1, 2)],
    2500: [...u('overlord', 1, 2), ...u('royalWarden', 1, 2), ...u('necronWarriors', 20, 2), ...u('immortals', 10, 3), ...u('lychguard', 10, 2), ...u('canoptekWraiths', 6), ...u('skorpekhDestroyers', 6), ...u('scarabSwarms', 6), ...u('doomsdayArk', 1, 3)],
  },
  aeldari: {
    500: [...u('farseer', 1), ...u('autarch', 1), ...u('guardianDefenders', 11), ...u('aeldariRangers', 5), ...u('swoopingHawks', 5), ...u('direAvengers', 5)],
    1000: [...u('farseer', 1), ...u('autarch', 1), ...u('guardianDefenders', 11, 2), ...u('aeldariRangers', 10), ...u('aeldariRangers', 5), ...u('wraithguard', 5), ...u('swoopingHawks', 5), ...u('direAvengers', 10), ...u('windriders', 3)],
    1500: [...u('farseer', 1), ...u('autarch', 1), ...u('guardianDefenders', 11, 3), ...u('aeldariRangers', 10), ...u('wraithguard', 5, 2), ...u('swoopingHawks', 5), ...u('direAvengers', 10), ...u('direAvengers', 5), ...u('windriders', 6), ...u('firePrism', 1)],
    2000: [...u('farseer', 1, 2), ...u('autarch', 1), ...u('guardianDefenders', 11, 3), ...u('aeldariRangers', 10), ...u('aeldariRangers', 5), ...u('wraithguard', 5, 2), ...u('swoopingHawks', 10), ...u('direAvengers', 10, 2), ...u('windriders', 6), ...u('windriders', 3), ...u('firePrism', 1, 2)],
    2500: [...u('farseer', 1, 2), ...u('autarch', 1, 2), ...u('guardianDefenders', 11, 4), ...u('aeldariRangers', 10), ...u('aeldariRangers', 5, 2), ...u('wraithguard', 5, 3), ...u('swoopingHawks', 10), ...u('direAvengers', 10, 2), ...u('windriders', 6, 2), ...u('firePrism', 1, 2)],
  },
  adeptus_mechanicus: {
    500: [...u('techDominus', 1), ...u('rangers', 10), ...u('vanguard', 10), ...u('breachers', 3), ...u('destroyers', 3)],
    1000: [...u('techDominus', 1), ...u('techManipulus', 1), ...u('rangers', 10, 2), ...u('vanguard', 10), ...u('breachers', 3), ...u('destroyers', 3, 2), ...u('sicarians', 5), ...u('kastelans', 2)],
    1500: [...u('techDominus', 1), ...u('techManipulus', 1), ...u('rangers', 10, 2), ...u('vanguard', 10, 2), ...u('breachers', 3), ...u('destroyers', 3, 2), ...u('sicarians', 5), ...u('kastelans', 2), ...u('onager', 1, 2), ...u('ironstriders', 1), ...u('sulphurhounds', 3)],
    2000: [...u('techDominus', 1), ...u('techManipulus', 1), ...u('rangers', 10, 3), ...u('vanguard', 10, 2), ...u('breachers', 3, 2), ...u('destroyers', 3, 2), ...u('sicarians', 5, 2), ...u('kastelans', 2), ...u('onager', 1, 2), ...u('ironstriders', 2), ...u('electroPriests', 5), ...u('sulphurhounds', 6)],
    2500: [...u('techDominus', 1), ...u('techManipulus', 1, 2), ...u('rangers', 10, 4), ...u('vanguard', 10, 3), ...u('breachers', 3, 2), ...u('destroyers', 3, 3), ...u('sicarians', 5), ...u('kastelans', 2, 2), ...u('onager', 1, 2), ...u('ironstriders', 2), ...u('electroPriests', 10), ...u('sulphurhounds', 6)],
  },
  // Adeptus Custodes: 1500 is exactly the Combat Patrol box of 2026 (Shield-Captain, 2×3 Sentinel Guard, 3 Venatari,
  // Contemptor-Achillus), about 1170 points; the other limits grow around it
  adeptus_custodes: {
    500: [...u('shieldCaptain', 1), ...u('sentinelGuard', 3)],
    1000: [...u('shieldCaptain', 1), ...u('sentinelGuard', 3, 2), ...u('contemptorAchillus', 1)],
    1500: [...u('shieldCaptain', 1), ...u('sentinelGuard', 3, 2), ...u('venatari', 3), ...u('contemptorAchillus', 1)],
    2000: [...u('shieldCaptain', 1), ...u('bladeChampion', 1), ...u('sentinelGuard', 3, 2), ...u('custodianGuard', 3), ...u('venatari', 3), ...u('custodianWardens', 3), ...u('contemptorAchillus', 1)],
    2500: [...u('shieldCaptain', 1), ...u('bladeChampion', 1), ...u('sentinelGuard', 3, 2), ...u('custodianGuard', 3), ...u('venatari', 3), ...u('custodianWardens', 3), ...u('allarus', 3), ...u('contemptorAchillus', 1), ...u('contemptorGalatus', 1)],
  },
  chaos_space_marines: {
    500: [...u('chaosLord', 1), ...u('legionaries', 10), ...u('cultistMob', 10), ...u('helbrute', 1)],
    1000: [...u('chaosLord', 1), ...u('darkApostle', 3), ...u('legionaries', 10, 2), ...u('cultistMob', 10), ...u('possessed', 5), ...u('havocs', 5), ...u('helbrute', 1)],
    1500: [...u('chaosLord', 1), ...u('darkApostle', 3), ...u('masterOfPossession', 1), ...u('legionaries', 10, 2), ...u('cultistMob', 20), ...u('possessed', 5), ...u('havocs', 5), ...u('chaosTerminators', 5), ...u('helbrute', 1), ...u('forgefiend', 1)],
    2000: [...u('chaosLord', 1), ...u('darkApostle', 3), ...u('masterOfPossession', 1), ...u('legionaries', 10, 3), ...u('chosen', 5), ...u('cultistMob', 20), ...u('possessed', 10), ...u('havocs', 5), ...u('chaosTerminators', 5), ...u('helbrute', 1, 2), ...u('forgefiend', 1)],
    2500: [...u('chaosLord', 1, 2), ...u('darkApostle', 3), ...u('masterOfPossession', 1), ...u('legionaries', 10, 3), ...u('chosen', 5), ...u('cultistMob', 20), ...u('cultistMob', 10), ...u('possessed', 10), ...u('havocs', 5), ...u('chaosTerminators', 5, 2), ...u('helbrute', 1, 2), ...u('forgefiend', 1, 2)],
  },
  tau_empire: {
    500: [...u('commanderEnforcer', 1), ...u('cadreFireblade', 1), ...u('strikeTeam', 10), ...u('breacherTeam', 10), ...u('pathfinderTeam', 10), ...u('crisisFireknife', 3)],
    1000: [...u('commanderEnforcer', 1), ...u('cadreFireblade', 1), ...u('ethereal', 1), ...u('strikeTeam', 10, 2), ...u('breacherTeam', 10), ...u('pathfinderTeam', 10), ...u('stealthBattlesuits', 5), ...u('crisisFireknife', 3), ...u('broadsides', 1), ...u('krootCarnivores', 10), ...u('hammerhead', 1)],
    1500: [...u('commanderEnforcer', 1), ...u('commanderColdstar', 1), ...u('cadreFireblade', 1), ...u('ethereal', 1), ...u('strikeTeam', 10, 2), ...u('breacherTeam', 10), ...u('pathfinderTeam', 10), ...u('stealthBattlesuits', 5), ...u('crisisFireknife', 3), ...u('crisisStarscythe', 3), ...u('broadsides', 2), ...u('krootCarnivores', 10), ...u('hammerhead', 1), ...u('devilfish', 1), ...u('ghostkeel', 1)],
    2000: [...u('commanderEnforcer', 1), ...u('commanderColdstar', 1), ...u('cadreFireblade', 1), ...u('ethereal', 1), ...u('strikeTeam', 10, 2), ...u('breacherTeam', 10), ...u('pathfinderTeam', 10, 2), ...u('stealthBattlesuits', 5), ...u('crisisFireknife', 3), ...u('crisisStarscythe', 3), ...u('crisisSunforge', 3), ...u('broadsides', 2), ...u('krootCarnivores', 20), ...u('hammerhead', 1), ...u('devilfish', 1), ...u('ghostkeel', 1), ...u('riptide', 1)],
    2500: [...u('commanderEnforcer', 1), ...u('commanderColdstar', 1), ...u('cadreFireblade', 1, 2), ...u('ethereal', 1), ...u('strikeTeam', 10, 3), ...u('breacherTeam', 10), ...u('pathfinderTeam', 10, 2), ...u('stealthBattlesuits', 5, 2), ...u('crisisFireknife', 3), ...u('crisisStarscythe', 3), ...u('crisisSunforge', 3), ...u('broadsides', 3), ...u('krootCarnivores', 20), ...u('hammerhead', 1, 2), ...u('devilfish', 1, 2), ...u('ghostkeel', 1), ...u('riptide', 1)],
  },
}

export const presetList = (faction: PlayerId, limit: PointsLimit): ArmyList => ({ limit, units: PRESETS[faction][limit].map((e) => ({ ...e })) })

/** A list read back from storage, or null if it is not a well-formed list of known datasheets. */
export function parseArmyList(raw: unknown): ArmyList | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { limit?: unknown; units?: unknown }
  if (!POINTS_LIMITS.includes(r.limit as PointsLimit) || !Array.isArray(r.units)) return null
  const units: ListEntry[] = []
  for (const e of r.units) {
    if (!e || typeof e !== 'object') return null
    const { datasheetId, size, loadout, attachTo } = e as { datasheetId?: unknown; size?: unknown; loadout?: unknown; attachTo?: unknown }
    if (typeof datasheetId !== 'string' || !DATASHEETS[datasheetId] || typeof size !== 'number') return null
    const lo = parseLoadout(loadout)
    const at = attachTo === null || (typeof attachTo === 'number' && Number.isInteger(attachTo) && attachTo >= 0) ? { attachTo: attachTo as number | null } : {}
    units.push({ ...(lo && WARGEAR[datasheetId] ? { datasheetId, size, loadout: lo } : { datasheetId, size }), ...at })
  }
  return { limit: r.limit as PointsLimit, units, ...((raw as { noDetachment?: unknown }).noDetachment === true ? { noDetachment: true as const } : {}) }
}

/** A stored loadout, or null when absent or malformed (the unit then keeps its default equipment). */
function parseLoadout(raw: unknown): Loadout | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as { leader?: unknown; counts?: unknown; slots?: unknown }
  if (r.leader !== undefined && typeof r.leader !== 'string') return null
  if (!r.counts || typeof r.counts !== 'object') return null
  const counts: Record<string, number> = {}
  for (const [k, v] of Object.entries(r.counts as Record<string, unknown>)) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) return null
    counts[k] = v
  }
  // optional wargear slots of a vehicle: slot id → choice id (data/vehicles.ts)
  if (r.slots !== undefined && (!r.slots || typeof r.slots !== 'object')) return null
  const slots: Record<string, string> = {}
  for (const [k, v] of Object.entries((r.slots ?? {}) as Record<string, unknown>)) {
    if (typeof v !== 'string') return null
    slots[k] = v
  }
  return { ...(typeof r.leader === 'string' ? { leader: r.leader } : {}), counts, ...(Object.keys(slots).length ? { slots } : {}) }
}

/** Per-faction lists from storage; a list whose datasheets belong to another faction is dropped. */
export function parseArmies(raw: unknown): Partial<Record<PlayerId, ArmyList>> {
  const out: Partial<Record<PlayerId, ArmyList>> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const f of FACTIONS) {
    const list = parseArmyList((raw as Record<string, unknown>)[f])
    if (list && list.units.every((e) => DATASHEETS[e.datasheetId].faction === f)) out[f] = list
  }
  return out
}

/** Sanity check for the data: every composed profile exists. Used by tests. */
export const unknownProfiles = () =>
  Object.keys(COMPOSITION).flatMap((id) => legalSizes(id).flatMap((n) => composeUnit(id, n).filter((p) => !PROFILES[p]).map((p) => `${id}: ${p}`)))
