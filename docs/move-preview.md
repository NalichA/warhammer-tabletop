# Line of sight preview while moving

In the movement phase, select one of your units that has not moved yet. A panel in the top-left corner of the board, “👁 If you stand here” (“From the current position” before you drag), shows what happens if the unit ends its move there:

| Row | Meaning |
|---|---|
| 🎯 You will be able to shoot | enemy units this unit could shoot in the coming shooting phase, with the expected wounds and, when not all of them would fire, how many models do (“4 of 10 fire”) |
| ⚠ Only N of M models will fire at “…” | the best target is reached by fewer than half of the unit's models (terrain blocks the rest, or they are out of range): move so that the whole unit sees it |
| 👁 Visible but out of reach | enemy units it sees, but no weapon reaches (or only Assault weapons may fire after an Advance) |
| ⚠ They will be able to shoot you | enemy units that could shoot it there in their next turn if they stay where they are, with the expected wounds |
| ⚔ They can charge | enemy units that could charge it next turn, with the chance that the 2D6 roll covers the distance after their normal move |

On the board the same enemy units get rings, which the legend explains:

- **green dashed:** you can shoot it;
- **amber dotted:** you see it but cannot reach it;
- **red dotted:** it is a danger to you (it can shoot you, or charge you with a 30% chance or more).

The panel updates while you drag.

The firing count comes from the same `shootPlan` (`firingModels`: models with at least one weapon in range and sight). It was added after the battle analyses: a unit ending its move where only part of it sees the target was the most frequent slip (5 of 6 games).

## Before you leave the Movement phase

The preview shows one unit at a time, and only while it has not moved. So “Next: Shooting ▶” checks the whole army once more and, before it goes on, names the units whose guns would stay (mostly) silent:

- **“4 of 10 models can shoot”:** half of the models with a gun, or fewer, reach the same enemy unit. Pistols and One Shot missiles do not count as guns here.
- **“no target in range and in sight”:** nothing to shoot, although an enemy was within the weapons' range plus the move the unit has left. Sight is assumed for that second check, so it is an estimate. A unit that is simply too far away is not named.

Up to four units are named, the worst first. It is a reminder, not a block: a second press goes on, and a move can still be taken back with “↶ Undo”. If the list changes after a correction, the new list is shown once.

Units built for melee, units in combat, and units that Advanced, fell back or carry out a mission action are left out. There is no reminder in the “On your own” style or with the hints turned off.

The check is `idleGuns` in `src/game/movePreview.ts`, and the text is `idleGunsWarning` in `src/ui/guidance.ts`. It runs on the click, not on every render, because it plans the shooting of every unit at every enemy unit.

## Leaving the Movement phase: units left under fire

The same button also names the units that the opponent's shooting could destroy in their next turn: every enemy unit makes its normal move straight at the unit, and all of them shoot at it. A unit is named when that takes all of its wounds on average, and a transport with a unit inside from half of its wounds. Up to two are named with the expected and their own wounds, the most endangered first, and the rest are counted. The question comes back only when the list of units changes.

- A charge alone does not name a unit: mid-battle one can reach almost everybody.
- Units in combat are left out, and so is the last turn of the battle.
- It is the worst case, not a forecast: the enemy may pick other targets. In four battles between AIs (Mechanicus, 1000 points, 116 units at the end of their Movement phases) 9 of the 21 units above the limit lost half of their wounds or more in the next turn, against 14 of the other 95.
- As above, nothing is said in the “On your own” style or with the hints turned off.

The check is `exposedUnits` in `src/game/deploymentAdvice.ts` (shared with the question before the battle), and the text is `exposedWarning` in `src/ui/guidance.ts`.

## How it is computed

`src/game/movePreview.ts` is pure. It builds a copy of the state with the unit at the planned positions and the move mode it would use (normal, Advance or Fall Back, with the distance moved, so Heavy and Protector work as in the shooting phase). It then runs the engine's own `shootPlan` (line of sight, range, cover, Assault after Advance) in both directions. The expected wounds come from `expectedGroupDamage`, the average the AI uses.

The enemy is taken as it would stand at the start of its turn (not moved yet). For charges, the enemy first makes a normal move of its Move characteristic, which cannot end within Engagement Range. The chance is that of 2D6 reaching the rest, where a roll of 2 always fails, as in the engine. Terrain on the way is not taken into account, so the charge chance is an estimate.

## Charges from the planned spot

After a normal move, the panel also lists “🗡 You will be able to charge (charge)” for up to three enemy units within 12″ of the planned spot:

- the distance;
- the chance on 2D6;
- the expected wounds;
- “will finish it off” when that is enough to destroy the unit.

These come from the charge forecast of the Charge phase (`chargeAdvice.ts`), run on the planned positions. Dragging a unit a few inches closer to its target shows straight away how much the charge chance improves. There is no charge after an Advance or a Fall Back, so the line is not shown then.

## Stay in combat or fall back

For a unit locked in melee, the panel shows a verdict, “↩ Better to disengage” or “🛡 Better to stay in the fight”, with the reason and the numbers:

- **Staying:** expected wounds dealt to and taken from the enemies it is locked with, per fight.
- **Falling back:** no shooting this turn (core rules), then its best volley next turn.
- **The freed enemy:** what the enemy it held could charge instead, and how hard it would hit.

The verdict is «leave» in two cases. Either staying costs a third of the unit or more and it takes more than it deals. Or its guns next turn are worth at least twice its fists (and at least 1.5 wounds), and freeing the enemy costs less than that. Otherwise the unit holds the enemy, which is often right for cheap infantry tying up a monster or a walker.

`src/game/engagementAdvice.ts` is pure. Next turn's shooting is rated with `profileVs` from `weaponAdvice.ts`, without range, cover or line of sight.
