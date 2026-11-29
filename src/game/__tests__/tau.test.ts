import { describe, expect, it } from 'vitest'
import { composeUnit, listPoints, presetList } from '../army/armyList'
import { seededRoller } from '../dice/dice'
import { apply, maxMove, meleeSetup, shootPlan, stratagemActions, validate } from '../engine'
import { alive, newUnit } from '../gameState'
import { DATASHEETS, PROFILES, WEAPONS } from '../data/datasheets'
import { decide } from '../ai/ai'
import type { Command, GameState, Vec } from '../types'
import { battle, column, place } from './helpers'
import { tr } from '../../i18n/index'

/** T'au (west) against Space Marines (east) on an empty Combat Patrol board (the Sudden Dawn Cadre box). */
function setup(phase: GameState['phase'] = 'shooting') {
  const s = battle('tau_empire', 'marines', phase, 'tau_empire')
  const find = (ds: string) => s.units.find((u) => u.datasheetId === ds)!
  const foe = (ds: string) => s.units.find((u) => u.owner === 'marines' && u.datasheetId === ds)!
  return { s, find, foe }
}
const add = (s: GameState, id: string, ds: string, n: number, at: Vec[]) => {
  const u = newUnit(id, ds, 'tau_empire', id, composeUnit(ds, n).map((p, i) => [p, at[i]] as [string, Vec]))
  s.units.push(u)
  return u
}
const spot = (_s: GameState, unitId: string, targetId: string): Command => ({ type: 'stratagem', id: 'spotTarget', unitId, targetId })

describe('T’au Empire: the army', () => {
  it('every preset is close to its limit', () => {
    for (const limit of [500, 1000, 1500, 2000, 2500] as const) expect(listPoints(presetList('tau_empire', limit))).toBeGreaterThan(limit * 0.85)
  })

  it('the Combat Patrol roster is the Sudden Dawn Cadre box: Commander, 10 Breachers, 10 Pathfinders with 3 rail rifles, Devilfish', () => {
    const { s } = setup()
    const tau = s.units.filter((u) => u.owner === 'tau_empire')
    expect(tau.map((u) => u.datasheetId).sort()).toEqual(['breacherTeam', 'commanderEnforcer', 'devilfish', 'pathfinderTeam'])
    const pf = tau.find((u) => u.datasheetId === 'pathfinderTeam')!
    expect(pf.models.filter((m) => m.profileId === 'pathfinderRail')).toHaveLength(3)
  })
})

describe('T’au Empire: For the Greater Good', () => {
  it('a spotted enemy: Guided units shoot at it with BS 1 better and, after a MARKERLIGHT Observer, ignore cover', () => {
    const { s, find, foe } = setup('shooting')
    const pf = find('pathfinderTeam')
    const br = find('breacherTeam')
    const target = foe('intercessors')
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(20, 6, 5, 1.3))
    const before = shootPlan(s, br, target).groups[0].ctx.skillWorsen
    // the panel offers one button per enemy on a MARKERLIGHT unit
    const offered = stratagemActions(s, pf.id).filter((a) => a.cmd?.type === 'stratagem' && a.cmd.id === 'spotTarget')
    expect(offered.length).toBeGreaterThan(0)
    const cmd = spot(s, pf.id, target.id)
    expect(validate(s, cmd)).toEqual({ ok: true })
    const after = apply(s, cmd, seededRoller(1))
    expect(after.players.tau_empire.spotted).toEqual({ [target.id]: pf.id })
    const g = shootPlan(after, after.units.find((u) => u.id === br.id)!, after.units.find((u) => u.id === target.id)!).groups[0]
    expect(g.ctx.skillWorsen).toBe(before - 1)
    expect(g.ctx.skillNote).toContain(tr('For the Greater Good: BS +1'))
    // each enemy is spotted once per phase
    expect(validate(after, spot(after, br.id, target.id)).ok).toBe(false)
  })

  it('Target Uploaded: the Pathfinders’ own attacks at their Spotted unit get BS +1; another Observer cannot be Guided', () => {
    const { s, find, foe } = setup('shooting')
    const pf = find('pathfinderTeam')
    const target = foe('intercessors')
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, target.id, column(20, 6, 5, 1.3))
    const after = apply(s, spot(s, pf.id, target.id), seededRoller(1))
    const g = shootPlan(after, after.units.find((u) => u.id === pf.id)!, after.units.find((u) => u.id === target.id)!).groups[0]
    expect(g.ctx.skillWorsen).toBe(-1)
    expect(g.ctx.skillNote).toContain(tr('Target Uploaded: BS +1'))
    // Stop observing: the mark is gone
    const off = apply(after, { type: 'stratagem', id: 'stopObserving', unitId: pf.id }, seededRoller(2))
    expect(off.players.tau_empire.spotted).toEqual({})
  })

  it('at the start of the T’au Shooting phase the game makes the Pathfinders an Observer of the toughest visible enemy', () => {
    const { s, find, foe } = setup('movement')
    const pf = find('pathfinderTeam')
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, foe('intercessors').id, column(20, 6, 5, 1.3))
    place(s, foe('redemptor').id, [{ x: 24, y: 20 }])
    const after = apply(s, { type: 'endPhase' }, seededRoller(5))
    expect(after.phase).toBe('shooting')
    expect(after.players.tau_empire.spotted).toEqual({ [foe('redemptor').id]: pf.id })
    expect(after.log.some((l) => l.text.includes(after.units.find((u) => u.id === pf.id)!.name) && l.text.includes(foe('redemptor').name))).toBe(true)
  })
})

