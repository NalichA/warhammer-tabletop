# Adeptus Mechanicus (“Adeptus Mechanicus”, `adeptus_mechanicus`)

The sixth army of the trainer. It plays on the 44″×30″ “Combat Patrol” board against any other army (15 pairings, either seating). Like the Tyranids, Necrons and Aeldari it has no army for the two small Introductory Set boards.

## Edition and sources

Everything targets **11th edition**, like the rest of the project (see [research.md](research.md)). Each datasheet was read from Wahapedia's 11th-edition transcription on **2026-11-09**: the same community source the project already uses. It is **not the official PDF**, so treat the numbers as unverified against Games Workshop's own files. Nothing from earlier editions was carried over (Canticles of the Omnissiah, Kastelan Protocols, Servitor repair and similar rules were **not** used): the eight 11th-edition pages read for this army list only the Doctrina Imperatives as the faction rule.

- [Tech-Priest Dominus](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Tech-priest-Dominus) · [Tech-Priest Manipulus](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Tech-priest-Manipulus)
- [Skitarii Rangers](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Skitarii-Rangers) · [Skitarii Vanguard](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Skitarii-Vanguard)
- [Kataphron Breachers](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Kataphron-Breachers) · [Kataphron Destroyers](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Kataphron-Destroyers)
- [Sicarian Infiltrators](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Sicarian-Infiltrators) · [Kastelan Robots](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Kastelan-Robots)
- Core rules (Feel No Pain, Stealth, Infiltrators, Scouts, battle-shock): [core rules transcription](https://wahapedia.ru/wh40k11ed/the-rules/core-rules/)

`src/game/__tests__/mechanicus.test.ts` pins every characteristic and weapon profile below, so a typo in the data fails a test.

**Repair.** The eight datasheets above contain **no repair or healing ability** in 11th edition (the Dominus and Manipulus pages list only Lord of the Machine Cult, Data-spike, Galvanic Field and Defend the Divine Work). The army's repair comes from the **Tech-Priest Enginseer** (added 14.11.2026, see below), which uses the shared healing code in `rules/heal.ts`. **Belisarius Cawl** (added the same day) repairs only himself.

## Training roster and legality

The requested roster is legal as listed. Points were not used (the project has no points system). The army has **36 models**, more than the Tyranids (24) or the Marines (17), because three units are fixed or minimum-sized at 10 (Rangers, Vanguard) or 5 (Sicarians).

| Unit | Datasheet size limits | Built | Loadout (legal per the datasheet) |
|---|---|---|---|
| Tech-Priest Dominus | 1 | 1 | macrostubber, volkite blaster, Omnissian axe (default) |
| Tech-Priest Manipulus | 1 | 1 | magnarail lance, Omnissian staff (default) |
| Skitarii Rangers | 10 (1 Alpha + 9) | 10 | Alpha with Alpha combat weapon; 1 arc rifle; 1 plasma caliver; 1 omnispex; 6 galvanic rifles |
| Skitarii Vanguard | 10 (1 Alpha + 9) | 10 | Alpha with Mechanicus pistol + Alpha combat weapon; 1 arc rifle; 1 plasma caliver; 7 radium carbines |
| Kataphron Breachers | 3–6 | 3 | 1 heavy arc rifle + arc claw; 1 torsion cannon + arc claw; 1 heavy arc rifle + hydraulic claw |
| Kataphron Destroyers | 3–6 | 3 | 2 heavy grav-cannon + phosphor blaster; 1 plasma culverin + cognis flamer |
| Sicarian Infiltrators | 5–10 (1 Princeps + 4–9) | 5 | Princeps + 2 with stubcarbine + power weapon; 2 with flechette blaster + taser goad |
| Kastelan Robots | 2–4 | 3 | 1 incendine combustor + twin Kastelan fist; 2 heavy phosphor blaster + Kastelan phosphor blaster + Kastelan fist |

Choices that are mine, not the datasheet's:

- **Transuranic arquebus is not taken.** It needs a 60×35 mm oval base (the engine has round bases only), and it would need its own base, and the Rangers have enough special weapons. The Rangers keep their identity with the arc rifle, the plasma caliver and the omnispex.
- **Enhanced data-tether is not taken** (it pays CP; there are no stratagems).
- **Base sizes** are the datasheet's (25 mm Skitarii, 50 mm Tech-Priests, 60 mm Kataphron and Kastelan, 40 mm Sicarians).
- The Sicarian page gives one characteristics row for the whole unit, so the Princeps has the troopers' profile and stubcarbine + power weapon.
- A unit with several melee weapons per model uses its first one listed (Alpha combat weapon before the close combat weapon), as everywhere in the engine.
- The two Tech-Priests join a Skitarii, Kataphron or Electro-Priest unit before the battle ([leaders.md](leaders.md)).

## Datasheets as implemented

M / T / Sv / W / Ld / OC (invulnerable save) · base. Weapon profiles are in `src/game/data/mechanicus.ts`.

| Model | M | T | Sv | W | Ld | OC | Inv | Base |
|---|---|---|---|---|---|---|---|---|
| Tech-Priest Dominus / Manipulus | 6″ | 4 | 2+ | 4 | 7+ | 1 | 5+ | 50 mm |
| Skitarii Ranger / Vanguard (and Alphas) | 6″ | 3 | 4+ | 1 | 7+ | 2 | 5+ | 25 mm |
| Kataphron Breacher | 5″ | 7 | 3+ | 3 | 7+ | 1 | 6+ | 60 mm |
| Kataphron Destroyer | 5″ | 6 | 3+ | 3 | 7+ | 1 | 6+ | 60 mm |
| Sicarian Infiltrator / Princeps | 8″ | 4 | 4+ | 2 | 7+ | 1 | 5+ | 40 mm |
| Kastelan Robot | 6″ | 9 | 2+ | 7 | 7+ | 2 | 5+ | 60 mm |

Roles (what makes the units different):

| Unit | Role |
|---|---|
| Rangers | Long-range line infantry (30″ galvanic / arc rifles), the omnispex removes cover from the whole unit; Objective Scouted keeps objectives after they leave. |
| Vanguard | Short-range firepower: radium carbines (18″, Anti-Infantry 4+) plus an arc rifle and plasma caliver; Rad-saturation lowers the OC of enemies within 3″. |
| Kataphron Breachers | Durable heavy fire support (T7, 3+, 6+ invulnerable); heavy arc rifles hurt vehicles, torsion cannon is Anti-Infantry 2+ Blast, hydraulic claw hits S8 D3; Breaching Command re-rolls hits. |
| Kataphron Destroyers | Specialised ranged destruction: heavy grav-cannons (A4, Anti-Vehicle 2+), plasma culverin (36″, supercharge), phosphor blasters and cognis flamers ignore cover. |
| Sicarian Infiltrators | Mobility and disruption: M8, Stealth, Infiltrators, taser goads (Sustained Hits 2), Voices in the Code and Neurostatic Interference attack the enemy's morale. |
| Kastelan Robots | Heavy mechanical platforms: T9, 2+, W7; phosphor weapons ignore cover; Kastelan fists (S12 D3); Repulsor Grid punishes shooters. |
| Tech-Priest Dominus | Support in the front line: Feel No Pain 5+ for the unit he leads, Data-spike against vehicles, Omnissian axe in melee. |
| Tech-Priest Manipulus | Fire support: magnarail lance (36″, Heavy), Lethal Hits for the unit he leads, once-per-battle 4+ invulnerable save. |

## Transport: Skorpius Dunerider

75 points (from the 4th unit: 85). M12″, T9, Sv 3+, W11, OC2. Cognis heavy stubber array (36″, 9 attacks, Rapid Fire 9, Sustained Hits 1, Twin-linked) and armoured hull. Carries 12 Adeptus Mechanicus INFANTRY models (no Kataphrons). Firing Deck 2, Data-tether, Deadly Demise D3; Fire Support is not implemented. The transport rules are in [transports.md](transports.md).

## Added units (12.11.2026)

Four more datasheets for the army builder, transcribed from Wahapedia on 12.11.2026. The presets and the training roster do not change, so the AI fingerprints stay the same.

| Unit | Points | What it is | Rules in the game |
|---|---|---|---|
| Serberys Sulphurhounds | 3 — 55, 6 — 95 | fast cavalry, M12″: sulphur breath (Torrent, 9″), phosphor pistols; one model in three may take a phosphor blast carbine | **Line-breakers**: when the charge move ends, a D6 per model engaged with the charged unit; 4+ is a mortal wound, +2 to each roll if the charge started within 6″ of friendly Mechanicus BATTLELINE |
| Ironstrider Ballistarii | 1 — 80, 2 — 160, 3 — 250 (from the 3rd unit: 95 / 175 / 265) | walker, M10″, T7: twin cognis autocannon or lascannon, 48″ | **Elevated Strider**: shoots with every weapon after an Advance and after Falling Back. **Data-tether**: a Stratagem on it gives back 1 CP on a 5+. Deadly Demise 1 |
| Onager Dunecrawler | 150 | heavy walker, T10, 2+ / 4+ invulnerable, OC3: eradication beamer (3D3, Blast), daedalus + Icarus, neutron laser + heavy stubber, or twin heavy phosphor blaster | **Emanatus Force Field**: each friendly Mechanicus BATTLELINE model wholly within 6″ has a 4+ invulnerable save against shooting (see [zones.md](zones.md)). **Damaged 1–4 wounds**: −1 to hit. Deadly Demise D3 |
| Corpuscarii Electro-Priests | 5 — 60, 10 — 120 | zealots: electrostatic gauntlets, 12″ Pistol and melee, Sustained Hits 2 | **Feel No Pain 5+**. **Electro-shock**: the enemy unit it shot and hit (not MONSTER/VEHICLE) gets −2″ Move and −2 to Advance and Charge rolls until the end of its owner's next turn (the same state as Disruption Bombardment) |

**New engine support:**

- random attacks `3D3` (eradication beamer);
- Feel No Pain from the datasheet (`feelNoPain5`);
- the damaged state (`damaged1to4`).

**Not modelled:**

- Scuttling Walker (moving through terrain up to 4″ high; terrain has no height here);
- the lascannon's +10 points.

Oval bases are drawn as round ones: Sulphurhounds 50 mm, Ironstriders 90 mm. Each model has its own blueprint portrait (`src/assets/tokenArt.ts`).

## Tech-Priest Enginseer (14.11.2026)

The only Mechanicus datasheet in the game that repairs vehicles. Source: [Wahapedia, 11th edition](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Tech-priest-Enginseer), read on 2026-11-14 (the community transcription, not the official PDF); points from the same page (Munitorum Field Manual figure).

| | M | T | Sv | W | Ld | OC | Inv | Base | Points |
|---|---|---|---|---|---|---|---|---|---|
| Tech-Priest Enginseer | 6″ | 4 | 3+ | 3 | 7+ | 1 | 5+ | 32 mm | 1 model — 55 |

Weapons: Mechanicus pistol (12″, A1, BS 3+, S6, AP −1, D1, Pistol, Devastating Wounds), Omnissian axe (melee, A3, WS 4+, S6, AP −2, D2), servo-arm (melee, A1, WS 4+, S6, AP −2, D2, Extra Attacks). No wargear options. Keywords: INFANTRY, CHARACTER, IMPERIUM, CULT MECHANICUS, TECH-PRIEST, ENGINSEER, ADEPTUS MECHANICUS.

**Leader** of the units the game has from its list: Skitarii Rangers, Skitarii Vanguard, Kataphron Breachers, Kataphron Destroyers, Corpuscarii Electro-Priests (the datasheet also lists Fulgurite Electro-Priests, Hastarii, Secutarii and the Servitor Battleclade, which are not in the game). In the army builder it joins a unit automatically like the other Tech-Priests, or stays on its own ([leaders.md](leaders.md)).

| Ability | In the game | Implementation |
|---|---|---|
| **Omnissiah's Blessing**: in your Command phase pick one friendly Mechanicus model within 3″; it regains up to D3 lost wounds; a VEHICLE also gets Feel No Pain 5+ until your next Command phase; each model once per Command phase | Command `blessing` (unit panel button “🔧 Omnissiah's Blessing: …”, one per model it can repair). The D3 roll goes to the dice log and a line to the battle log. If the player ends the Command phase without using it, the game repairs the best target itself: the most damaged vehicle, else the most damaged model; an undamaged vehicle still gets the Feel No Pain | `rules/enginseer.ts` (`blessingProblem`, `blessingOptions`, `bless`), `healModel` in `rules/heal.ts`, `blessingApply` / `autoBlessings` in `engine.ts`; `UnitState.blessed`, `blessedModels`, `blessingFnp` |
| Feel No Pain 5+ of the repaired vehicle | Only that model rolls it (`AttackContext.fnpByModel`), against normal damage and Devastating Wounds; the better of it and the unit's own Feel No Pain counts | `blessingFnpByModel`, `defenceMods`, `resolveGroup` |
| **Enginseer**: Lone Operative while within 3″ of a friendly Mechanicus VEHICLE, unless leading a unit | Only enemy models within 12″ of it can shoot it; models farther away are skipped, and if none is close the shot is refused with the reason | `loneOperative`, `shootPlan` |
| **Vengeance for the Omnissiah**: a friendly Mechanicus VEHICLE model destroyed within 12″ gives the Omnissian axe 6 attacks until the end of the battle | Checked after every command; each wreck is looked at once (`PlayerState.wrecks`, only in armies with an Enginseer), so walking up to an old wreck later does not count | `noteWrecks`, `meleeSetup`; `UnitState.vengeance` |

