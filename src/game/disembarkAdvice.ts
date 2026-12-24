import { alive, fmt, weaponsOf } from './gameState'
import { movePreview } from './movePreview'
import { disembark, disembarkMode } from './rules/transports'
import type { GameState, Vec } from './types'
import { quote, tr } from '../i18n/index'

// “Really get out here?” for beginners: infantry set up in the open next to its transport was shot down in 6 of the 17
// analysed battles. The numbers are those of the move preview (movePreview.ts), taken for the unit as it would stand
// right after getting out. Pure: the state is never changed.

/** Ask when the enemies that could shoot the unit would together take this share of its wounds, on average. */
export const EXPOSED_SHARE = 0.5
/** A charge at least this likely is worth naming. */
const LIKELY_CHARGE = 0.5

export interface DisembarkWarning {
  why: string[]
}

const names = (rows: { name: string }[]) => rows.slice(0, 3).map((r) => quote(r.name)).join(', ') + (rows.length > 3 ? ` +${rows.length - 3}` : '')

/** Why getting out at these positions (a legal set-up) may waste the unit, or null: the enemy can shoot half of it
 * away, or it gets out after its transport moved (so it stays there) with guns that reach nobody. */
export function disembarkWarning(s: GameState, unitId: string, positions: Record<string, Vec>): DisembarkWarning | null {
  const inside = s.embarked?.find((u) => u.id === unitId)
  const transport = s.units.find((u) => u.id === inside?.embarkedIn)
  if (!inside || !transport) return null
  const tactical = disembarkMode(transport) === 'tactical'
  const out = structuredClone(s)
  disembark(out, unitId, positions)
  const p = movePreview(out, unitId, {}, 'normal')
  if (!p) return null
  const wounds = alive(inside).reduce((a, m) => a + m.wounds, 0)
  const dmg = p.shotBy.reduce((a, r) => a + r.dmg, 0)
  const exposed = dmg >= wounds * EXPOSED_SHARE
  const armed = alive(inside).some((m) => weaponsOf(m).some((w) => w.profiles.some((x) => x.range !== 'melee')))
  const idle = armed && !p.canShoot.length
  if (!exposed && !(idle && !tactical)) return null
  const why: string[] = []
  if (idle) why.push(tr('From here the unit has nobody to shoot.'))
  if (p.shotBy.length) why.push(tr('Enemies that can shoot it here: {count} ({list}). If all of them do: ~{fmt} wounds, the unit has {wounds}.', { count: p.shotBy.length, list: names(p.shotBy), fmt: fmt(dmg), wounds }))
  const chargers = p.chargedBy.filter((c) => c.p >= LIKELY_CHARGE)
  if (chargers.length) why.push(tr('They will probably reach it with a charge: {list}.', { list: names(chargers) }))
  why.push(tactical
    ? tr('The transport has not moved yet: after getting out, move the unit behind cover, within range of its guns.')
    : tr('The transport has already moved: after getting out the unit stays where it is this turn.'))
  return { why }
}
