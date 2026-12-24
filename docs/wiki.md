# In-app wiki

The main menu opens two articles for a player preparing a real game:

- "Custodes wiki" (Adeptus Custodes): Command Points, ka'tahs, Stratagems and characters
- "Mechanicus wiki" (Adeptus Mechanicus): Imperatives and Command Points, Stratagems, characters

Each card says when a rule is used, what it does, how it becomes available again ("Recharge"), when it pays off, and how the trainer differs. Each section ends with a quiz.

## Code

- `src/ui/wiki/types.ts`: the shape of a section, a card and a question
- `src/ui/wiki/command.ts`, `katahs.ts`, `stratagems.ts`, `characters.ts`: the Custodes content
- `src/ui/wiki/mechanicus/doctrines.ts`, `stratagems.ts`, `characters.ts`: the Mechanicus content. Core-rule texts that fit both armies use the same `tr()` keys as the Custodes cards, so change both places together
- `src/ui/wiki/WikiScreen.tsx`: the page and the quiz; `StartScreen.tsx` lists the articles (`WIKIS`) and opens them
- `src/ui/wiki/wiki.test.tsx`: the quiz flow, and checks on the real content (unique ids, valid answers)

The best score of each section is kept in `localStorage` under `wiki-best`, by section id, so ids must be unique across the articles and must not change. Only a run over the whole section counts. Nothing here touches the game state, saves or the multiplayer protocol.

## Sources

Wahapedia's 11th-edition transcription. The Custodes article was read 2026-12-23, the Mechanicus one 2026-12-24. It is not the official PDF, so the texts are unverified against Games Workshop's own files.

- [Core rules](https://wahapedia.ru/wh40k11ed/the-rules/core-rules/): 07 and 08 (Command Points, Battle-shock), 15 (Stratagems), 19 (attached units), 25 (Detachment Points)
- [Adeptus Custodes](https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/), book version 2.9.0 (December 2026), and the datasheet page of each character
- [Adeptus Mechanicus](https://wahapedia.ru/wh40k11ed/factions/adeptus-mechanicus/), Faction Pack version 1.5 (December 2026), the datasheet page of each character, and those of the Skitarii Rangers and Vanguard, Kataphron Destroyers, Kastelan Robots, Onager Dunecrawler, Ironstrider Ballistarii and Skorpius Dunerider. Core rules 24 (weapon and unit abilities) as well

The texts are our own words. The "Focused Ka'tah" of Boarding Actions on the same page belongs to the 10th edition and is left out.

## Limits

Custodes:

- The tips and several questions assume one roster: a Shield-Captain leading Custodian Guard, a second Custodian Guard, Venatari with lances and a Contemptor-Achillus.
- Detachments other than Guardians of the Throne are only named, with one sentence each.
- "Unspent CP stay" and "readiness lasts into the opponent's turn" are readings of the rules: no rule in the source takes either away.

Mechanicus:

- It covers the units, characters and detachment (Rad-Zone Corps) that the trainer has. Three other detachments are named in one card. The enhancements of Rad-Zone Corps are left out.
- "Strategic Commander gives CP while the Warlord is on the battlefield" is a reading: the rule only says that a model with the ability is your Warlord. So are "Cawl with the Mantra of Discipline supports the Imperatives of units within 6 inches" and "cover from Shroudpsalm does not add up with other cover". "Unspent CP stay" is one here too, and so is "Baleful Halo and Protector's −1 to hit work together".
- Not found in the source, so not in the article: whether an Enginseer can repair himself at the table, the order of the bombardment and other rules at the start of the first battle round, and how Torrent weapons work in Fire Overwatch.

Both:

- The "In the trainer" notes are written by hand. Update them when the engine starts to support a rule.
