import type { UnitState } from '../types'
import { tr } from '../../i18n/index'

/** One row of the Munitorum Field Manual: a unit of exactly `models` models costs `points`. */
export interface PointsBracket {
  models: number
  points: number
}

/** Where the numbers come from; shown in the UI next to army totals. */
export const POINTS_SOURCE = {
  name: 'Munitorum Field Manual (Dakkapedia)',
  url: 'https://dakkapedia.com',
  updated: '2026-06-17',
}

/**
 * Unit costs by datasheet id: the price of the first copy. Some units cost more from the 2nd/3rd
 * copy onward; those prices are in `POINTS_LATER` and apply to army lists (see army/armyList.ts).
 */
export const POINTS: Record<string, PointsBracket[]> = {
  // Space Marines
  lieutenant: [{ models: 1, points: 45 }],
  intercessors: [{ models: 5, points: 80 }, { models: 10, points: 150 }],
  assaultIntercessors: [{ models: 5, points: 75 }, { models: 10, points: 150 }],
  redemptor: [{ models: 1, points: 195 }],
  captain: [{ models: 1, points: 80 }],
  hellblasters: [{ models: 5, points: 110 }, { models: 10, points: 220 }],
  infernus: [{ models: 5, points: 85 }, { models: 10, points: 170 }],
  bladeguard: [{ models: 3, points: 80 }, { models: 6, points: 160 }],
  // Orks
  boyz: [{ models: 10, points: 75 }, { models: 20, points: 150 }],
  deffDread: [{ models: 1, points: 110 }],
  warboss: [{ models: 1, points: 75 }],
  nobz: [{ models: 5, points: 105 }, { models: 10, points: 210 }],
  // Dakkapedia lists 11 / 22 models (Runtherd included in an older composition); the 11th-edition datasheet is 10–20 Gretchin
  gretchin: [{ models: 10, points: 45 }, { models: 20, points: 80 }],
  kommandos: [{ models: 10, points: 120 }],
  // Tyranids
  hiveTyrant: [{ models: 1, points: 195 }],
  termagants: [{ models: 10, points: 60 }, { models: 20, points: 110 }],
  hormagaunts: [{ models: 10, points: 70 }, { models: 20, points: 120 }],
  tyranidWarriors: [{ models: 3, points: 60 }, { models: 6, points: 120 }],
  wingedPrime: [{ models: 1, points: 65 }],
  zoanthropes: [{ models: 3, points: 100 }, { models: 6, points: 200 }],
  carnifexes: [{ models: 1, points: 90 }, { models: 2, points: 180 }],
  barbgaunts: [{ models: 5, points: 55 }, { models: 10, points: 110 }],
  // Necrons
  overlord: [{ models: 1, points: 90 }],
  necronWarriors: [{ models: 10, points: 80 }, { models: 20, points: 190 }],
  skorpekhDestroyers: [{ models: 3, points: 85 }, { models: 6, points: 170 }],
  scarabSwarms: [{ models: 3, points: 40 }, { models: 6, points: 80 }],
  royalWarden: [{ models: 1, points: 50 }],
  immortals: [{ models: 5, points: 70 }, { models: 10, points: 140 }],
  lychguard: [{ models: 5, points: 80 }, { models: 10, points: 160 }],
  canoptekWraiths: [{ models: 3, points: 95 }, { models: 6, points: 220 }],
  // Aeldari (10 Guardians + the Heavy Weapon Platform = 11 models)
  farseer: [{ models: 1, points: 70 }],
  guardianDefenders: [{ models: 11, points: 90 }],
  direAvengers: [{ models: 5, points: 75 }, { models: 10, points: 150 }],
  windriders: [{ models: 3, points: 80 }, { models: 6, points: 160 }],
  autarch: [{ models: 1, points: 85 }],
  aeldariRangers: [{ models: 5, points: 60 }, { models: 10, points: 110 }],
  wraithguard: [{ models: 5, points: 145 }],
  swoopingHawks: [{ models: 5, points: 100 }, { models: 10, points: 190 }],
  // Adeptus Mechanicus
  techDominus: [{ models: 1, points: 65 }],
  techManipulus: [{ models: 1, points: 60 }],
  techEnginseer: [{ models: 1, points: 55 }],
  belisariusCawl: [{ models: 1, points: 220 }],
  rangers: [{ models: 10, points: 85 }],
  vanguard: [{ models: 10, points: 90 }],
  breachers: [{ models: 3, points: 150 }, { models: 6, points: 320 }],
  destroyers: [{ models: 3, points: 100 }, { models: 6, points: 210 }],
  sicarians: [{ models: 5, points: 75 }, { models: 10, points: 155 }],
  kastelans: [{ models: 2, points: 160 }, { models: 4, points: 320 }],
  sulphurhounds: [{ models: 3, points: 55 }, { models: 6, points: 95 }],
  ironstriders: [{ models: 1, points: 80 }, { models: 2, points: 160 }, { models: 3, points: 250 }],
  onager: [{ models: 1, points: 150 }],
  electroPriests: [{ models: 5, points: 60 }, { models: 10, points: 120 }],
  dunerider: [{ models: 1, points: 75 }],
  // Vehicles and monsters (Wahapedia, 13.11.2026): wargear does not change the price here (Tyrannofex acid spray +10 and
  // rupture cannon +20 are not counted, see docs/vehicles.md)
  rhino: [{ models: 1, points: 70 }],
  predatorAnnihilator: [{ models: 1, points: 135 }],
  trukk: [{ models: 1, points: 60 }],
  battlewagon: [{ models: 1, points: 160 }],
  ghostArk: [{ models: 1, points: 100 }],
  doomsdayArk: [{ models: 1, points: 200 }],
  waveSerpent: [{ models: 1, points: 115 }],
  firePrism: [{ models: 1, points: 150 }],
  exocrine: [{ models: 1, points: 135 }],
  tyrannofex: [{ models: 1, points: 170 }],
  // Adeptus Custodes: Dakkapedia (2026-06-17) predates their 11th-edition codex (October 2026), so these are the
  // "YOUR 1ST UNIT COSTS" of Wahapedia's 11th-edition datasheets (book 2.8.1, read 2026-11-28). The Shield-Captain
  // includes his Praesidium Shield (+25).
  shieldCaptain: [{ models: 1, points: 205 }],
  bladeChampion: [{ models: 1, points: 175 }],
  sentinelGuard: [{ models: 3, points: 240 }],
  custodianGuard: [{ models: 3, points: 240 }],
  custodianWardens: [{ models: 2, points: 200 }, { models: 3, points: 295 }],
  allarus: [{ models: 2, points: 180 }, { models: 3, points: 270 }],
  venatari: [{ models: 3, points: 255 }],
  contemptorAchillus: [{ models: 1, points: 230 }],
  contemptorGalatus: [{ models: 1, points: 220 }],
  // Chaos Space Marines: "YOUR (1ST) UNIT COSTS" of Wahapedia's 11th-edition datasheets (App. 2.8.1, read 2026-11-28)
  chaosLord: [{ models: 1, points: 95 }],
  darkApostle: [{ models: 3, points: 70 }],
  masterOfPossession: [{ models: 1, points: 65 }],
  legionaries: [{ models: 5, points: 95 }, { models: 10, points: 180 }],
  chosen: [{ models: 5, points: 140 }, { models: 10, points: 280 }],
  cultistMob: [{ models: 10, points: 50 }, { models: 20, points: 90 }],
  possessed: [{ models: 5, points: 130 }, { models: 10, points: 260 }],
  chaosTerminators: [{ models: 5, points: 185 }, { models: 10, points: 370 }],
  havocs: [{ models: 5, points: 135 }],
  helbrute: [{ models: 1, points: 125 }],
  forgefiend: [{ models: 1, points: 155 }],
  chaosRhino: [{ models: 1, points: 65 }],
  // T'au Empire: "YOUR (1ST) UNIT COSTS" of Wahapedia's 11th-edition datasheets (App. 2.8.1, read 2026-11-28); wargear
  // surcharges (+5 per ion rifle, missile pod, T'au flamer; +15 cyclic ion raker; +25 ion accelerator) are not counted
  commanderEnforcer: [{ models: 1, points: 80 }],
  commanderColdstar: [{ models: 1, points: 95 }],
  cadreFireblade: [{ models: 1, points: 50 }],
  ethereal: [{ models: 1, points: 50 }],
  strikeTeam: [{ models: 10, points: 70 }],
  breacherTeam: [{ models: 10, points: 80 }],
  pathfinderTeam: [{ models: 10, points: 85 }],
  stealthBattlesuits: [{ models: 5, points: 100 }],
  crisisFireknife: [{ models: 3, points: 100 }],
  crisisStarscythe: [{ models: 3, points: 100 }],
  crisisSunforge: [{ models: 3, points: 125 }],
  broadsides: [{ models: 1, points: 75 }, { models: 2, points: 150 }, { models: 3, points: 255 }],
  krootCarnivores: [{ models: 10, points: 65 }, { models: 20, points: 130 }],
  hammerhead: [{ models: 1, points: 150 }],
  devilfish: [{ models: 1, points: 75 }],
  ghostkeel: [{ models: 1, points: 150 }],
  riptide: [{ models: 1, points: 190 }],
}

