import { useStore } from '../store'

/** Hints given before an action (where a model can go, whom it can target, what the move would bring). Only the tabletop
 * mode can turn them off («💡»). */
export const hintsOn = (s: { tabletop?: boolean; hideHints?: boolean }) => !(s.tabletop && s.hideHints)
/** The same hints for the position on the board: a situation asks what they would answer, so they wait for its card to close. */
export const boardHints = (s: { settings: { tabletop?: boolean; hideHints?: boolean }; puzzle: object | null }) => !s.puzzle && hintsOn(s.settings)
export const useAids = () => useStore(boardHints)
