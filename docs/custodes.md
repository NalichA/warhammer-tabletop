# Adeptus Custodes

The seventh army, added on 2026-11-28. Datasheets are taken from Wahapedia's 11th-edition transcription:
- book version 2.8.1, "last update October 2026", read 2026-11-28;
- the faction page is [adeptus-custodes](https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/);
- it is not the official PDF, so the numbers are unverified against GW's own files.

Code:
- `src/game/data/custodes.ts`: datasheets;
- `src/game/rules/custodes.ts`: army rules and attack modifiers;
- `src/game/rules/stratagems.ts` (`CUSTODES_STRATAGEMS`, `kaptaris`, `inAuramiteClad`): Stratagems and ka'tahs.

Tests: `src/game/__tests__/custodes.test.ts`.

## The Combat Patrol and the presets

The **1500-point preset is exactly the Combat Patrol: Adeptus Custodes box** released on 17.10.2026 with the 11th-edition codex:

- a Shield-Captain;
- six Sentinel Guard (two units of three);
- three Venatari;
- a Contemptor-Achillus Dreadnought (the box builds either an Achillus or a Galatus; the preset takes the Achillus).

That is 10 Custodians and a Dreadnought, **1170 points**. It is the one preset well below its limit; the army screen warns that the armies are uneven. Custodes have few models, and each one is very tough.

| Limit | List | Points |
|---|---|---|
| 500 | Shield-Captain, Sentinel Guard ×3 | 445 |
| 1000 | Shield-Captain, 2 × Sentinel Guard ×3, Contemptor-Achillus | 915 |
| 1500 | the Combat Patrol box | 1170 |
| 2000 | the box + Blade Champion, Custodian Guard ×3, Custodian Wardens ×3 | 1880 |
| 2500 | the 2000 list + Allarus Custodians ×3, Contemptor-Galatus | 2370 |

The Combat Patrol scenario (44″×30″) uses the box too: the Shield-Captain leads Sentinel Guard I.