describe('T’au Empire: Kauyon and abilities', () => {
  it('Patient Hunter: Sustained Hits 1 on ranged weapons from the third battle round', () => {
    const { s, find, foe } = setup('shooting')
    const br = find('breacherTeam')
    const target = foe('intercessors')
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(20, 6, 5, 1.3))
    s.round = 2
    expect(shootPlan(s, br, target).groups[0].sustainedHits ?? 0).toBe(0)
    s.round = 3
    expect(shootPlan(s, br, target).groups[0].sustainedHits).toBe(1)
  })

  it('Breach and Clear: re-roll wound rolls against an enemy on an objective', () => {
    const { s, find, foe } = setup('shooting')
    const br = find('breacherTeam')
    const target = foe('intercessors')
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(20, 6, 5, 1.3))
    expect(shootPlan(s, br, target).groups[0].ctx.rerollWounds).toBeUndefined()
    s.objectives = [{ id: 'o1', pos: { x: 20, y: 7 }, controller: null }]
    expect(shootPlan(s, br, target).groups[0].ctx.rerollWounds).toBe('all')
  })

  it('DS8 Support Turret: the Shas’ui fires it only if the unit Remained Stationary', () => {
    const { s, find, foe } = setup('shooting')
    const br = find('breacherTeam')
    const target = foe('intercessors')
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(30, 6, 5, 1.3))
    const turret = WEAPONS.supportTurret.name
    expect(shootPlan(s, br, target).groups.some((g) => g.weaponName === turret)).toBe(true)
    br.move = 'normal'
    expect(shootPlan(s, br, target).groups.some((g) => g.weaponName === turret)).toBe(false)
  })

  it('Suppression Volley: enemy infantry hit by a Strike Team has −1 to hit until the start of the next T’au turn', () => {
    const { s, foe } = setup('shooting')
    const st = add(s, 'strike', 'strikeTeam', 10, column(12, 4, 10, 1.2))
    const target = foe('intercessors')
    place(s, target.id, column(20, 6, 5, 1.3))
    const after = apply(s, { type: 'shoot', unitId: st.id, targetId: target.id }, seededRoller(7))
    const t2 = after.units.find((u) => u.id === target.id)!
    expect(t2.suppressedBy).toBe(st.id)
    const ctx = meleeSetup(after, t2, after.units.find((u) => u.id === st.id)!, WEAPONS.tauCcw.profiles[0]).ctx
    expect(ctx.hitModNotes).toContain(tr('Suppressed −1'))
  })

  it('Enforcer Commander: ranged attacks at the Crisis team it leads have AP 1 worse', () => {
    const { s, foe } = setup('shooting')
    s.activePlayer = 'marines'
    const crisis = add(s, 'crisis', 'crisisFireknife', 3, column(12, 4, 3, 2.5))
    const lone = add(s, 'crisis2', 'crisisFireknife', 3, column(12, 14, 3, 2.5))
    const cmd = newUnit('cmd', 'commanderEnforcer', 'tau_empire', 'cmd', [['commanderEnforcer', { x: 14, y: 6 }]])
    crisis.models.push(...cmd.models)
    crisis.attached = [{ datasheetId: 'commanderEnforcer', kind: 'leader', models: cmd.models.map((m) => m.id) }]
    const shooter = foe('intercessors')
    place(s, shooter.id, column(22, 6, 5, 1.3))
    const led = shootPlan(s, shooter, crisis).groups[0]
    const plain = shootPlan(s, shooter, lone).groups[0]
    expect(led.profile.ap).toBe(Math.min(0, plain.profile.ap + 1))
    expect(maxMove(lone)).toBe(10)
  })

  it('Nova Charge: once per battle, the Riptide’s heavy burst cannon gets Devastating Wounds', () => {
    const { s, foe } = setup('shooting')
    const rip = add(s, 'rip', 'riptide', 1, [{ x: 12, y: 10 }])
    const target = foe('intercessors')
    place(s, target.id, column(24, 6, 5, 1.3))
    const cmd: Command = { type: 'stratagem', id: 'novaCharge', unitId: rip.id }
    expect(validate(s, cmd)).toEqual({ ok: true })
    const after = apply(s, cmd, seededRoller(1))
    const r2 = after.units.find((u) => u.id === rip.id)!
    const gun = shootPlan(after, r2, after.units.find((u) => u.id === target.id)!).groups.find((g) => g.weaponName === WEAPONS.heavyBurstCannon.name)!
    expect(gun.profile.keywords.devastatingWounds).toBe(true)
    expect(validate(after, cmd).ok).toBe(false)
    expect(alive(r2)).toHaveLength(1)
  })
})