/**
 * Units that cost more from a later copy on (Field Manual "1st–2nd unit" / "3rd+ unit" rows):
 * copy number `fromCopy` (1-based) and every later one use `brackets`.
 */
export const POINTS_LATER: Record<string, { fromCopy: number; brackets: PointsBracket[] }> = {
  redemptor: { fromCopy: 3, brackets: [{ models: 1, points: 210 }] },
  bladeguard: { fromCopy: 3, brackets: [{ models: 3, points: 90 }, { models: 6, points: 170 }] },
  deffDread: { fromCopy: 3, brackets: [{ models: 1, points: 120 }] },
  nobz: { fromCopy: 3, brackets: [{ models: 5, points: 115 }, { models: 10, points: 220 }] },
  swoopingHawks: { fromCopy: 3, brackets: [{ models: 5, points: 115 }, { models: 10, points: 205 }] },
  canoptekWraiths: { fromCopy: 2, brackets: [{ models: 3, points: 115 }, { models: 6, points: 240 }] },
  skorpekhDestroyers: { fromCopy: 3, brackets: [{ models: 3, points: 95 }, { models: 6, points: 180 }] },
  sicarians: { fromCopy: 3, brackets: [{ models: 5, points: 85 }, { models: 10, points: 165 }] },
  kastelans: { fromCopy: 2, brackets: [{ models: 2, points: 180 }, { models: 4, points: 340 }] },
  ironstriders: { fromCopy: 3, brackets: [{ models: 1, points: 95 }, { models: 2, points: 175 }, { models: 3, points: 265 }] },
  shieldCaptain: { fromCopy: 2, brackets: [{ models: 1, points: 225 }] },
  bladeChampion: { fromCopy: 3, brackets: [{ models: 1, points: 195 }] },
  sentinelGuard: { fromCopy: 4, brackets: [{ models: 3, points: 270 }] },
  custodianGuard: { fromCopy: 4, brackets: [{ models: 3, points: 270 }] },
  custodianWardens: { fromCopy: 2, brackets: [{ models: 2, points: 230 }, { models: 3, points: 325 }] },
  allarus: { fromCopy: 3, brackets: [{ models: 2, points: 210 }, { models: 3, points: 300 }] },
  venatari: { fromCopy: 3, brackets: [{ models: 3, points: 280 }] },
  contemptorAchillus: { fromCopy: 3, brackets: [{ models: 1, points: 260 }] },
  contemptorGalatus: { fromCopy: 3, brackets: [{ models: 1, points: 250 }] },
  chosen: { fromCopy: 3, brackets: [{ models: 5, points: 150 }, { models: 10, points: 290 }] },
  possessed: { fromCopy: 3, brackets: [{ models: 5, points: 150 }, { models: 10, points: 280 }] },
  chaosTerminators: { fromCopy: 3, brackets: [{ models: 5, points: 215 }, { models: 10, points: 400 }] },
  havocs: { fromCopy: 3, brackets: [{ models: 5, points: 145 }] },
  forgefiend: { fromCopy: 3, brackets: [{ models: 1, points: 165 }] },
  chaosRhino: { fromCopy: 4, brackets: [{ models: 1, points: 75 }] },
  pathfinderTeam: { fromCopy: 3, brackets: [{ models: 10, points: 100 }] },
  stealthBattlesuits: { fromCopy: 3, brackets: [{ models: 5, points: 110 }] },
  crisisFireknife: { fromCopy: 3, brackets: [{ models: 3, points: 110 }] },
  crisisStarscythe: { fromCopy: 3, brackets: [{ models: 3, points: 110 }] },
  crisisSunforge: { fromCopy: 3, brackets: [{ models: 3, points: 135 }] },
  broadsides: { fromCopy: 3, brackets: [{ models: 1, points: 95 }, { models: 2, points: 170 }, { models: 3, points: 275 }] },
  hammerhead: { fromCopy: 3, brackets: [{ models: 1, points: 160 }] },
  devilfish: { fromCopy: 4, brackets: [{ models: 1, points: 85 }] },
  ghostkeel: { fromCopy: 3, brackets: [{ models: 1, points: 165 }] },
  riptide: { fromCopy: 3, brackets: [{ models: 1, points: 220 }] },
  dunerider: { fromCopy: 4, brackets: [{ models: 1, points: 85 }] },
  rhino: { fromCopy: 4, brackets: [{ models: 1, points: 80 }] },
  predatorAnnihilator: { fromCopy: 3, brackets: [{ models: 1, points: 145 }] },
  trukk: { fromCopy: 4, brackets: [{ models: 1, points: 70 }] },
  battlewagon: { fromCopy: 3, brackets: [{ models: 1, points: 180 }] },
  doomsdayArk: { fromCopy: 3, brackets: [{ models: 1, points: 230 }] },
  waveSerpent: { fromCopy: 4, brackets: [{ models: 1, points: 125 }] },
  exocrine: { fromCopy: 3, brackets: [{ models: 1, points: 145 }] },
  tyrannofex: { fromCopy: 3, brackets: [{ models: 1, points: 180 }] },
}

