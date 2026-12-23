import { useStore } from '../store'

/** Hints given before an action (where a model can go, whom it can target, what the move would bring). Only the tabletop
 * mode can turn them off («💡»). */
export const hintsOn = (s: { tabletop?: boolean; hideHints?: boolean }) => !(s.tabletop && s.hideHints)
export const useAids = () => useStore((s) => hintsOn(s.settings))
