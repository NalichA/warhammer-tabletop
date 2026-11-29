# T'au Empire

The ninth army, added on 2026-11-28.

**Sources.** Datasheets come from Wahapedia's 11th-edition transcription: App. T'au Empire, book 2.8.1, "October 2026", read 2026-11-28 ([faction page](https://wahapedia.ru/wh40k11ed/factions/t-au-empire/)). The transcription is not the official PDF. No new T'au Combat Patrol box came out in 2026; the current one is *Sudden Dawn Cadre* (2024).

**Code:**
- `src/game/data/tau.ts`: datasheets, weapons, loadout profiles;
- `src/game/rules/tau.ts`: For the Greater Good, Patient Hunter and the attack modifiers;
- `src/game/army/wargearTau.ts`: wargear options of the army builder (drones, special weapons);
- `TAU_STRATAGEMS` in `src/game/rules/stratagems.ts`: Stratagems and free entries.

**Tests:** `src/game/__tests__/tau.test.ts`.

## Units and presets

| Unit | Points | Notes |
|---|---|---|
| Commander in Enforcer Battlesuit | 80 | Leader of Crisis teams, Deep Strike. **Enforcer Commander:** ranged attacks against its unit have AP 1 worse. Default loadout: the Combat Patrol's (airbursting fragmentation projector, plasma rifle, gun drone, marker drone). |
| Commander in Coldstar Battlesuit | 95 | Leader of Crisis teams, Deep Strike. **Coldstar Commander:** its unit has Move 12″ and Assault weapons. |
| Cadre Fireblade | 50 | Leader of Strike and Breacher Teams. **Volley Fire:** +1 attack to the unit's ranged weapons. |
| Ethereal | 50 | Leader of Strike and Breacher Teams. **Failure Is Not an Option:** Feel No Pain 5+. **Coordinated Leadership:** end of your Command phase, 4+ on a D6 gives 1 CP. |
| Strike Team 10 (BATTLELINE, MARKERLIGHT) | 70 | Pulse rifles. **Suppression Volley:** enemy infantry it hits has −1 to hit until your next turn, while the Strike Team lives. **DS8 Support Turret.** |
| Breacher Team 10 (BATTLELINE, MARKERLIGHT) | 80 | Pulse blasters. **Breach and Clear:** re-roll wounds against an enemy on an objective. **DS8 Support Turret.** |
| Pathfinder Team 10 (MARKERLIGHT) | 85 | Pulse carbines, three rail rifles. **Target Uploaded:** BS +1 and Ignores Cover against their own Spotted unit. |
| Stealth Battlesuits 5 (MARKERLIGHT) | 100 | Infiltrators, Stealth. **Forward Observers:** Guided units re-roll 1s to hit and to wound against their Spotted unit. |
| Crisis Fireknife Battlesuits 3 | 100 | Plasma rifle and missile pod each. **Fireknife:** re-roll hit 1s, all hits against a unit at Starting Strength. **Weapon Support System.** |
| Crisis Starscythe Battlesuits 3 | 100 | Burst cannon and T'au flamer. **Starscythe:** AP 1 better against non-vehicles, non-monsters. Shoots after a Fall Back. |
| Crisis Sunforge Battlesuits 3 | 125 | Two fusion blasters each, 4+ invulnerable save. **Sunforge:** re-roll wounds against vehicles and monsters. |
| Broadside Battlesuits 1–3 | 75 / 150 / 255 | Heavy rail rifle. **Advanced Armour:** Feel No Pain 4+ against mortal wounds. |
| Kroot Carnivores 10 / 20 | 65 / 130 | No For the Greater Good. Stealth. **Fieldcraft:** an objective they hold stays yours. |
| Hammerhead Gunship | 150 | Railgun. **Armour Hunter:** +1 to hit vehicles and monsters. **Targeting Array.** Damaged 1–5. |
| Devilfish | 75 | Dedicated transport: 12 T'au infantry, no battlesuits or Kroot. |
| Ghostkeel Battlesuit | 150 | Fusion collider, twin flamer. Infiltrators, Stealth, **Lone Operative**. Damaged 1–4. |
| Riptide Battlesuit | 190 | Heavy burst cannon, twin plasma rifle, 4+ invulnerable save. **Nova Charge:** once per battle, Devastating Wounds for the main gun (a free button). **Weapon Support System.** Damaged 1–4. |

**Points** are the "YOUR (1ST) UNIT COSTS" of the Wahapedia datasheets. The 3rd+ copy costs are in `POINTS_LATER`. Wargear surcharges are not counted: +5 per ion rifle, missile pod or T'au flamer, +15 cyclic ion raker, +25 ion accelerator.

**Presets** (each above 85% of its limit, like the other armies):

| Limit | Points |
|---|---|
| 500 | 465 |
| 1000 | 955 |
| 1500 | 1470 |
| 2000 | 1935 |
| 2500 | 2485 |

The Combat Patrol scenario uses the *Sudden Dawn Cadre* box (320 points): a Commander in Enforcer Battlesuit, ten Breachers, ten Pathfinders with three rail rifles, and a Devilfish.

**Drones** are wargear in the 11th edition, not models:
- a gun drone is one more weapon of its bearer;
- a shield drone gives +1 Wounds;
- a marker drone makes the unit MARKERLIGHT;
- a guardian drone gives −1 to wound ranged attacks against the unit.

The army builder offers them inside the loadouts of the commanders, the Fireblade, the Ethereal and the Shas'ui of the Fire Warrior teams. The commanders take up to four weapons and support systems; the builder offers the common loadouts rather than every combination.

## Army rule: For the Greater Good

1. At the start of the T'au Shooting phase the game picks the Observers.
   - The Pathfinders and the Stealth Battlesuits are picked.
   - Without them, the MARKERLIGHT infantry unit with the fewest models is picked.
2. Each Observer marks the toughest enemy unit it can see as Spotted.
3. The other units with the rule are Guided while they shoot at a Spotted unit:
   - BS 1 better;
   - Ignores Cover, if the Observer is MARKERLIGHT.
4. The player can change this in the Stratagem panel while the unit has not shot:
   - **Spot a target**: an Observer has one button per enemy, to change its target. A unit that is not an Observer yet has a single button, and the game picks the toughest enemy it sees;
   - **Stop observing**.

Both buttons are free.

*Simplifications:*
- The buttons are offered only to MARKERLIGHT units, the useful Observers. Units with a marker drone count as MARKERLIGHT.
- An Observer can be changed during the phase, as long as it has not shot.
- Each enemy unit has at most one Observer at a time.

## Detachment: Kauyon

It is the first detachment on the faction page.

- **Patient Hunter.** In the third, fourth and fifth battle rounds:
  - the ranged weapons of T'au models have Sustained Hits 1;
  - Guided units shooting at a Spotted unit ignore the penalties to BS and to the hit roll.
- **Stratagems:**
  - **A Tempting Trap**, 1 CP, from the third round: the first use picks a Trap objective outside the opponent's deployment zone. +1 to wound against enemy units within range of it.
  - **Point-Blank Ambush**, 1 CP, from the third round: AP 1 better against enemy units within 9″.
  - **Coordinate to Engage**, 1 CP: the Observer's own attacks at its Spotted unit get BS +1, and Ignores Cover if it is MARKERLIGHT.
- **Not playable**, listed on the army screen:
  - Combat Embarkation and Photon Grenades: reactions to an enemy charge;
  - Wall of Mirrors: an action at the end of the opponent's Fight phase.

## AI

- A gunline: it keeps its distance and does not hunt.
- It uses the Observers the game picks.
- Before a volley of 2.5+ expected damage it uses Point-Blank Ambush or Coordinate to Engage, keeping 1 CP in reserve.
- It fires Nova Charge before a volley of 4+ expected damage at a vehicle, a monster, a Toughness 5+ unit, or from the fourth round.

## Not implemented

Each of these is marked in the unit card:
- Crack Shot (Cadre Fireblade);
- Rapid Deployment (Devilfish);
- Stealth Drones (Ghostkeel);
- the damage re-roll of Sunforge;
- Scouts 7″ (Pathfinders, Kroot): there is no pre-battle move;
- Indirect Fire (support turret, smart missile systems): these weapons need line of sight.

*Simplification:* Targeting Array (Hammerhead) re-rolls one hit and one wound roll of its first weapon, instead of one of the two.

## Engine changes shared with every army

- Suppression Volley gives the suppressed enemy unit −1 to its hit rolls.
- Lone Operative of a datasheet (Ghostkeel) works like the Enginseer's.