/** Unit sizes the Field Manual lists for a datasheet. */
export const legalSizes = (datasheetId: string): number[] => (POINTS[datasheetId] ?? []).map((b) => b.models)

/** Exact cost of the `copy`-th unit (1-based) of a datasheet at a listed size, or null for an unlisted size. */
export function listedCost(datasheetId: string, models: number, copy = 1): number | null {
  const later = POINTS_LATER[datasheetId]
  const brackets = later && copy >= later.fromCopy ? later.brackets : POINTS[datasheetId]
  return brackets?.find((b) => b.models === models)?.points ?? null
}

export interface UnitCost {
  points: number
  /** false when the unit size is not in the Field Manual and the cost is pro-rated per model */
  exact: boolean
}

/**
 * Cost of the `copy`-th unit (1-based) of a datasheet with `models` models. A size that the Field
 * Manual lists costs exactly that; any other size (e.g. the Introductory Set's 6 Boyz) is pro-rated
 * from the smallest bracket.
 */
export function unitPoints(datasheetId: string, models: number, copy = 1): UnitCost {
  const brackets = POINTS[datasheetId]
  if (!brackets?.length) return { points: 0, exact: false }
  const listed = listedCost(datasheetId, models, copy)
  if (listed !== null) return { points: listed, exact: true }
  const base = brackets[0]
  return { points: Math.round((base.points / base.models) * models), exact: false }
}