Choices and approximations:

- **The Enginseer does not repair itself.** The rule says “a model within 3″ of this model”; the game reads it as another model. It can repair a model of the unit it leads.
- **Auto-repair at the end of the Command phase** if the player did not pick: the rule gives a free choice and there is no reason to skip it, so a forgotten repair is not lost. The log marks it “(picked automatically)”.
- **Mortal wounds** outside Devastating Wounds (Hazardous, Deadly Demise and the like) ignore the Feel No Pain, as for every Feel No Pain in the game.
- The presets do not include the Enginseer, so the AI fingerprints (golden, aiEquivalence) do not change. An AI army built with one uses the blessing in its Command phase on the same best target.

## Belisarius Cawl (14.11.2026)

The army's named hero (EPIC HERO: one per army). Source: [Wahapedia, 11th edition](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/Belisarius-Cawl), read on 2026-11-14 with its errata (M 8″ and MOBILE; solar atomiser A3, D D6); points from the same page.

| | M | T | Sv | W | Ld | OC | Inv | Base | Points |
|---|---|---|---|---|---|---|---|---|---|
| Belisarius Cawl | 8″ | 8 | 2+ | 10 | 6+ | 3 | 4+ | 105×70 mm oval, drawn as an 86 mm circle of the same area | 1 model — 220 |

