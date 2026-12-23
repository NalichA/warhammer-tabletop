# Tabletop Trainer

CONTRIBUTING.md holds the conventions (read it before a rules, data or translation change); docs/ has one file per system, starting with docs/architecture.md.

## Checks

- While working, run the test files for what you changed: `npx vitest run <path>`. The full `npm test` takes about a minute, so run it once at the end, together with `npm run typecheck` and `npm run lint` (seconds).
- Don't re-run passing tests or benchmark unless asked. For a risky change (save format, multiplayer protocol, dice order), check as much as you need to.
- `golden.test.ts` and `aiEquivalence.test.ts` (3 tests) fail on the maintainer's Apple Silicon Mac on an unmodified `main`, while CI on Linux passes. To tell a real regression from this, compare the received hashes with those of a clean checkout. Don't re-record the tables on the Mac: the new hashes would break CI.
- Tests run with the Russian catalog, so expected UI and log text in tests is Russian.

## Things that are easy to get wrong

- Saved games, army codes and online games depend on ids and on the shape of the game state. Before changing either, look at `SCHEMA_VERSION`, `SAVE_FORMAT` and `PROTOCOL_VERSION`, because old saves and the other player's browser still use the old shape.
- A changed order or number of dice rolls changes every replay and the recorded AI games, even when the rules result looks the same.
- Don't fill in a Warhammer rule or stat from memory. Use a source you can cite, or say that it is unverified, because players learn the game from this app. Don't copy Games Workshop text.

## Scope

Do what was asked. List other problems you notice at the end instead of fixing them, because PRs here cover one topic.