/** Indicative per-model cost: the unit cost split evenly between its models. */
export function pointsPerModel(datasheetId: string, models: number, copy = 1): number {
  return models > 0 ? Math.round(unitPoints(datasheetId, models, copy).points / models) : 0
}

/** Which copy of its datasheet `u` is among its owner's units (1-based, in roster order). */
export const copyIndex = (units: UnitState[], u: UnitState) =>
  units.filter((x) => x.owner === u.owner && x.datasheetId === u.datasheetId).indexOf(u) + 1 || 1

/** The datasheets a unit was mustered from, with their model counts: its own, then each attached character's. */
function pieces(u: UnitState): { id: string; models: number }[] {
  const chars = (u.attached ?? []).map((p) => ({ id: p.datasheetId, models: p.models.length }))
  return [{ id: u.datasheetId, models: u.startingModels - chars.reduce((a, c) => a + c.models, 0) }, ...chars]
}

/** Cost of `u` as it was mustered: its own datasheet and every character attached to it. Copies of a datasheet are
 * numbered in roster order among the owner's `units`, characters inside units included. */
export function unitCost(units: UnitState[], u: UnitState): UnitCost {
  const seen: Record<string, number> = {}
  let points = 0, exact = true
  const roster = units.includes(u) ? units.filter((x) => x.owner === u.owner) : [u]
  for (const x of roster)
    for (const p of pieces(x)) {
      seen[p.id] = (seen[p.id] ?? 0) + 1
      if (x !== u) continue
      const c = unitPoints(p.id, p.models, seen[p.id])
      points += c.points
      exact &&= c.exact
    }
  return { points, exact }
}

/** Army cost from the units as they were mustered (casualties do not change the list cost). */
export function armyPoints(units: UnitState[]): UnitCost {
  return units.reduce<UnitCost>(
    (sum, u) => {
      const c = unitCost(units, u)
      return { points: sum.points + c.points, exact: sum.exact && c.exact }
    },
    { points: 0, exact: true },
  )
}

/** "475 pts" or "≈ 45 pts" when the cost is pro-rated. */
export const fmtPoints = (c: UnitCost) => tr('{value}{points} pts', { value: c.exact ? '' : '≈ ', points: c.points })