describe('T’au Empire: audit fixes', () => {
  /** Breachers and Pathfinders facing Intercessors that have the Benefit of Cover (Smokescreen). */
  function covered() {
    const { s, find, foe } = setup('shooting')
    const pf = find('pathfinderTeam'), br = find('breacherTeam'), target = foe('intercessors')
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(20, 6, 5, 1.3))
    target.phaseBuffs = ['smokescreen']
    const group = (st: GameState, shooter: string) => shootPlan(st, st.units.find((u) => u.id === shooter)!, st.units.find((u) => u.id === target.id)!).groups[0]
    return { s, pf, br, target, group }
  }

  it('a Guided unit gets BS +1 and Ignores Cover after a MARKERLIGHT Observer: both, not one of them', () => {
    const { s, pf, br, target, group } = covered()
    expect(group(s, br.id).ctx.skillWorsen).toBe(1) // cover, nobody observes
    const after = apply(s, spot(s, pf.id, target.id), seededRoller(1))
    const g = group(after, br.id)
    expect(g.ctx.skillWorsen).toBe(-1)
    expect(g.notes).toContain(tr('Markerlight: ignores cover'))
  })

  it('Target Uploaded: the Pathfinders’ own attacks at their Spotted unit ignore cover too', () => {
    const { s, pf, target, group } = covered()
    const after = apply(s, spot(s, pf.id, target.id), seededRoller(1))
    const g = group(after, pf.id)
    expect(g.ctx.skillWorsen).toBe(-1)
    expect(g.notes).toContain(tr('Target Uploaded: ignores cover'))
  })

  it('the AI does not spend Point-Blank Ambush on a volley at a target farther than 9″', () => {
    const { s, find, foe } = setup('shooting')
    s.round = 3
    s.players.tau_empire.cp = 3
    const pf = find('pathfinderTeam'), near = foe('redemptor'), far = foe('intercessors')
    for (const u of s.units) if (![pf.id, near.id, far.id].includes(u.id)) for (const m of u.models) m.destroyed = true
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, near.id, [{ x: 10, y: 22 }]) // within 9″ of the last Pathfinder: the Stratagem is allowed
    place(s, far.id, column(28, 6, 5, 1.3))
    expect(validate(s, { type: 'stratagem', id: 'pointBlankAmbush', unitId: pf.id })).toEqual({ ok: true })
    const d = decide(s, 'standard')!
    if (d.cmd.type === 'shoot' && d.cmd.targetId === far.id) return // shoots the far target without the Stratagem
    expect(d.cmd.type === 'stratagem' && d.cmd.id === 'pointBlankAmbush').toBe(false)
  })

  it('a Ghostkeel far away: the refusal names Lone Operative, not a friendly vehicle', () => {
    const { s, foe } = setup('shooting')
    s.activePlayer = 'marines'
    const gk = add(s, 'gk', 'ghostkeel', 1, [{ x: 10, y: 10 }])
    const shooter = foe('intercessors')
    place(s, shooter.id, column(30, 10, 5, 1.3))
    expect(validate(s, { type: 'shoot', unitId: shooter.id, targetId: gk.id })).toEqual({ ok: false, reason: tr('Lone Operative: “{name}” can be shot only from within {LONE_OPERATIVE_RANGE}″.', { name: gk.name, LONE_OPERATIVE_RANGE: 12 }) })
  })

  it('the Enforcer loadouts keep to the datasheet: the burst cannon slot and at most three more items', () => {
    // a shield generator is an item too (4+ invulnerable save); a doubled or tripled weapon counts as that many items
    const items = (id: string) => PROFILES[id].weapons.filter((w) => !['cmdFists', 'gunDrone'].includes(w)).reduce((n, w) => n + Number(/X(\d)$/.exec(w)?.[1] ?? 1), 0) + (PROFILES[id].invuln ? 1 : 0)
    for (const id of ['commanderEnforcer', 'commanderEnforcerCloudspear', 'commanderEnforcerFusion', 'commanderEnforcerMissiles', 'commanderColdstar', 'commanderColdstarMarker', 'commanderColdstarFusion'])
      expect(items(id), id).toBeLessThanOrEqual(4)
  })
})