**Points.** Dakkapedia (the source of the other armies' points, 2026-06-17) predates the Custodes codex, so the Custodes use the "YOUR 1ST UNIT COSTS" of the Wahapedia datasheets. For the other armies those agree with Dakkapedia within about ±13%. The Custodes became about 1.5 times more expensive in their codex. The Shield-Captain's 205 includes his Praesidium Shield (+25).

## Datasheets

M / T / Sv / W / Ld / OC / invulnerable save; every infantry model stands on a 40 mm base, the Dreadnoughts on 60 mm.

| Unit | Profile | Weapons (default) | Abilities |
|---|---|---|---|
| Shield-Captain (Leader: Sentinel Guard, Custodian Guard, Wardens) | 8″ 7 2+ 8 5+ 2 4+ | pyrithite spear: 12″ S10 AP−3 D3+2 Assault, **Melta 2**; in melee 8 attacks S8 AP−2 D2 Cleave 1 | Master of Ka'tahs, Praesidium Shield (−1 Damage to attacks on him), Aquila Commander, Deep Strike |
| Blade Champion (Leader: the same) | 8″ 7 2+ 7 5+ 2 4+ | vaultswords (Victus): 8 attacks S8 AP−3 D2 Precision | Swift Onslaught, Sword of the Throne |
| Sentinel Guard Sodality ×3 (BATTLELINE) | 8″ 7 2+ 5 5+ 3 4+ | sentinel blade: 12″ 4 shots S5 AP−1 D2 Assault, Close-Quarters; in melee 5 attacks S6 AP−2 D2 | Stand Vigil, Praesidium Shield (−1 to wound when S > T) |
| Custodian Guard Sodality ×3 (BATTLELINE) | 8″ 7 2+ 5 5+ 3 4+ | guardian spear: 24″ 2 shots S5 AP−1 D2 Rapid Fire 2, Assault; in melee 6 attacks S8 AP−2 D2 | Impenetrable Defence |
| Custodian Wardens ×2–3 | 8″ 7 2+ 6 5+ 2 4+ | guardian spear | Living Fortress |
| Allarus Custodians ×2–3 | 7″ 8 2+ 6 5+ 2 4+ | balistus grenade launcher 18″ Blast 1, guardian spear | Slayer of Tyrants |
| Venatari with Kinetic Destroyers ×3 (JUMP PACK, FLY) | 12″ 7 2+ 5 5+ 2 4+ | kinetic destroyer 18″ 4 shots S6 AP−2 Sustained Hits 1; tarsus buckler 5 attacks Sustained Hits 1 | Neutronium Cascade Mine, Strike from the Skies, Take Wing |
| Contemptor-Achillus Dreadnought | 9″ 10 2+ 12 5+ 3 5+ | dreadspear: 18″ 2 shots S10 AP−3 D3+2; in melee 5 attacks S12 AP−3 D3+3 **Lance**; 2 Lastrum storm bolters | Unyielding Ancient, Damaged 1–4, Deadly Demise D3 |
| Contemptor-Galatus Dreadnought | 9″ 10 2+ 12 5+ 3 4+ | warblade: 12″ Torrent 4 shots S6 AP−1 D2 Blast 2 Twin-linked; in melee 8 attacks S10 AP−2 D3 Cleave 1, Sustained Hits 1 against non-MONSTER/VEHICLE | Unyielding Ancient, Damaged 1–4, Deadly Demise D3 |

Wargear options in the army builder:
- Shield-Captain: pyrithite spear (default) or **Eternity-pattern paragon blade** (melee 6 attacks S10 AP−3 D3 Precision; no gun);
- Venatari: kinetic destroyers (default) or **verutum lances** (18″ 1 shot S10 AP−2 D3 Assault; melee 5 attacks S7 AP−2 D2 Lance, Precision). Strike from the Skies re-rolls only a unit with kinetic destroyers (the builder lets a unit mix both weapons, a real list cannot); Swift Ruin (the lance Venatari's cheaper Rapid Ingress) is not implemented.

Not taken: the Vexilla (+1 OC), the Shield-Captain's other weapons, the Achillus's other gun arms, the Allarus's axes.

New weapon keywords in the engine (every army can use them): **Melta X** (+X Damage within half range; such models form their own group in `shootPlan`), **Lance** (+1 to wound after a charge), and Sustained Hits that work only against non-MONSTER/VEHICLE targets (`sustainedNonMV`).

## Army rules

- **Martial Ka'tah.**
  - At the start of their Command phase all Custodes units are *readied*.
  - A readied unit may use one ka'tah, then it is not readied. The player chooses with buttons in the Stratagem panel; they are free and are not Stratagems, so the "one Stratagem per unit/phase" limits do not apply.
    - **Salvus**: shooting phase, before the unit shoots; penalties to BS, hit and wound rolls are ignored.
    - **Dacatarai**: fight phase; re-roll hit rolls of 1 against non-MONSTER/VEHICLE.
    - **Rendax**: fight phase; Lethal Hits against MONSTER/VEHICLE.
    - **Kaptaris**: offered as a reaction when an enemy picks the unit as a melee target; −1 to those hit rolls.
  - *Simplifications:*
    - Dacatarai is chosen when the unit is about to fight, not at the start of the Fight phase.
    - Salvus ignores the *net* penalty: a +1 and a −1 that cancel stay at 0.
    - Conservai and Calistus are not implemented: missions have no actions on engaged or shocked units, and movement has no "move through models" yet.
- **Master of Ka'tahs** (Shield-Captain). Once per battle round, when the unit he is in spends its readiness, it is readied again automatically.
- **Aegis of the Emperor.** Feel No Pain 5+ against mortal wounds. This covers Devastating Wounds and every other source of mortal wounds the engine rolls with dice.
- **Aquila Commander.** +1 CP at the start of each battle round while a Shield-Captain lives. *Simplification:* the game has no Warlord choice.
- **Deep Strike.** All the infantry.

The AI:
- uses Salvus before a volley that suffers a penalty;
- uses Rendax against a vehicle or monster and Dacatarai against everything else;
- uses Kaptaris when it saves half a wound or more;
- throws the Venatari's mine at the biggest enemy within 3″.

## Detachment: Guardians of the Throne

The first detachment on the faction page.

- **Martial Mastery.** When a unit is selected to fight, its melee attacks get Sustained Hits 1 or Lethal Hits. *Simplification:* the game picks — Lethal Hits when the weapon wounds only on 5+ or 6+, Sustained Hits 1 otherwise.
- Stratagems, all 1 CP:
  - **Prime Target** (re-roll one failed hit and one failed wound of a volley; the damage re-roll is not implemented);
  - **Unlimited Endurance** (after an Advance: Assault and a charge);
  - **Superhuman Focus** (a unit is readied again, once per battle round; usable at any moment of your turn rather than "at the end of a phase");
  - **In Auramite Clad** (reaction when targeted, not Wardens: AP of the attacks 1 worse).
- Not playable: Shield of Honour (needs the target choice of each enemy model) and Swift as the Eagle (a move in the opponent's turn). They are listed on the army screen.

## Abilities not implemented

Each is marked "[Not implemented …]" in the unit card:

- Vengeful Surge (Shield-Captain);
- Take Wing (Venatari).

Both are moves in the opponent's turn.

## Simplifications in abilities

- **Sword of the Throne.** The Blade Champion marks the toughest enemy unit at the start of the battle; after it dies, the toughest one left counts.
- **Swift Onslaught.**
  - A failed charge is re-rolled automatically.
  - An Advance is re-rolled with the usual "re-roll" button.
- **Neutronium Cascade Mine.** Used in your own turn, from the Stratagem panel.
