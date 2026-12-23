import { alive, hasAbility, isDestroyed, isEngaged, unitsOf } from '../game/gameState'
import { reservesOf } from '../game/rules/reserves'
import type { GameState, Phase, PlayerId } from '../game/types'
import { tr } from '../i18n/index'

// Tabletop mode: at the start of each of the player's phases the teacher asks what has to be done now, as a checklist
// with a few steps of other phases mixed in. The engine does most of these steps by itself; at the table nobody does,
// so the point is to remember them. Built from the state: only the steps this army and this turn really have.

export interface CheckItem {
  id: string
  text: string
  /** this step belongs to the phase (to be ticked) */
  due: boolean
  why: string
}

/** Steps of other phases, mixed in as wrong answers. */
const DECOYS: Record<Phase, () => CheckItem[]> = {
  command: () => [
    { id: 'decoy-cp', text: tr('Gain 1 CP and test Battle-shock'), due: false, why: tr('That is the Command phase, at the start of the turn.') },
  ],
  movement: () => [
    { id: 'decoy-advance', text: tr('Roll a D6 to Advance'), due: false, why: tr('Advancing is part of the Movement phase.') },
    { id: 'decoy-reserves', text: tr('Set up units from Deep Strike more than 8″ from the enemy'), due: false, why: tr('Reserves arrive at the end of your Movement phase.') },
  ],
  shooting: () => [
    { id: 'decoy-shoot', text: tr('Pick targets for the guns: in range and visible'), due: false, why: tr('That is the Shooting phase.') },
  ],
  charge: () => [
    { id: 'decoy-charge', text: tr('Roll 2D6 to charge an enemy within 12″'), due: false, why: tr('That is the Charge phase.') },
  ],
  fight: () => [
    { id: 'decoy-pile', text: tr('Pile in 3″, strike, consolidate 3″'), due: false, why: tr('That is the Fight phase.') },
  ],
}

const ORDER: Phase[] = ['command', 'movement', 'shooting', 'charge', 'fight']

/** The steps of `phase` for `player`'s army right now (the ones to tick). */
function dueSteps(s: GameState, player: PlayerId, phase: Phase): CheckItem[] {
  const mine = unitsOf(s, player).filter((u) => !isDestroyed(u))
  const has = (a: string) => mine.some((u) => hasAbility(u, a))
  const out: CheckItem[] = []
  const add = (id: string, text: string, why: string) => out.push({ id, text, due: true, why })
  if (phase === 'command') {
    add('cp', tr('Both players gain 1 CP'), tr('Every Command phase, yours and the opponent’s, both players gain 1 CP.'))
    if (has('aquilaCommander') && s.activePlayer === s.firstPlayer)
      add('aquila', tr('Aquila Commander: +1 CP more for the new battle round'), tr('Your Shield-Captain (the Warlord) gives 1 CP at the start of each battle round while he lives. Easy to forget at the table.'))
    if (has('martialKatah'))
      add('katah', tr('Martial Ka’tah: all your Custodes units become readied'), tr('Each readied unit can use one ka’tah this turn: Salvus when it shoots, Dacatarai, Rendax or Kaptaris in a fight.'))
    const shaken = mine.filter((u) => u.battleShocked || alive(u).length * 2 < u.startingModels)
    if (shaken.length)
      add('shock', tr('Battle-shock test (2D6 against Ld) for: {list}', { list: shaken.map((u) => u.name).join(', ') }), tr('A unit below half its starting strength, or already Battle-shocked, tests every Command phase. Failed: OC 0 and no Stratagems on it.'))
    if (s.round >= 2) add('score', tr('Score the objectives you control'), tr('From the second round victory points are scored in the Command phase. Count OC within 3″ of each marker.'))
  }
  if (phase === 'movement') {
    add('move', tr('Move each unit up to its M, not within 2″ of the enemy, keeping coherency'), tr('Measure from the base, the whole way the model goes. A unit stays coherent: each model within 2″ of another.'))
    if (mine.some((u) => isEngaged(s, u))) add('fallback', tr('Engaged units: stay, or Fall Back (then no shooting and no charge)'), tr('A unit in engagement range can only stay or Fall Back this turn.'))
    if (reservesOf(s, player).length)
      add('arrive', tr('End of the phase: set up reserves (Deep Strike more than 8″ from every enemy)'), tr('Reserves arrive at the end of your Movement phase, from round 2; still in reserve after round 3 — destroyed.'))
  }
  if (phase === 'shooting') {
    add('targets', tr('Each unit picks targets: the model must see the target and be in range'), tr('Range is measured base edge to base edge; visibility — from the model’s eyes, crouch to look.'))
    if (mine.some((u) => u.move === 'advance')) add('assault', tr('Units that Advanced shoot only Assault weapons'), tr('After an Advance only weapons with the Assault keyword can shoot.'))
    if (mine.some((u) => u.readied)) add('salvus', tr('Salvus before a volley with a penalty (cover, Damaged)'), tr('A readied unit can ignore the penalties to BS, hit and wound rolls of one volley.'))
  }
  if (phase === 'charge') {
    add('declare', tr('A unit within 12″ of the enemy that did not Advance or Fall Back may charge'), tr('Declare the targets, then roll 2D6: the distance must reach all of them.'))
    add('end', tr('The charge must end in engagement range of every target'), tr('Engagement range is 2″. A roll of 2 never makes it.'))
  }
  if (phase === 'fight') {
    add('first', tr('Units that charged fight first, then the players alternate'), tr('Charging gives Fights First this turn.'))
    add('pile', tr('Pile in 3″ before striking, consolidate 3″ after'), tr('Each model moves toward the closest enemy model.'))
    if (mine.some((u) => hasAbility(u, 'martialKatah')))
      add('mastery', tr('Martial Mastery: Lethal or Sustained Hits for each unit that fights'), tr('The detachment rule: pick when the unit is selected to fight. Lethal when you wound on 5+, Sustained otherwise.'))
    if (mine.some((u) => u.readied)) add('katahs', tr('Ka’tahs: Dacatarai, Rendax or Kaptaris for the readied units'), tr('Dacatarai: re-roll 1s to hit. Rendax: Lethal Hits against MONSTER/VEHICLE. Kaptaris: −1 to be hit in melee.'))
  }
  return out
}

/** The checklist of `phase`: its own steps (with the Command phase's when that one passed without a stop) and two decoys. */
export function phaseChecklist(s: GameState, player: PlayerId, phase: Phase, withCommand = false): CheckItem[] {
  const due = [...(withCommand && phase !== 'command' ? dueSteps(s, player, 'command') : []), ...dueSteps(s, player, phase)]
  const others = ORDER.filter((p) => p !== phase && !(withCommand && p === 'command'))
  // two decoys from other phases, picked by the round so they change from turn to turn
  const pool = others.flatMap((p) => DECOYS[p]())
  const decoys = [pool[s.round % pool.length], pool[(s.round + 3) % pool.length]].filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i)
  const all = [...due, ...decoys]
  // a stable shuffle: the decoys are not always last
  return all.map((x, i) => ({ x, k: (i * 7 + s.round * 3) % (all.length + 1) })).sort((a, b) => a.k - b.k).map((e) => e.x)
}