describe('T’au Empire: polish', () => {
  it('a unit that is not an Observer has one button (the game picks the target); an Observer has one per enemy', () => {
    const { s, find, foe } = setup('shooting')
    const pf = find('pathfinderTeam')
    place(s, pf.id, column(10, 4, 10, 1.2))
    place(s, foe('intercessors').id, column(20, 6, 5, 1.3))
    place(s, foe('redemptor').id, [{ x: 24, y: 20 }])
    const buttons = (st: GameState) => stratagemActions(st, pf.id).filter((a) => a.cmd?.type === 'stratagem' && a.cmd.id === 'spotTarget').map((a) => a.cmd as Extract<Command, { type: 'stratagem' }>)
    expect(buttons(s)).toEqual([{ type: 'stratagem', id: 'spotTarget', unitId: pf.id }])
    const after = apply(s, buttons(s)[0], seededRoller(1))
    // the toughest visible enemy, as at the start of the phase
    expect(after.players.tau_empire.spotted).toEqual({ [foe('redemptor').id]: pf.id })
    const again = buttons(after)
    expect(again.length).toBeGreaterThan(0)
    expect(again.every((c) => c.targetId && c.targetId !== foe('redemptor').id)).toBe(true)
  })

  it('DS8 Support Turret: set up by standing still in the Movement phase, it also fires in the opponent’s turn', () => {
    const turret = WEAPONS.supportTurret.name
    const fires = (st: GameState, id: string, targetId: string) => shootPlan(st, st.units.find((u) => u.id === id)!, st.units.find((u) => u.id === targetId)!).groups.some((g) => g.weaponName === turret)
    const { s, find, foe } = setup('movement')
    const br = find('breacherTeam'), target = foe('intercessors')
    place(s, br.id, column(14, 4, 10, 1.2))
    place(s, target.id, column(30, 6, 5, 1.3))
    const still = apply(s, { type: 'endPhase' }, seededRoller(1))
    expect(still.units.find((u) => u.id === br.id)!.turretUp).toBe(true)
    const theirTurn: GameState = { ...still, activePlayer: 'marines' }
    expect(fires(theirTurn, br.id, target.id)).toBe(true)
    // a unit that moved has no turret, in its own turn or the opponent's
    br.move = 'normal'
    const moved = apply(s, { type: 'endPhase' }, seededRoller(1))
    expect(moved.units.find((u) => u.id === br.id)!.turretUp).toBe(false)
    expect(fires(moved, br.id, target.id)).toBe(false)
    expect(fires({ ...moved, activePlayer: 'marines' }, br.id, target.id)).toBe(false)
    // before its first Movement phase (the opponent has the first turn) there is no turret either
    const { s: fresh, find: f2, foe: e2 } = setup('shooting')
    place(fresh, f2('breacherTeam').id, column(14, 4, 10, 1.2))
    place(fresh, e2('intercessors').id, column(30, 6, 5, 1.3))
    expect(fires({ ...fresh, activePlayer: 'marines' }, f2('breacherTeam').id, e2('intercessors').id)).toBe(false)
  })

  it('Targeting Array: one re-roll per volley (the first weapon), not one per weapon', () => {
    const { s, foe } = setup('shooting')
    const hh = add(s, 'hh', 'hammerhead', 1, [{ x: 10, y: 10 }])
    const target = foe('intercessors')
    place(s, target.id, column(22, 8, 5, 1.3))
    const groups = shootPlan(s, hh, target).groups
    expect(groups.length).toBeGreaterThan(1)
    expect(groups.map((g) => !!g.ctx.rerollOne)).toEqual([true, ...groups.slice(1).map(() => false)])
  })

  it('Coordinated Leadership works for an Ethereal embarked within a transport', () => {
    const { s } = setup('command')
    const eth = add(s, 'eth', 'ethereal', 1, [{ x: 5, y: 5 }])
    s.units = s.units.filter((u) => u.id !== eth.id)
    s.embarked = [{ ...eth, embarkedIn: s.units.find((u) => u.datasheetId === 'devilfish')!.id }]
    const after = apply(s, { type: 'endPhase' }, seededRoller(1))
    expect(after.diceLog.some((d) => d.title === tr('Coordinated Leadership: {name}', { name: eth.name }))).toBe(true)
  })

  it('Pathfinders and Kroot show Scouts 7″', () => {
    expect(DATASHEETS.pathfinderTeam.abilities).toContain('scouts7')
    expect(DATASHEETS.krootCarnivores.abilities).toContain('scouts7')
  })
})
