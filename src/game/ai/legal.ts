import { engagedUnits, unitsOf } from '../gameState'
import { actor, hyperPending, validate } from '../engine'
import { HYPER_ADAPTATIONS } from '../rules/detachments'
import type { Command, GameState } from '../types'

// A safety net under the AI. The engine refuses an illegal command, and the AI, asked again in the same position, gives
// the same answer: the battle would stand still on its turn. So a refused plan is replaced by a small legal step.

/** What the deciding side can do instead of `refused`, the closest to the plan first. Not checked yet. */
function insteadOf(s: GameState, refused: Command): Command[] {
  if (hyperPending(s)) return HYPER_ADAPTATIONS.map((choice) => ({ type: 'hyperAdaptation', choice }))
  if (s.pendingCharge) return [{ type: 'skipCharge', unitId: s.pendingCharge.unitId }]
  if (s.pendingReroll) return [{ type: 'rerollChoice', reroll: false }]
  if (s.reaction) return [{ type: 'passReaction' }]
  const out: Command[] = []
  if (refused.type === 'move') {
    // the same move with the bonus the plan left out, else the unit stays where it is and the others still move
    if (!refused.swift) out.push({ ...refused, swift: true })
    out.push({ type: 'move', unitId: refused.unitId, mode: refused.mode, positions: {} }, { type: 'move', unitId: refused.unitId, mode: 'normal', positions: {} })
  }
  // the Fight phase does not end while a unit still has to fight
  if (s.phase === 'fight')
    for (const u of unitsOf(s, actor(s))) for (const e of engagedUnits(s, u)) out.push({ type: 'fight', unitId: u.id, targetId: e.id })
  out.push({ type: 'endPhase' })
  return out
}

/** `planned` when the engine allows it, else the first legal substitute; null when there is none. */
export function legalCommand(s: GameState, planned: Command): Command | null {
  if (validate(s, planned).ok) return planned
  return insteadOf(s, planned).find((c) => validate(s, c).ok) ?? null
}
