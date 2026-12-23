import type { DieHint, DieKind, Roller } from './dice'

// The player's own dice (tabletop mode): they roll real dice and type what came up. The engine wants every die at
// once, so a command is first run as a probe: dice of the player's kinds come from what was typed, and the first kind
// that runs out is what to ask for next — the whole handful at once, as at the table ("roll 12 to hit, need 3+").
// When nothing is missing the same queues drive the real run. Dice of other kinds come from `inner` (the app).

/** A queue per kind, re-rolls apart: `hit`, `hit+`. */
export type DiceQueues = Record<string, number[]>
export const queueKey = (h: DieHint) => `${h.kind}${h.reroll ? '+' : ''}`

/** The next handful the player has to roll: `count` dice of this kind. */
export interface DiceAsk { key: string; hint: DieHint; count: number }

/** A roller that takes the player's dice for `kinds`, the app's for the rest. Throws when a queue runs out. `left()`:
 * the typed dice not used (an attack paused for a re-roll goes on with them later). */
export function manualRoller(inner: Roller, kinds: readonly DieKind[], queues: DiceQueues): Roller & { left: () => DiceQueues } {
  const used: Record<string, number> = {}
  return {
    left: () => Object.fromEntries(Object.entries(queues).map(([k, q]) => [k, q.slice(used[k] ?? 0)]).filter(([, q]) => q.length)),
    d6: (h) => {
      if (!h || !kinds.includes(h.kind)) return inner.d6(h)
      const k = queueKey(h)
      const i = used[k] ?? 0
      const q = queues[k] ?? []
      if (i >= q.length) throw new Error(`no ${k} die`)
      used[k] = i + 1
      return q[i]
    },
    state: () => inner.state(),
  }
}

/**
 * Run `run` with the typed dice and find the first handful still missing (null: every die is there). Missing dice are
 * played as 6s for the count: a 6 never triggers a re-roll and is always saved, so a pool is counted whole. The handful
 * is the run of missing dice of one kind; re-rolls of the same kind in between do not break it.
 */
export function missingDice(inner: Roller, kinds: readonly DieKind[], queues: DiceQueues, run: (r: Roller) => void): DiceAsk | null {
  const used: Record<string, number> = {}
  let ask: DiceAsk | null = null
  let open = true
  const roller: Roller = {
    d6: (h) => {
      // a die of another kind closes the handful: the next weapon's hits come after this one's wounds and saves. The
      // app's own dice do not close a handful of saves or damage, which alternate with them one attack at a time.
      if (ask && open && h && h.kind !== ask.hint.kind && (kinds.includes(h.kind) || ask.hint.kind === 'hit' || ask.hint.kind === 'wound')) open = false
      if (!h || !kinds.includes(h.kind)) return inner.d6(h)
      const k = queueKey(h)
      const i = used[k] ?? 0
      used[k] = i + 1
      const have = queues[k]?.[i]
      if (have !== undefined) return have
      if (!ask) ask = { key: k, hint: h, count: 1 }
      else if (open && k === ask.key) ask.count++
      return 6
    },
    state: () => inner.state(),
  }
  run(roller)
  return ask
}
