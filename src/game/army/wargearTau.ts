import type { Variant, WargearSpec } from './wargear'
import { tr } from '../../i18n/index'

// Wargear options of the T'au Empire (11th edition datasheets, Wahapedia). Drones are wargear: the loadouts below carry
// them (a gun drone is one more weapon, a shield drone +1 Wounds, a marker drone makes the unit MARKERLIGHT, a guardian
// drone −1 to wound ranged attacks against the unit). Battlesuit commanders take up to four weapons and support
// systems: the builder offers the common loadouts rather than every combination. See docs/tau.md.

const opt = (profile: string, label: string): Variant => ({ profile, label })
const single = (...variants: Variant[]): WargearSpec => ({ leader: variants, base: variants[0], groups: [] })
const upTo = (n: number) => () => n

export const TAU_WARGEAR: Record<string, WargearSpec> = {
  commanderEnforcer: single(
    opt('commanderEnforcerCloudspear', tr('Airbursting fragmentation projector, plasma rifle, gun drone, marker drone (Combat Patrol)')),
    opt('commanderEnforcer', tr('Burst cannon')),
    opt('commanderEnforcerFusion', tr('Two fusion blasters, plasma rifle, shield generator (4+ invulnerable), two shield drones (+2 wounds)')),
    opt('commanderEnforcerMissiles', tr('Burst cannon, three missile pods, shield generator (4+ invulnerable)')),
  ),
  commanderColdstar: single(
    opt('commanderColdstarMarker', tr('High-output burst cannon, missile pod, gun drone, marker drone')),
    opt('commanderColdstar', tr('High-output burst cannon')),
    opt('commanderColdstarFusion', tr('High-output burst cannon, two fusion blasters, shield generator (4+ invulnerable)')),
  ),
  cadreFireblade: single(
    opt('cadreFireblade', tr('Fireblade pulse rifle, no drones')),
    opt('cadreFirebladeDrones', tr('Marker drone and shield drone (+1 wound)')),
  ),
  ethereal: single(
    opt('ethereal', tr('Honour stave, no drones')),
    opt('etherealShield', tr('Two shield drones (+2 wounds)')),
  ),
  strikeTeam: {
    leader: [opt('strikeShasui', tr('Shas’ui: no drones')), opt('strikeShasuiDrones', tr('Shas’ui: guardian drone and shield drone (+1 wound)'))],
    base: opt('fireWarrior', tr('Pulse rifle')),
    groups: [{ id: 'carbines', label: tr('Pulse carbine instead of the pulse rifle (any number)'), variants: [opt('fireWarriorCarbine', tr('Pulse carbine'))], max: (size) => size - 1 }],
  },
  breacherTeam: {
    leader: [opt('breacherShasui', tr('Shas’ui: no drones')), opt('breacherShasuiDrones', tr('Shas’ui: guardian drone and shield drone (+1 wound)'))],
    base: opt('breacherWarrior', tr('Pulse blaster')),
    groups: [],
  },
  pathfinderTeam: {
    leader: [opt('pathfinderShasui', tr('Shas’ui: pulse carbine'))],
    base: opt('pathfinder', tr('Pulse carbine')),
    groups: [{ id: 'heavy', label: tr('Rail rifle or ion rifle instead of the pulse carbine (up to 3)'), variants: [opt('pathfinderRail', tr('Rail rifle')), opt('pathfinderIon', tr('Ion rifle'))], max: upTo(3) }],
  },
  stealthBattlesuits: {
    leader: [opt('stealthShasvre', tr('Shas’vre: burst cannon'))],
    base: opt('stealthSuit', tr('Burst cannon')),
    groups: [{ id: 'fusion', label: tr('Fusion blaster instead of the burst cannon (up to 2)'), variants: [opt('stealthFusion', tr('Fusion blaster'))], max: upTo(2) }],
  },
  broadsides: {
    base: opt('broadside', tr('Heavy rail rifle')),
    groups: [{ id: 'missiles', label: tr('High-yield missile pods instead of the heavy rail rifle (any number)'), variants: [opt('broadsideMissiles', tr('High-yield missile pods'))], max: (size) => size }],
  },
  hammerhead: single(opt('hammerhead', tr('Railgun and two twin pulse carbines')), opt('hammerheadIon', tr('Ion cannon and two twin pulse carbines'))),
  ghostkeel: single(opt('ghostkeel', tr('Fusion collider and twin T’au flamer')), opt('ghostkeelRaker', tr('Cyclic ion raker and twin T’au flamer'))),
  riptide: single(opt('riptide', tr('Heavy burst cannon and twin plasma rifle')), opt('riptideIon', tr('Ion accelerator and twin plasma rifle'))),
}