Weapons: solar atomiser (18″, A3, BS 2+, S14, AP −4, D D6, Melta 3), arc scourge (melee, A4, WS 2+, S5, AP −1, D1, Anti-Vehicle 4+, Devastating Wounds, Extra Attacks), Cawl's Omnissian axe (melee, A4, WS 2+, S8, AP −2, D2), mechadendrite hive (melee, A 2D6, WS 3+, S4, AP 0, D1, Extra Attacks). No wargear options. Keywords: MONSTER, CHARACTER, MOBILE, EPIC HERO, IMPERIUM, TECH-PRIEST, CULT MECHANICUS, BELISARIUS CAWL, ADEPTUS MECHANICUS. He is not a Leader: he fights as a unit of his own.

| Ability | In the game | Implementation |
|---|---|---|
| **Canticles of the Omnissiah**: at the start of your Command phase choose one canticle until the start of your next one | The game picks one at the start of the phase, before the Battle-shock tests, and writes why in the log; the unit panel offers the others (“⚙ Canticle: …”) until the end of the phase. Machine Vengeance has no range, so it is offered against every enemy unit on the board: first the ones the army can reach this turn, then the others, marked “out of reach this turn”. Cawl's unit card names the canticle he sings now; the board shows it as described in [zones.md](zones.md) | `rules/cawl.ts` (`chooseCanticle`, `canticleProblem`, `setCanticle`, `clearCanticles`, `vengeanceMarks`), command `canticle`, `cawlCommandStart` in `engine.ts`; `UnitState.canticle`, `vengeanceTargetId`; the zones `mantraDiscipline` and `shroudpsalm` in `rules/zones.ts` |
| — **Invocation of Machine Vengeance**: friendly Mechanicus models re-roll hit rolls against one enemy unit | Every hit roll against that unit is re-rolled when it fails, in shooting and in melee, with the note “Machine Vengeance” | `machineVengeance`, `shootPlan`, `meleeSetup` |
| — **Mantra of Discipline**: friendly Mechanicus units within 6″ get +1 OC per model and +1 to Battle-shock and Leadership tests | +1 OC per model on objectives, +1 to every Leadership roll (and to the failure chance the advisers show) | `canticleAura` in `gameState.ts`, `objectiveLevels`, `leadershipRoll`, `shockFailChance` |
| — **Shroudpsalm**: friendly Mechanicus units within 6″ have Stealth | Stealth as everywhere in the game: the benefit of cover against ranged attacks | `canticleAura`, `shootPlan` |
| **Mechanicus Bodyguard**: Lone Operative while within 3″ of another friendly Mechanicus unit | Only enemy models within 12″ can shoot him | `cawlLoneOperative`, `loneOperative`, `shootPlan` |
| **Self-repair Mechanisms**: at the start of your Command phase he regains up to D3 lost wounds | Rolled only when he has lost wounds; the D3 goes to the dice log | `selfRepairing`, `cawlCommandStart` |

