# Chaos Space Marines

The eighth army, added on 2026-11-28.

**Sources.** Datasheets come from Wahapedia's 11th-edition transcription: App. Chaos Space Marines, book 2.8.1, "October 2026", read 2026-11-28 ([faction page](https://wahapedia.ru/wh40k11ed/factions/chaos-space-marines/)). The Chaos Space Marines have no 11th-edition codex yet; the transcription is not the official PDF.

**Code:**
- `src/game/data/chaos.ts`: datasheets;
- `src/game/rules/chaos.ts`: Dark Pacts, Focus of Hatred and the attack modifiers;
- `CHAOS_STRATAGEMS` and `contemptuousDisregard` in `src/game/rules/stratagems.ts`: Stratagems and free entries.

**Tests:** `src/game/__tests__/chaos.test.ts`.

## Units and presets

| Unit | Points | Notes |
|---|---|---|
| Chaos Lord | 95 | Leader of Legionaries and Chosen. Daemon hammer with Devastating Wounds, 4+ invulnerable save. **Lord of Chaos:** once per battle round a Stratagem on his unit costs 1 CP less. |
| Dark Apostle + 2 Dark Disciples | 70 | Leader of Legionaries, Chosen and Cultists. **Dark Zealotry:** +1 to wound in melee for the unit he leads. |
| Master of Possession | 65 | Leader of Legionaries, Chosen and Possessed. **Daemonkin:** +1 to Advance and charge rolls. Precise psychic witchfire. |
| Legionaries 5 / 10 (BATTLELINE) | 95 / 180 | Boltguns; per ten a heavy bolter and a meltagun, like the Combat Patrol miniatures. **Veterans of the Long War:** re-roll wound 1s in melee, all failed wounds against an enemy on an objective. |
| Chosen 5 / 10 | 140 / 280 | **Chosen Marauders:** shoot and charge after an Advance or a Fall Back. |
| Cultist Mob 10 / 20 (BATTLELINE, DAMNED) | 50 / 90 | No Dark Pacts. **For the Dark Gods:** an objective they hold stays yours. |
| Possessed 5 / 10 | 130 / 260 | M9″, T6, 5+ invulnerable save, melee only. **Unholy Bloodshed:** the first pact also gives Devastating Wounds. |
| Chaos Terminator Squad 5 / 10 | 185 / 370 | Deep Strike, 4+ invulnerable save. **Despoilers:** re-roll hits after a pact. |
| Havocs 5 | 135 | Two autocannons and two lascannons. **Stabilisation Talons:** hit and BS penalties are ignored. |
| Helbrute | 125 | Multi-melta and missile launcher. **Dark Ascension:** a pact within 6″ gives both effects. |
| Forgefiend | 155 | Two Hades autocannons. **Daemonic Ordnance:** Devastating Wounds and Hazardous, a free button. Damaged 1–4. |
| Chaos Rhino | 65 | Dedicated transport: 12 Heretic Astartes infantry, Firing Deck 2. |

**Points** are the "YOUR (1ST) UNIT COSTS" of the Wahapedia datasheets.

**Presets** (each above 85% of its limit, like the other armies):

| Limit | Points |
|---|---|
| 500 | 450 |
| 1000 | 965 |
| 1500 | 1410 |
| 2000 | 1985 |
| 2500 | 2470 |

The Combat Patrol scenario uses a Chaos Lord leading ten Legionaries, ten Cultists and a Helbrute (450 points). The current Combat Patrol box could not be confirmed against Games Workshop, so the presets are not built on it.

## Army rule: Dark Pacts

When a unit is about to shoot or fight, the player can press **Dark Pact: Lethal Hits** or **Dark Pact: Sustained Hits** in the Stratagem panel. The pact is free and outside the Stratagem limits.

1. The unit takes a Leadership test. On a fail it suffers D3 mortal wounds.
2. Until the end of the phase its weapons have the chosen ability.
3. Near a Helbrute (Dark Ascension) the unit gets both abilities.
4. A pact is allowed only when the unit can shoot or fight.

The AI makes a pact before a volley or fight worth at least 1.5 wounds, if the unit has 4 or more wounds left. It takes Lethal Hits against vehicles, monsters and Toughness 7+, Sustained Hits otherwise.

*Not implemented:* Chaos Icon, which re-rolls the pact test; no preset unit carries it.

## Detachment: Veterans of the Long War

It is the first detachment on the faction page.

- **Focus of Hatred.**
  - At the start of the Chaos Command phase the game keeps the focus while it lives, otherwise it picks the toughest enemy unit.
  - The player can pick another one in the Command phase: one button per enemy in the Stratagem panel.
  - Until the next Command phase, attacks of Heretic Astartes, except the Damned cultists, re-roll hit rolls against it.
- **Stratagems:**
  - **Contemptuous Disregard**, 1 CP: a reaction when targeted, the AP of the attacks is 1 worse.
  - **Let the Galaxy Burn**, 1 CP: ignore cover, and Torrent weapons make 6 attacks.
  - **Black Crusade**, 1 CP: shoot after an Advance or a Fall Back; bolt weapons get Devastating Wounds. *Simplification:* for the whole turn, without the "until 6 wounds" limit.
- **Not playable**, listed on the army screen:
  - Endless Ire: the focus is changed in the Command phase instead;
  - Bringers of Despair;
  - Millennia of Experience: a move in the opponent's turn.

## Not implemented

Each of these is marked in the unit card:
- Chance for Glory (Chaos Lord);
- Demagogue and Malign Sacrifice (Dark Apostle);
- Sacrificial Dagger (Master of Possession).

The engine change shared with every army: the Stratagem panel offers army entries aimed at an enemy unit once per enemy. This is how the Focus of Hatred buttons and the Venatari's mine appear.
