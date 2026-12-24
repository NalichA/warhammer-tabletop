# In-app wiki

"Custodes wiki" in the main menu opens an article for a player preparing a real game with the Adeptus Custodes: Command Points, ka'tahs, Stratagems and characters. Each card says when a rule is used, what it does, how it becomes available again ("Recharge"), when it pays off, and how the trainer differs. Each section ends with a quiz.

## Code

- `src/ui/wiki/types.ts`: the shape of a section, a card and a question
- `src/ui/wiki/command.ts`, `katahs.ts`, `stratagems.ts`, `characters.ts`: the content
- `src/ui/wiki/WikiScreen.tsx`: the page and the quiz; `StartScreen.tsx` opens it
- `src/ui/wiki/wiki.test.tsx`: the quiz flow, and checks on the real content (unique ids, valid answers)

The best score of each section is kept in `localStorage` under `wiki-best`. Only a run over the whole section counts. Nothing here touches the game state, saves or the multiplayer protocol.

## Sources

Wahapedia's 11th-edition transcription, read 2026-12-23. It is not the official PDF, so the texts are unverified against Games Workshop's own files.

- [Core rules](https://wahapedia.ru/wh40k11ed/the-rules/core-rules/): 07 and 08 (Command Points, Battle-shock), 15 (Stratagems), 19 (attached units), 25 (Detachment Points)
- [Adeptus Custodes](https://wahapedia.ru/wh40k11ed/factions/adeptus-custodes/), book version 2.9.0 (December 2026), and the datasheet page of each character

The texts are our own words. The "Focused Ka'tah" of Boarding Actions on the same page belongs to the 10th edition and is left out.

## Limits

- The tips and several questions assume one roster: a Shield-Captain leading Custodian Guard, a second Custodian Guard, Venatari with lances and a Contemptor-Achillus.
- Detachments other than Guardians of the Throne are only named, with one sentence each.
- "Unspent CP stay" and "readiness lasts into the opponent's turn" are readings of the rules: no rule in the source takes either away.
- The "In the trainer" notes are written by hand. Update them when the engine starts to support a rule.