Choices and approximations:

- **The canticle can be changed during the Command phase.** The rule chooses it at the start of the phase; the game picks one for you then, so that it counts for the Battle-shock tests, and lets you change your mind until the phase ends. A change after the tests does not re-roll them.
- **Mantra of Discipline also gives Cawl the BATTLELINE keyword.** The game does not add keywords during the battle, so this part is left out (it matters only for rules that look for BATTLELINE units, such as the Conqueror Imperative's AP bonus).
- **Melta 3** of the solar atomiser is not modelled: the engine has no Melta yet (as for every melta weapon in the game).
- **Supreme Commander** (Cawl must be your Warlord): the game has no Warlord, so this has no effect.
- The presets do not include Cawl, so the AI fingerprints (golden, aiEquivalence) do not change. An AI army with Cawl gets its canticle picked by the same rule as the player's.

## Faction mechanics

Each is a reusable rule keyed on a datasheet ability, not a faction special case in the engine (the only faction-named logic is the army rule's own state, `PlayerState.imperative`). Everything is tested in `mechanicus.test.ts`; the Marines/Orks golden-master test still passes unchanged.

| Mechanic | Used by | Implementation |
|---|---|---|
| **Doctrina Imperatives** (army rule): Protector = ranged weapons Heavy, BS +1, melee attacks against a BATTLELINE unit (or one within 6″ of friendly BATTLELINE) are −1 to hit. Conqueror = ranged weapons Assault, melee WS +1, AP +1 for BATTLELINE or units within 6″ of friendly BATTLELINE | every unit | command `imperative`, `PlayerState.imperative`, `attackerBonuses` / `meleeSetup` / `shootPlan` in `engine.ts`, `imperativeOf` / `battlelineSupport` in `gameState.ts` |
| **Feel No Pain X+**: each point of damage is ignored on X+ (dice shown in the dice log) | Lord of the Machine Cult (5+) | `AttackContext.fnp`, `resolveGroup` |
| **Ignores Cover** (weapon keyword or the Omnispex wargear) | phosphor weapons, flamers, Rangers with an omnispex | `WeaponKeywords.ignoresCover`, `ModelProfile.wargear`, `shootPlan` |
| **Stealth**: always the benefit of cover against ranged attacks | Sicarians | `shootPlan` |
| **Precision** keyword | (data only, see above) | `WeaponKeywords.precision`, `pickModelForDamage(u, precision)` |
| **Objective Scouted**: at the end of your Command phase keep objectives your unit is near until the enemy's level is higher than yours | Rangers | `Objective.held`, `holdScoutedObjectives`, `updateObjectiveControl` |
| **Rad-saturation**: enemy non-VEHICLE units within 3″ have OC −1 | Vanguard | `objectiveLevels` |
| **Breaching Command**: re-roll hit rolls of 1; any failed hit near friendly BATTLELINE | Breachers | `attackerBonuses` |
| **Voices in the Code**: at the start of the Fight phase every engaged enemy unit tests battle-shock | Sicarians | `fightStartMechanicus` |
| **Neurostatic Interference** (aura 6″): battle-shock and Leadership tests of enemy units −1 (−2 near friendly BATTLELINE) | Sicarians | `neurostaticMod`, `leadershipRoll` |
| **Repulsor Grid**: each unmodified 6 on the Kastelans' save rolls against ranged attacks gives the shooter 1 mortal wound after it has shot (before Deadly Demise and the winner check) | Kastelans | `ResolveResult.repulsed`, `apply('shoot')` |
| **Data-spike**: at the start of the Fight phase, a Dominus engaged with an enemy VEHICLE rolls D6: 4+ = D6 mortal wounds and the vehicle's melee WS is 1 worse until the end of the phase | Dominus | `fightStartMechanicus`, `UnitState.spiked` |
| **Defend the Divine Work** (once per battle): 4+ invulnerable save | Manipulus | command `divineWork`, `PlayerState.divineUsed`, `UnitState.warded`, `invulnOverrideOf` |
| **Omnissiah's Blessing**, **Lone Operative**, **Vengeance for the Omnissiah** | Enginseer | see the Enginseer section above |
| **Canticles of the Omnissiah**, **Mechanicus Bodyguard**, **Self-repair Mechanisms** | Belisarius Cawl | see the Cawl section above |
| **Infiltrators** in deployment: anywhere more than 8″ from the enemy zone and enemy models | Sicarians | `deploymentProblem` |
| **Deadly Demise 1** | Kastelans | existing |

### Approximations (all labelled “[Approximation: …]” in the unit card)

1. **Doctrina Imperatives timing.** The rule chooses an Imperative at the **start of each battle round** for the whole round. The engine only lets the active player decide, so the Imperative is chosen **in your own Command phase** and lasts **until your next Command phase**. For the player who goes first this is exactly one battle round; the second player gets it from their own turn through the enemy's next turn. If it is not chosen, no Imperative applies. The AI always chooses; a human has two buttons in the Command phase (the action panel and the board toolbar).
2. **Leaders.** Until #64 a Tech-Priest led the nearest Skitarii or Kataphron unit within 3″. Now it joins a unit before the battle and is inside it ([leaders.md](leaders.md)): Feel No Pain 5+ (4+ for Electro-Priests) from the Dominus, Lethal Hits from the Manipulus, and Defend the Divine Work for the whole attached unit. Data-spike uses the engagement of the Dominus's unit.
3. **Defend the Divine Work** is used in your own turn (the rule allows the start of *any* phase, but an out-of-turn command would break the "who owns the decision" rule, the same reason Shadow in the Warp is Command-phase only). The 4+ invulnerable save lasts until the start of your next turn (through the enemy's turn): longer than one phase, once per battle.
4. **Feel No Pain** applies to normal and Devastating-Wounds damage, **not** to mortal wounds from Hazardous, Deadly Demise, Repulsor Grid or Data-spike.
5. **Data-spike** and **Voices in the Code** are optional in the rules; the simulator uses them automatically at the start of every Fight phase (both players' turns). A unit that passes the Voices test keeps its current battle-shock status.
6. **Repulsor Grid** is read literally: *each* unmodified 6 on *any* save roll against a ranged attack is one mortal wound for the shooter.
7. **Arc rifle, torsion cannon and other random profiles** follow the project's random-characteristics approximation (D3 attacks rolled per model).

### Not implemented (never replaced by an unrelated effect)

| Ability | Why |
|---|---|
| Sentinel Directives (Kataphron Destroyers) | Needs the Fire Overwatch stratagem. |
| Scouts 6″ (Rangers) | There is no pre-battle move step; the default positions are used. |
| Robotic Bodyguard (Kastelans) | Needs a Cybernetica Datasmith, who is not in the roster. |
| Enhanced data-tether | Needs stratagems / CP spending. |
| Transuranic arquebus | See "Choices". |
| Vertical movement, Hidden, reserves, stratagems | Not modelled anywhere in the engine. |

Each is marked “[Not implemented …]” in the unit card.

## AI behaviour

The same utility AI (`ai/ai.ts`) with faction weights, both levels (**“Beginner”** and **“Standard”**). Every command goes through `validate()` / `apply()`; every explanation is in the interface language.

- **Weights** `adeptus_mechanicus`: damageDealt 1.0, damageTaken 0.85, objective 1.1, distance 0.1, attackOpportunity 0.5, survival 1.0, positioning 0.6. Style: not aggressive, falls back from a lost melee. Efficient ranged engagements: it values expected shooting damage, cover and objectives, and avoids a charge unless the exchange favours it.
- **Doctrina Imperative.** “Standard” compares the expected shooting + melee result of both Imperatives over the whole army (an army with no target within 24″ is assumed to move, so Heavy does not count) and says why. “Beginner” takes Conqueror when an enemy is within 12″ and Protector otherwise.
- **Tech-Priests** are inside the units they lead. A Tech-Priest on its own keeps its character value (×1.5), which keeps it out of danger.
- **Valuable platforms.** Kataphron Breachers, Destroyers and Kastelans have a ×1.3 loss weight (the AI protects them).
- **Sicarians hunt** (they behave like the Skorpekh Destroyers: they move toward the enemy rather than the nearest objective).
- **Omnissiah's Blessing** is used in the Command phase on the most damaged vehicle within 3″, else the most damaged model (`blessingOptions`). The AI does not yet move the Enginseer toward its vehicles on purpose.
- **Canticles of the Omnissiah** are picked at the start of the Command phase by `chooseCanticle`, for the AI and the player alike: Mantra of Discipline when two or more friendly units within 6″ hold objectives or test for Battle-shock, else Machine Vengeance on the enemy unit with the most wounds left that the army can reach this turn, else Shroudpsalm when friends stand near Cawl. "Can reach" (`vengeanceInReach`) is rough: some friendly Mechanicus unit is within its Move plus its longest ranged weapon (or plus a 12″ charge when it has none). Terrain, line of sight and Advance are not counted.
- **Defend the Divine Work** is used once, at the end of the Movement phase, when the Manipulus's unit is engaged or the expected incoming damage is at least 60 % of its remaining wounds (“Standard”), or when engaged (“Beginner”).
- Feel No Pain is included in the AI's expected damage, so enemies understand that a unit led by the Dominus is tougher.

## Balance

See [armies.md](armies.md#adeptus-mechanicus-balance) for the numbers. Measured on 2026-11-09 (40 battles against the five other armies), observation only: nothing was tuned. **Headline: the Mechanicus won 40 of 40 battles with a 3.6 damage ratio, so for this AI and these lists they are the strongest army by a wide margin; causes and levers are documented there.** Not forced to 50 %, as requested.

## UI and artwork

- The faction is selectable on the start screen (six cards) and as an opponent; the card shows four unit portraits (the faction emblem that used to be on the card was removed on 2026-11-15) and the real composition (“Total models: 36”).
- **Original SVG portraits** for all 21 model profiles in `src/assets/tokenArt.ts` (blueprint style, brass lines on deep-red robes): cog-haloed Tech-Priests with servo-arms (axe / magnarail lance), hooded Skitarii with mechanical skull faces (long rifles for Rangers, short carbines and a radiation ring for Vanguard, an Alpha crest), hulking tracked Kataphron (arc rifle and claw / torsion cannon / hydraulic claw / grav-cannons / culverin and flamer), lean Sicarians (blade or taser goad), boxy Kastelans with cog chest plates, the Enginseer with a short axe and a big servo-arm holding a wrench claw over a spare cog, and Belisarius Cawl under a double cog halo with a fan of mechadendrites, the solar atomiser, the axe and the arc scourge. Resolution order is unchanged: photo → manifest → SVG. No Games Workshop images or traced artwork; see [assets.md](assets.md).
- Each datasheet has a short **role description** shown on the unit card (optional `Datasheet.description`, rendered for every faction that has one), the weapon table with keywords, and the ability texts, including the approximation and “not implemented” notes.
- A human Mechanicus player picks the Imperative with two buttons in the Command phase (action panel “Doctrina Imperatives” and the board toolbar “🛡 Protector” / “⚔ Conqueror”) and uses Defend the Divine Work from the Manipulus's action list or the toolbar. The header shows the active Imperative; the guidance line and the Command-phase help mention it.

**The checklist of “As at the table”** (`src/ui/phaseChecklist.ts`) has the Mechanicus steps a player has to remember at a real table. Each one is shown only when the army has the unit and the situation is there:

| Phase | Step | Shown when |
|---|---|---|
| Command | choose the Doctrina Imperative | always |
| Command | Canticles of the Omnissiah | Belisarius Cawl is alive |
| Command | Omnissiah's Blessing | an Enginseer is alive |
| Command | Objective Scouted | Rangers are near an objective you control |
| Movement | get out before the transport moves | a unit is inside a transport (any army) |
| Shooting | what Protector or Conqueror gives this turn | that Imperative was chosen |
| Fight | Data-spike | the Dominus's unit is engaged with a VEHICLE |
| Fight | Voices in the Code | Sicarians are engaged |
| Fight | Defend the Divine Work | the Manipulus's unit is engaged and it was not used yet |

The texts follow the rules and approximations listed above. The Imperative step says that at the table it is chosen at the start of the battle round.

## Compatibility

- Marines and Orks (and the Tyranids, Necrons and Aeldari) are unchanged: every new effect is keyed on a Mechanicus-only ability or state, and new state fields exist only in Mechanicus battles (`PlayerState.imperative` / `divineUsed`, `UnitState.warded` / `spiked`, `Objective.held`). The golden-master test and all earlier tests pass.
- Saves: `SCHEMA_VERSION` and the save format are unchanged. Old saves load as before; a Mechanicus save round-trips with its new fields. Multiplayer is not changed (the new commands are ordinary commands; no new networking).
- The visibility check got a bounding-box pre-filter (identical results, about 35 % faster AI in battles against large armies).

## Tests

`mechanicus.test.ts` (107 tests): every characteristic and weapon profile, keywords, composition and loadout limits, deployment in either seat against every opponent, each mechanic above with scripted dice (Imperatives incl. timing, FNP rolls, leader approximation, Divine Work lifetime, Objective Scouted, Rad-saturation, Breaching Command, cover / Ignores Cover / Omnispex / Stealth, Voices, Neurostatic, Repulsor Grid incl. a shooter dying, Data-spike), movement limits, shooting and fighting, Infiltrators in deployment, persistence, and the AI (Imperative choice, Tech-Priest positioning, Divine Work, whole battles against Marines and Orks with legal commands only). `armyBattles.test.ts`: complete AI-vs-AI battles for all 15 pairings through the real match pipeline. `ui/armies.test.tsx`: the selection screen, a human playing Mechanicus through the store, the Imperative and Divine Work buttons, the unit card text. `enginseer.test.ts`: the Enginseer's profile, points and builder attachment, the blessing (range, once per phase, D3 cap, Feel No Pain lifetime and rolls, auto-repair, the unit panel action, inside an attached unit, the AI), Lone Operative and Vengeance for the Omnissiah. `cawl.test.ts`: Cawl's profile, points and the Epic Hero limit, Self-repair and the canticle picked at the start of the Command phase, changing the canticle, Machine Vengeance re-rolls (shooting and melee), Shroudpsalm Stealth, Mantra of Discipline OC and Battle-shock, Lone Operative, the AI.
