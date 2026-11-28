import { VARIANT_FROM } from '../game/data/wargearExtra'
// Original blueprint-style tokens: a top-down technical drawing of each model
// on its base (no Games Workshop artwork). 100×100, ALL art faces +x; the board
// flips the built-in portraits of the army that stands on the east side so both
// armies face each other. The board clips them to the base.

export const BLUEPRINT_LINE = {
  marines: '#8fd3ff',
  orks: '#b9e66b',
  tyranids: '#ff7a8a',
  necrons: '#e6eef7',
  aeldari: '#c79bff',
  adeptus_mechanicus: '#f0b24a',
  adeptus_custodes: '#fde68a',
  chaos_space_marines: '#ff6b5a',
  tau_empire: '#7fd3ff',
} as const
const PAPER = '#0a1f3a'

/** Shared base: rim, inch-style ticks, facing arrow. */
function base(c: string, figure: string, mirror: boolean): string {
  const ticks = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    const r0 = i % 6 === 0 ? 40 : 43
    return `<line x1="${50 + Math.cos(a) * r0}" y1="${50 + Math.sin(a) * r0}" x2="${50 + Math.cos(a) * 46}" y2="${50 + Math.sin(a) * 46}"/>`
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="49" fill="${PAPER}"/>
  <g stroke="${c}" fill="none" opacity="0.18" stroke-width="0.5"><line x1="4" y1="50" x2="96" y2="50"/><line x1="50" y1="4" x2="50" y2="96"/><circle cx="50" cy="50" r="30"/></g>
  <g stroke="${c}" stroke-width="0.9" opacity="0.7">${ticks}</g>
  <circle cx="50" cy="50" r="46.5" fill="none" stroke="${c}" stroke-width="3.2"/>
  <g transform="${mirror ? 'translate(100 0) scale(-1 1)' : ''}" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M91 45 L98 50 L91 55 Z" fill="${c}" stroke="none"/>
    ${figure}
  </g>
</svg>`
}

const f = (c: string, o = 0.22) => `fill="${c}" fill-opacity="${o}"`

// ---------------------------------------------------------------- Space Marines

type MarineGear = 'rifle' | 'rifleGL' | 'swordPistol' | 'chainPistol' | 'bolterSword' | 'plasma' | 'pyre' | 'swordShield'

function marine(gear: MarineGear, opts: { sergeant?: boolean; officer?: boolean } = {}): string {
  const c = BLUEPRINT_LINE.marines
  const cape = opts.officer
    ? `<path d="M40 22 Q16 30 14 50 Q16 70 40 78" ${f(c, 0.08)} stroke-dasharray="3 2"/>`
    : ''
  const backpack = `<rect x="23" y="37" width="13" height="26" rx="3" ${f(c)}/><circle cx="27" cy="42" r="2.6" ${f(c, 0.3)}/><circle cx="27" cy="58" r="2.6" ${f(c, 0.3)}/>`
  const torso = `<ellipse cx="47" cy="50" rx="14" ry="19" ${f(c)}/><line x1="40" y1="50" x2="54" y2="50" opacity="0.5"/>`
  const pauldron = (y: number) => `<circle cx="45" cy="${y}" r="11" ${f(c, 0.2)}/><circle cx="45" cy="${y}" r="7" fill="none" stroke-dasharray="2 1.5" opacity="0.7"/>`
  const chevron = opts.sergeant ? `<path d="M40 28 L45 33 L50 28" fill="none" stroke-width="1.8"/>` : ''
  const head = `<circle cx="56" cy="50" r="7.5" ${f(c, 0.25)}/><line x1="61.5" y1="46" x2="61.5" y2="54" stroke-width="2.4"/>`
    + (opts.sergeant ? `<line x1="49" y1="50" x2="63" y2="50" stroke-width="2.2"/>` : '')
    + (opts.officer ? `<line x1="47" y1="50" x2="64" y2="50" stroke-width="3.2"/><path d="M50 40 Q57 37 63 42 M50 60 Q57 63 63 58" fill="none" stroke-dasharray="2 1.5"/>` : '')
  const rifle = `<rect x="55" y="55" width="34" height="6" rx="1.5" ${f(c, 0.3)}/><rect x="64" y="51.5" width="9" height="3.5" ${f(c, 0.3)}/><rect x="67" y="61" width="4.5" height="6" ${f(c, 0.3)}/>`
  const gl = `<rect x="58" y="63" width="21" height="7.5" rx="3.5" ${f(c, 0.3)}/><circle cx="79" cy="66.75" r="3.8" ${f(c, 0.4)}/>`
  const sword = `<line x1="54" y1="32" x2="90" y2="22" stroke-width="2.6"/><line x1="55" y1="27" x2="58" y2="37" stroke-width="2"/>`
  const pistol = `<rect x="57" y="61" width="15" height="5" rx="1.5" ${f(c, 0.3)}/>`
  const chainsword = `<line x1="54" y1="32" x2="86" y2="24" stroke-width="4"/><line x1="58" y1="31" x2="84" y2="24.5" stroke-width="1" stroke-dasharray="1.5 1.5" stroke="${PAPER}"/>`
  // plasma incinerator: a long barrel with coolant rings; pyreblaster: a short nozzle fed by a fuel line
  const plasma = `<rect x="55" y="55" width="36" height="7" rx="2" ${f(c, 0.3)}/><circle cx="66" cy="58.5" r="4.2" ${f(c, 0.45)}/><circle cx="76" cy="58.5" r="4.2" ${f(c, 0.45)}/><line x1="88" y1="58.5" x2="94" y2="58.5" stroke-width="2.8"/>`
  const pyre = `<rect x="55" y="55" width="26" height="8" rx="3" ${f(c, 0.3)}/><path d="M81 54 L92 51 L92 67 L81 64 Z" ${f(c, 0.45)}/><path d="M36 62 Q44 72 58 64" fill="none" stroke-dasharray="2 1.5"/>`
  const shield = `<path d="M52 60 L70 58 L72 72 L60 80 L50 72 Z" ${f(c, 0.35)}/><line x1="60" y1="62" x2="61" y2="76" opacity="0.7"/>`
  const weapon = {
    rifle, rifleGL: rifle + gl, swordPistol: sword + pistol, chainPistol: chainsword + pistol,
    bolterSword: sword + rifle, plasma, pyre, swordShield: sword + shield,
  }[gear]
  return base(c, cape + backpack + torso + pauldron(30) + pauldron(70) + chevron + head + weapon, false)
}

// ---------------------------------------------------------------- vehicles

/** Redemptor Dreadnought from above: sarcophagus hull, fist arm, macro plasma arm, shoulder launchers. */
function redemptor(): string {
  const c = BLUEPRINT_LINE.marines
  return base(c, `
    <rect x="20" y="30" width="14" height="12" rx="3" ${f(c, 0.15)}/><rect x="20" y="58" width="14" height="12" rx="3" ${f(c, 0.15)}/>
    <rect x="28" y="26" width="38" height="48" rx="9" ${f(c)}/>
    <line x1="34" y1="34" x2="34" y2="66" opacity="0.6"/><line x1="40" y1="34" x2="40" y2="66" opacity="0.6"/>
    <rect x="46" y="38" width="14" height="24" rx="3" ${f(c, 0.3)}/>
    <rect x="60" y="43" width="11" height="14" rx="3" ${f(c, 0.35)}/><line x1="68" y1="46" x2="68" y2="54" stroke-width="2.6"/>
    <rect x="33" y="28" width="9" height="7" ${f(c, 0.35)}/><rect x="33" y="65" width="9" height="7" ${f(c, 0.35)}/>
    <rect x="42" y="12" width="20" height="12" rx="3" ${f(c, 0.25)}/>
    <rect x="60" y="9" width="16" height="18" rx="3" ${f(c, 0.35)}/><line x1="64" y1="11" x2="64" y2="25" opacity="0.7"/><line x1="68" y1="11" x2="68" y2="25" opacity="0.7"/><line x1="72" y1="11" x2="72" y2="25" opacity="0.7"/>
    <rect x="42" y="74" width="20" height="14" rx="3" ${f(c, 0.25)}/>
    <rect x="60" y="76" width="31" height="9" rx="2" ${f(c, 0.3)}/><circle cx="66" cy="80.5" r="3" fill="none"/><circle cx="74" cy="80.5" r="3" fill="none"/>
    <rect x="70" y="58" width="13" height="5" rx="2" ${f(c, 0.4)}/>
  `, false)
}

/** Deff Dread from above: riveted barrel body, pilot hatch, klaw, big shoota, skorcha, exhaust stacks. */
function deffDread(): string {
  const c = BLUEPRINT_LINE.orks
  const rivets = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2
    return `<circle cx="${46 + Math.cos(a) * 17}" cy="${50 + Math.sin(a) * 17}" r="1.1" fill="${c}" stroke="none"/>`
  }).join('')
  return base(c, `
    <circle cx="24" cy="38" r="4.5" ${f(c, 0.3)}/><circle cx="24" cy="62" r="4.5" ${f(c, 0.3)}/>
    <circle cx="46" cy="50" r="21" ${f(c)}/>${rivets}
    <circle cx="48" cy="50" r="9" ${f(c, 0.3)}/><line x1="44" y1="50" x2="54" y2="50"/>
    <path d="M52 32 L66 22 L72 26 L60 36 Z" ${f(c, 0.25)}/>
    <path d="M70 20 L86 14 L82 20 L90 22 L80 27 L72 26 Z" ${f(c, 0.4)}/>
    <path d="M52 68 L64 76 L60 80 L50 74 Z" ${f(c, 0.25)}/>
    <rect x="60" y="74" width="30" height="9" rx="2" ${f(c, 0.3)}/><line x1="82" y1="76.5" x2="93" y2="76.5"/><line x1="82" y1="80.5" x2="93" y2="80.5"/>
    <rect x="64" y="46" width="14" height="8" rx="3" ${f(c, 0.35)}/><path d="M78 46 L86 43 L86 57 L78 54 Z" ${f(c, 0.5)}/>
  `, false)
}

// ---------------------------------------------------------------- Orks

type OrkGear = 'sluggaChoppa' | 'bigShoota' | 'rokkit' | 'bigChoppa' | 'kustomChoppa' | 'krumpa'

/** `nob`: bigger, with shoulder spikes; `boss`: bigger still, with a horned helmet; `kommando`: a bandana and a knife. */
function ork(gear: OrkGear, opts: { nob?: boolean; boss?: boolean; kommando?: boolean } = {}): string {
  const c = BLUEPRINT_LINE.orks
  const k = opts.boss ? 1.22 : opts.nob ? 1.12 : 1
  const plate = (y: number, s: number) => `<path d="M34 ${y - 9 * s} L50 ${y - 12 * s} L56 ${y - 2 * s} L52 ${y + 9 * s} L36 ${y + 10 * s} L30 ${y} Z" ${f(c, 0.2)}/><line x1="38" y1="${y - 4 * s}" x2="48" y2="${y + 4 * s}" opacity="0.6"/>`
  const body = `<g transform="translate(46 50) scale(${k}) translate(-46 -50)">
    <ellipse cx="44" cy="50" rx="16" ry="21" ${f(c)}/>
    ${plate(29, 1)}${plate(71, -1)}
    <circle cx="61" cy="50" r="8.5" ${f(c, 0.25)}/>
    <path d="M67 45.5 L71 44 L68.5 48 Z M67 54.5 L71 56 L68.5 52 Z" fill="${c}" stroke="none"/>
    <circle cx="64" cy="47" r="1.2" fill="${c}" stroke="none"/><circle cx="64" cy="53" r="1.2" fill="${c}" stroke="none"/>
    ${opts.nob || opts.boss ? `<path d="M56 42 L50 33 L60 41 Z M56 58 L50 67 L60 59 Z" ${f(c, 0.5)}/><circle cx="44" cy="50" r="27" fill="none" stroke-dasharray="1.5 3" opacity="0.6"/>` : ''}
    ${opts.boss ? `<path d="M58 42 L52 30 L64 40 Z M58 58 L52 70 L64 60 Z" ${f(c, 0.7)}/><path d="M30 34 L22 26 M30 66 L22 74 M26 50 L16 50" stroke-width="2.6"/>` : ''}
    ${opts.kommando ? `<path d="M55 43 L66 44 L66 47 L55 46 Z" ${f(c, 0.8)}/><path d="M55 44 L49 39 M55 45 L48 43" stroke-width="1.4"/>` : ''}
  </g>`
  const choppa = (big: boolean) => `<line x1="52" y1="${big ? 30 : 32}" x2="${big ? 84 : 76}" y2="${big ? 18 : 24}" stroke-width="2.4"/><path d="M${big ? 78 : 71} ${big ? 12 : 18} L${big ? 90 : 81} ${big ? 10 : 17} L${big ? 92 : 82} ${big ? 24 : 28} L${big ? 82 : 74} ${big ? 24 : 27} Z" ${f(c, 0.35)}/>`
  const slugga = `<rect x="58" y="61" width="15" height="6" rx="1.5" ${f(c, 0.3)}/>`
  const weapon = {
    sluggaChoppa: choppa(false) + slugga,
    bigChoppa: choppa(true) + slugga,
    bigShoota: `<rect x="55" y="55" width="35" height="10" rx="2" ${f(c, 0.3)}/><line x1="80" y1="58" x2="93" y2="58"/><line x1="80" y1="62" x2="93" y2="62"/><circle cx="62" cy="69" r="4.5" ${f(c, 0.35)}/>`,
    rokkit: `<rect x="34" y="59" width="54" height="9" rx="4.5" ${f(c, 0.3)}/><path d="M88 59 L96 63.5 L88 68 Z" ${f(c, 0.6)}/><line x1="44" y1="59" x2="44" y2="68"/>`,
    kustomChoppa: choppa(true) + `<rect x="56" y="58" width="26" height="9" rx="2" ${f(c, 0.3)}/><line x1="76" y1="60.5" x2="88" y2="60.5"/><line x1="76" y1="64.5" x2="88" y2="64.5"/><circle cx="64" cy="70" r="3.5" ${f(c, 0.35)}/>`,
    krumpa: `<path d="M54 26 L74 22 L84 30 L80 40 L66 40 L56 36 Z" ${f(c, 0.45)}/><path d="M74 22 L88 18 M80 30 L92 28 M80 38 L90 40" stroke-width="2.6"/>` + `<rect x="56" y="58" width="24" height="8" rx="2" ${f(c, 0.3)}/><line x1="74" y1="60.5" x2="86" y2="60.5"/>`,
  }[gear]
  return base(c, body + weapon, false)
}

/** Gretchin: a small grot with big ears and a little blasta. */
function gretchin(): string {
  const c = BLUEPRINT_LINE.orks
  return base(c, `
    <ellipse cx="46" cy="50" rx="11" ry="14" ${f(c)}/>
    <circle cx="60" cy="50" r="7" ${f(c, 0.25)}/>
    <path d="M58 43 L52 30 L62 42 Z M58 57 L52 70 L62 58 Z" ${f(c, 0.35)}/>
    <circle cx="63" cy="47.5" r="1" fill="${c}" stroke="none"/><circle cx="63" cy="52.5" r="1" fill="${c}" stroke="none"/>
    <rect x="54" y="58" width="22" height="5" rx="1.5" ${f(c, 0.3)}/><line x1="70" y1="60.5" x2="80" y2="60.5"/>
  `, false)
}

// ---------------------------------------------------------------- Tyranids

/** Hive Tyrant: huge winged monster, crest and horns, bonesword arm, scything talons. */
function hiveTyrant(): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <path d="M34 34 Q8 14 6 44 Q20 38 32 46 Z" ${f(c, 0.12)}/><path d="M34 66 Q8 86 6 56 Q20 62 32 54 Z" ${f(c, 0.12)}/>
    <ellipse cx="42" cy="50" rx="21" ry="25" ${f(c)}/>
    <path d="M26 40 Q42 36 58 40 M24 50 Q42 46 60 50 M26 60 Q42 56 58 60" fill="none" opacity="0.55"/>
    <path d="M56 40 L72 38 L82 50 L72 62 L56 60 Z" ${f(c, 0.3)}/><circle cx="70" cy="45" r="2" fill="${c}" stroke="none"/><circle cx="70" cy="55" r="2" fill="${c}" stroke="none"/>
    <path d="M66 36 L80 22 L74 38 Z M66 64 L80 78 L74 62 Z" ${f(c, 0.5)}/>
    <path d="M48 26 L92 10 L86 20 L56 36 Z" ${f(c, 0.35)}/><path d="M58 24 Q66 16 74 18" fill="none" stroke-dasharray="2 1.5"/>
    <path d="M48 74 L90 86 L82 72 L56 64 Z" ${f(c, 0.35)}/><path d="M62 70 L74 80 M68 68 L80 78" fill="none"/>
  `, false)
}

type TermaGear = 'fleshborer' | 'shard' | 'spike' | 'web'

/** Termagant: small hunched body, clawed forelimbs, a living gun. */
function termagant(gear: TermaGear): string {
  const c = BLUEPRINT_LINE.tyranids
  const gun = {
    fleshborer: `<path d="M54 56 L84 56 L84 62 L54 62 Z" ${f(c, 0.3)}/><circle cx="84" cy="59" r="3" ${f(c, 0.4)}/>`,
    shard: `<path d="M52 54 L80 52 L88 60 L80 68 L52 64 Z" ${f(c, 0.35)}/><line x1="62" y1="54" x2="62" y2="66"/>`,
    spike: `<path d="M52 57 L92 57 L92 61 L52 61 Z" ${f(c, 0.3)}/><line x1="76" y1="52" x2="76" y2="66"/>`,
    web: `<circle cx="70" cy="60" r="9" ${f(c, 0.3)}/><path d="M70 60 L90 48 M70 60 L92 60 M70 60 L90 72" fill="none" stroke-dasharray="2 1.5"/>`,
  }[gear]
  return base(c, `
    <ellipse cx="40" cy="50" rx="16" ry="19" ${f(c)}/><path d="M26 42 Q40 38 54 42 M26 58 Q40 62 54 58" fill="none" opacity="0.5"/>
    <circle cx="58" cy="48" r="8" ${f(c, 0.28)}/><path d="M64 44 L72 40 L68 48 Z" ${f(c, 0.4)}/>
    <path d="M52 38 L68 28 L64 38 Z" ${f(c, 0.3)}/>${gun}
  `, false)
}

/** Hormagaunt: lean sprinter with two huge scything talons. */
function hormagaunt(): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <ellipse cx="38" cy="50" rx="13" ry="16" ${f(c)}/><path d="M28 42 L48 46 M28 58 L48 54" fill="none" opacity="0.5"/>
    <circle cx="54" cy="50" r="7" ${f(c, 0.28)}/>
    <path d="M46 36 Q70 14 92 20 Q76 26 62 42 Z" ${f(c, 0.4)}/><path d="M46 64 Q70 86 92 80 Q76 74 62 58 Z" ${f(c, 0.4)}/>
    <path d="M26 48 Q10 50 6 56" fill="none"/>
  `, false)
}

type WarriorGear = 'devourer' | 'venom' | 'strangler'

/** Tyranid Warrior / Prime: armoured four-armed shooter. */
function warrior(gear: WarriorGear, prime = false): string {
  const c = BLUEPRINT_LINE.tyranids
  const gun = {
    devourer: `<path d="M56 52 L88 52 L88 60 L56 60 Z" ${f(c, 0.3)}/><path d="M88 54 L94 50 M88 58 L94 62" fill="none"/>`,
    venom: `<rect x="54" y="50" width="38" height="11" rx="5" ${f(c, 0.35)}/><circle cx="92" cy="55.5" r="4" ${f(c, 0.5)}/><line x1="66" y1="50" x2="66" y2="61"/>`,
    strangler: `<path d="M54 52 L84 48 L94 56 L84 64 L54 60 Z" ${f(c, 0.35)}/><path d="M60 54 Q74 50 88 56" fill="none"/>`,
  }[gear]
  return base(c, `
    <path d="M30 32 Q14 40 14 50 Q14 60 30 68 Z" ${f(c, 0.12)}/>
    <ellipse cx="42" cy="50" rx="18" ry="22" ${f(c)}/><path d="M28 38 Q42 34 56 38 M26 50 H58 M28 62 Q42 66 56 62" fill="none" opacity="0.55"/>
    <circle cx="44" cy="30" r="9" ${f(c, 0.25)}/><circle cx="44" cy="70" r="9" ${f(c, 0.25)}/>
    <path d="M58 42 L72 40 L78 50 L72 60 L58 58 Z" ${f(c, 0.3)}/><path d="M66 38 L76 28 L72 40 Z M66 62 L76 72 L72 60 Z" ${f(c, 0.5)}/>
    ${prime ? `<path d="M42 50 m-26 0 a26 26 0 1 0 52 0 a26 26 0 1 0 -52 0" fill="none" stroke-dasharray="1.5 3" opacity="0.6"/><path d="M50 22 L56 14 L62 22" fill="none" stroke-width="1.8"/>` : ''}
    ${gun}
    <path d="M52 30 L74 24 L68 30 Z M52 70 L74 76 L68 70 Z" ${f(c, 0.4)}/>
  `, false)
}

// ---------------------------------------------------------------- Necrons

/** Necron Warrior: skeletal metal body, rib lines, gauss flayer. */
/** Winged Tyranid Prime: a warrior body with broad membranous wings and long talons. */
function wingedPrime(): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <path d="M36 34 Q10 8 4 34 Q18 34 30 44 Z" ${f(c, 0.14)}/><path d="M36 66 Q10 92 4 66 Q18 66 30 56 Z" ${f(c, 0.14)}/>
    <path d="M10 20 L26 38 M8 30 L26 42 M10 80 L26 62 M8 70 L26 58" fill="none" opacity="0.6"/>
    <ellipse cx="44" cy="50" rx="16" ry="19" ${f(c)}/>
    <path d="M58 43 L71 41 L77 50 L71 59 L58 57 Z" ${f(c, 0.3)}/><path d="M66 39 L75 29 L71 41 Z M66 61 L75 71 L71 59 Z" ${f(c, 0.5)}/>
    <path d="M52 34 L88 22 L80 32 L58 40 Z M52 66 L88 78 L80 68 L58 60 Z" ${f(c, 0.4)}/>
    <path d="M44 50 m-24 0 a24 24 0 1 0 48 0 a24 24 0 1 0 -48 0" fill="none" stroke-dasharray="1.5 3" opacity="0.6"/>
  `, false)
}

/** Zoanthrope: a huge psychic head over a withered body; the Neurothrope has a crest of synapse nodes. */
function zoanthrope(neuro = false): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <path d="M30 44 Q20 50 30 56 L40 54 L40 46 Z" ${f(c, 0.15)}/>
    <ellipse cx="56" cy="50" rx="22" ry="24" ${f(c, 0.28)}/>
    <path d="M42 38 Q56 30 70 38 M40 50 Q56 44 72 50 M42 62 Q56 70 70 62" fill="none" opacity="0.6"/>
    <circle cx="74" cy="44" r="2" fill="${c}" stroke="none"/><circle cx="74" cy="56" r="2" fill="${c}" stroke="none"/>
    <circle cx="56" cy="50" r="31" fill="none" stroke-dasharray="2 3" opacity="0.5"/>
    ${neuro ? `<circle cx="46" cy="32" r="3" ${f(c, 0.6)}/><circle cx="56" cy="27" r="3" ${f(c, 0.6)}/><circle cx="66" cy="32" r="3" ${f(c, 0.6)}/>` : ''}
  `, false)
}

/** Carnifex: a hulking armoured beast with two pairs of scything talons. */
function carnifex(): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <ellipse cx="42" cy="50" rx="24" ry="27" ${f(c)}/>
    <path d="M24 36 Q42 28 60 36 M22 50 H62 M24 64 Q42 72 60 64" fill="none" opacity="0.55"/>
    <path d="M62 40 L78 38 L86 50 L78 62 L62 60 Z" ${f(c, 0.35)}/><path d="M80 44 L90 40 M80 56 L90 60" stroke-width="2.6"/>
    <path d="M50 26 L84 10 L80 20 L58 32 Z M50 74 L84 90 L80 80 L58 68 Z" ${f(c, 0.4)}/>
    <path d="M56 30 L90 24 L84 32 Z M56 70 L90 76 L84 68 Z" ${f(c, 0.3)}/>
    <path d="M28 30 L22 20 M36 26 L34 16 M28 70 L22 80 M36 74 L34 84" stroke-width="2.4"/>
  `, false)
}

/** Barbgaunt: a squat gaunt carrying a long barblauncher on its back. */
function barbgaunt(): string {
  const c = BLUEPRINT_LINE.tyranids
  return base(c, `
    <ellipse cx="44" cy="50" rx="15" ry="17" ${f(c)}/>
    <circle cx="61" cy="50" r="7.5" ${f(c, 0.25)}/><path d="M66 45 L72 42 M66 55 L72 58" stroke-width="2"/>
    <path d="M30 42 L84 34 L88 40 L32 50 Z" ${f(c, 0.35)}/><circle cx="86" cy="37" r="4" ${f(c, 0.5)}/>
    <path d="M40 36 L36 28 M50 34 L48 26" stroke-width="1.8"/>
  `, false)
}

function necronWarrior(): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    <ellipse cx="42" cy="50" rx="13" ry="21" ${f(c)}/>
    <path d="M32 38 H52 M32 44 H52 M32 50 H52 M32 56 H52 M32 62 H52" fill="none" opacity="0.5"/><line x1="42" y1="30" x2="42" y2="70" opacity="0.6"/>
    <circle cx="44" cy="30" r="6" ${f(c, 0.28)}/><circle cx="44" cy="70" r="6" ${f(c, 0.28)}/>
    <circle cx="58" cy="50" r="7.5" ${f(c, 0.25)}/><circle cx="61" cy="47.5" r="1.6" fill="${c}" stroke="none"/><circle cx="61" cy="52.5" r="1.6" fill="${c}" stroke="none"/>
    <rect x="52" y="55" width="42" height="6" rx="1.5" ${f(c, 0.3)}/><path d="M78 55 L78 50 L86 50 L86 55" ${f(c, 0.3)}/><circle cx="70" cy="58" r="2.4" fill="${c}" stroke="none"/>
  `, false)
}

/** Immortal: a bulkier warrior with heavier shoulder plates and a gauss blaster; `warden`: a Royal Warden with a cloak and a relic blaster. */
function immortal(warden = false): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    ${warden ? `<path d="M38 24 Q18 34 16 50 Q18 66 38 76" ${f(c, 0.1)} stroke-dasharray="3 2"/>` : ''}
    <ellipse cx="42" cy="50" rx="15" ry="22" ${f(c)}/>
    <path d="M30 38 H54 M30 46 H54 M30 54 H54 M30 62 H54" fill="none" opacity="0.5"/>
    <rect x="34" y="22" width="18" height="12" rx="3" ${f(c, 0.3)}/><rect x="34" y="66" width="18" height="12" rx="3" ${f(c, 0.3)}/>
    <circle cx="58" cy="50" r="7.5" ${f(c, 0.25)}/><circle cx="61" cy="47.5" r="1.6" fill="${c}" stroke="none"/><circle cx="61" cy="52.5" r="1.6" fill="${c}" stroke="none"/>
    <rect x="52" y="55" width="40" height="9" rx="2" ${f(c, 0.35)}/><line x1="62" y1="59.5" x2="90" y2="59.5" stroke-dasharray="2 2"/>
    ${warden ? `<path d="M50 40 L44 30 L56 36 Z" ${f(c, 0.5)}/><circle cx="92" cy="59.5" r="3" ${f(c, 0.6)}/>` : ''}
  `, false)
}

/** Lychguard: a heavy bodyguard with a long warscythe held across the body. */
function lychguard(): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    <ellipse cx="42" cy="50" rx="15" ry="22" ${f(c)}/>
    <path d="M30 40 H54 M30 50 H54 M30 60 H54" fill="none" opacity="0.5"/>
    <circle cx="44" cy="29" r="8" ${f(c, 0.3)}/><circle cx="44" cy="71" r="8" ${f(c, 0.3)}/>
    <circle cx="58" cy="50" r="7.5" ${f(c, 0.25)}/><path d="M60 42 L66 36 L64 44 Z" ${f(c, 0.5)}/>
    <line x1="38" y1="80" x2="80" y2="18" stroke-width="2.6"/><path d="M76 14 Q94 14 96 30 Q86 22 72 24 Z" ${f(c, 0.5)}/>
  `, false)
}

/** Canoptek Wraith: a phasing serpentine construct with a long spine and grasping claws. */
function canoptekWraith(): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    <path d="M14 50 Q24 38 34 50 Q44 62 54 50" fill="none" stroke-width="3"/>
    <path d="M18 46 L20 40 M26 44 L28 38 M34 52 L36 58 M42 56 L44 62" opacity="0.6"/>
    <ellipse cx="60" cy="50" rx="11" ry="13" ${f(c)}/>
    <circle cx="70" cy="50" r="7" ${f(c, 0.3)}/><circle cx="73" cy="47" r="1.6" fill="${c}" stroke="none"/><circle cx="73" cy="53" r="1.6" fill="${c}" stroke="none"/>
    <path d="M62 38 L80 22 L88 26 M80 22 L84 16 M62 62 L80 78 L88 74 M80 78 L84 84" fill="none" stroke-width="2.2"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke-dasharray="1 4" opacity="0.5"/>
  `, false)
}

/** Overlord: crested noble with blade and tachyon-arrow staff. */
function overlord(): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    <path d="M38 22 Q14 32 12 50 Q14 68 38 78" ${f(c, 0.1)} stroke-dasharray="3 2"/>
    <ellipse cx="42" cy="50" rx="15" ry="22" ${f(c)}/><path d="M30 40 H54 M30 50 H54 M30 60 H54" fill="none" opacity="0.5"/>
    <circle cx="44" cy="29" r="8" ${f(c, 0.3)}/><circle cx="44" cy="71" r="8" ${f(c, 0.3)}/>
    <circle cx="58" cy="50" r="8" ${f(c, 0.28)}/><path d="M54 42 L46 30 L60 38 Z M54 58 L46 70 L60 62 Z M62 44 L72 50 L62 56 Z" ${f(c, 0.45)}/>
    <path d="M52 30 L90 12 L88 20 L58 38 Z" ${f(c, 0.4)}/><line x1="58" y1="34" x2="82" y2="22" opacity="0.7"/>
    <line x1="50" y1="70" x2="94" y2="82" stroke-width="2.4"/><path d="M88 76 L97 82 L88 88 Z" ${f(c, 0.5)}/><circle cx="62" cy="73" r="3" ${f(c, 0.4)}/>
  `, false)
}

/** Skorpekh Destroyer: hunched cult killer with two giant hyperphase blades. */
function skorpekh(): string {
  const c = BLUEPRINT_LINE.necrons
  return base(c, `
    <ellipse cx="38" cy="50" rx="15" ry="22" ${f(c)}/><path d="M26 40 H50 M26 50 H50 M26 60 H50" fill="none" opacity="0.5"/>
    <path d="M52 44 L58 40 L64 50 L58 60 L52 56 Z" ${f(c, 0.3)}/><circle cx="60" cy="47" r="1.4" fill="${c}" stroke="none"/><circle cx="60" cy="53" r="1.4" fill="${c}" stroke="none"/>
    <path d="M46 34 Q66 10 94 18 Q76 24 60 42 Z" ${f(c, 0.4)}/><path d="M52 32 Q70 18 88 20" fill="none" stroke-dasharray="2 1.5"/>
    <path d="M46 66 Q66 90 94 82 Q76 76 60 58 Z" ${f(c, 0.4)}/>
    <circle cx="30" cy="34" r="4" ${f(c, 0.3)}/><circle cx="30" cy="66" r="4" ${f(c, 0.3)}/>
  `, false)
}

/** Canoptek Scarab Swarm: a cluster of small scarabs. */
function scarabs(): string {
  const c = BLUEPRINT_LINE.necrons
  const bug = (x: number, y: number, a: number, s: number) =>
    `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><ellipse cx="0" cy="0" rx="7" ry="4.5" ${f(c, 0.3)}/><path d="M-5 0 H5 M0 -4.5 V4.5" fill="none" opacity="0.6"/><circle cx="8" cy="0" r="2.4" ${f(c, 0.4)}/><path d="M6 -3 L12 -6 M6 3 L12 6 M-2 -4 L-6 -9 M-2 4 L-6 9" fill="none"/></g>`
  return base(c, bug(42, 40, -20, 1.1) + bug(58, 56, 25, 1) + bug(34, 62, 10, 1.15) + bug(66, 36, -40, 0.85) + bug(48, 50, 0, 0.8) + bug(74, 62, 35, 0.8) + bug(26, 46, -10, 0.8), false)
}

// ---------------------------------------------------------------- Aeldari

type AeldariGear = 'catapult' | 'laser' | 'cannon'

/** Guardian Defender: slim Eldar in a plumed helm with a shuriken catapult. */
function guardian(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <ellipse cx="42" cy="50" rx="11" ry="19" ${f(c)}/><path d="M34 42 Q42 38 50 42" fill="none" opacity="0.5"/>
    <circle cx="42" cy="32" r="6" ${f(c, 0.28)}/><circle cx="42" cy="68" r="6" ${f(c, 0.28)}/>
    <circle cx="55" cy="50" r="7" ${f(c, 0.28)}/><path d="M50 48 Q36 40 22 50 Q36 60 50 52" ${f(c, 0.3)}/><line x1="61" y1="46" x2="61" y2="54" stroke-width="2.2"/>
    <rect x="54" y="56" width="32" height="5" rx="2" ${f(c, 0.3)}/><path d="M86 54 L94 58.5 L86 63 Z" ${f(c, 0.45)}/><rect x="64" y="52" width="9" height="4" ${f(c, 0.3)}/>
  `, false)
}

/** Heavy Weapon Platform: hovering disc with a pintle gun. */
function heavyPlatform(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <ellipse cx="46" cy="50" rx="26" ry="22" ${f(c, 0.18)}/><ellipse cx="46" cy="50" rx="18" ry="15" ${f(c, 0.3)}/>
    <path d="M24 38 L14 30 M24 62 L14 70" fill="none" stroke-width="2.4"/>
    <rect x="46" y="44" width="46" height="12" rx="4" ${f(c, 0.35)}/><path d="M78 44 L78 38 L90 38 L90 44" ${f(c, 0.3)}/><circle cx="52" cy="50" r="5" ${f(c, 0.5)}/>
    <circle cx="36" cy="50" r="4" fill="${c}" stroke="none"/>
  `, false)
}

/** Dire Avenger / Exarch: helmed aspect warrior; the Exarch carries a diresword and a crest. */
function direAvenger(exarch = false): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    ${exarch ? `<path d="M36 22 Q14 32 12 50 Q14 68 36 78" ${f(c, 0.1)} stroke-dasharray="3 2"/>` : ''}
    <ellipse cx="42" cy="50" rx="13" ry="20" ${f(c)}/><path d="M32 42 Q42 36 52 42 M32 58 Q42 64 52 58" fill="none" opacity="0.55"/>
    <circle cx="42" cy="31" r="7" ${f(c, 0.3)}/><circle cx="42" cy="69" r="7" ${f(c, 0.3)}/>
    <circle cx="57" cy="50" r="7.5" ${f(c, 0.28)}/><path d="M54 43 Q42 36 28 50 Q42 64 54 57" ${f(c, exarch ? 0.4 : 0.28)}/>
    ${exarch
      ? `<line x1="54" y1="32" x2="92" y2="20" stroke-width="2.8"/><line x1="58" y1="28" x2="62" y2="38" stroke-width="2"/><rect x="58" y="60" width="16" height="5" rx="2" ${f(c, 0.3)}/>`
      : `<rect x="52" y="55" width="34" height="7" rx="2.5" ${f(c, 0.3)}/><rect x="52" y="63" width="34" height="5" rx="2" ${f(c, 0.25)}/><path d="M86 55 L94 58.5 L86 62 Z" ${f(c, 0.45)}/>`}
  `, false)
}

/** Autarch: a crested commander with a long star glaive and a pistol. */
function autarch(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <path d="M36 22 Q12 32 10 50 Q12 68 36 78" ${f(c, 0.1)} stroke-dasharray="3 2"/>
    <ellipse cx="42" cy="50" rx="13" ry="20" ${f(c)}/><path d="M32 42 Q42 36 52 42 M32 58 Q42 64 52 58" fill="none" opacity="0.55"/>
    <circle cx="42" cy="31" r="7" ${f(c, 0.3)}/><circle cx="42" cy="69" r="7" ${f(c, 0.3)}/>
    <circle cx="57" cy="50" r="7.5" ${f(c, 0.3)}/><path d="M50 50 L36 44 L36 56 Z" ${f(c, 0.5)}/>
    <line x1="44" y1="78" x2="88" y2="16" stroke-width="2.6"/><path d="M84 12 L96 8 L90 22 Z" ${f(c, 0.55)}/>
    <rect x="58" y="60" width="15" height="5" rx="2" ${f(c, 0.3)}/>
  `, false)
}

/** Ranger: a hooded scout in a cameleoline cloak with a very long rifle. */
function aeldariRanger(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <path d="M30 30 Q16 50 30 70 L52 64 L52 36 Z" ${f(c, 0.15)} stroke-dasharray="2 2"/>
    <ellipse cx="44" cy="50" rx="11" ry="16" ${f(c)}/>
    <path d="M50 42 Q62 50 50 58 Q46 50 50 42 Z" ${f(c, 0.35)}/>
    <rect x="50" y="53" width="46" height="4" rx="1.5" ${f(c, 0.35)}/><rect x="62" y="49" width="8" height="4" ${f(c, 0.3)}/>
  `, false)
}

/** Wraithguard: a tall wraithbone construct with a heavy wraithcannon. */
function wraithguard(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <ellipse cx="42" cy="50" rx="16" ry="22" ${f(c)}/>
    <path d="M30 36 Q42 30 54 36 M28 50 H56 M30 64 Q42 70 54 64" fill="none" opacity="0.55"/>
    <path d="M56 42 L68 46 L68 54 L56 58 Z" ${f(c, 0.35)}/><line x1="64" y1="44" x2="64" y2="56" stroke-width="2.4"/>
    <rect x="50" y="62" width="36" height="12" rx="4" ${f(c, 0.35)}/><circle cx="88" cy="68" r="5" ${f(c, 0.55)}/>
    <circle cx="38" cy="50" r="4" ${f(c, 0.5)}/>
  `, false)
}

/** Swooping Hawk: an Aspect Warrior with spread feathered wings; the Exarch has a crest. */
function swoopingHawk(exarch = false): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <path d="M40 38 Q20 12 8 18 Q22 30 30 44 Z" ${f(c, 0.18)}/><path d="M40 62 Q20 88 8 82 Q22 70 30 56 Z" ${f(c, 0.18)}/>
    <path d="M14 20 L28 38 M10 28 L26 42 M14 80 L28 62 M10 72 L26 58" fill="none" opacity="0.55"/>
    <ellipse cx="44" cy="50" rx="11" ry="15" ${f(c)}/>
    <circle cx="57" cy="50" r="6.5" ${f(c, 0.3)}/>
    ${exarch ? `<path d="M52 44 L44 34 L58 42 Z" ${f(c, 0.55)}/>` : ''}
    <rect x="52" y="56" width="${exarch ? 38 : 32}" height="6" rx="2" ${f(c, 0.35)}/>
  `, false)
}

/** Windrider: rider on a jetbike, a pair of fins and a bow gun. */
function windrider(gear: AeldariGear): string {
  const c = BLUEPRINT_LINE.aeldari
  const gun = {
    catapult: `<rect x="66" y="42" width="26" height="5" rx="2" ${f(c, 0.35)}/><rect x="66" y="53" width="26" height="5" rx="2" ${f(c, 0.35)}/>`,
    laser: `<rect x="58" y="43" width="34" height="14" rx="5" ${f(c, 0.35)}/><line x1="76" y1="43" x2="76" y2="57"/><line x1="84" y1="43" x2="84" y2="57"/>`,
    cannon: `<path d="M60 44 L92 44 L92 56 L60 56 Z" ${f(c, 0.35)}/><circle cx="92" cy="50" r="4" ${f(c, 0.5)}/>`,
  }[gear]
  return base(c, `
    <path d="M22 28 L50 44 L50 56 L22 72 L14 50 Z" ${f(c, 0.18)}/><path d="M30 34 L10 22 M30 66 L10 78" fill="none" stroke-width="2.4"/>
    <path d="M30 38 Q62 32 76 50 Q62 68 30 62 Z" ${f(c)}/><path d="M40 44 H66 M40 56 H66" fill="none" opacity="0.5"/>
    <circle cx="50" cy="50" r="7" ${f(c, 0.3)}/><path d="M46 44 Q38 42 32 50 Q38 58 46 56" ${f(c, 0.4)}/>${gun}
  `, false)
}

/** Farseer: tall-crested robed seer with a staff and runic arcs. */
function farseer(): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <path d="M42 50 m-30 0 a30 30 0 1 0 60 0 a30 30 0 1 0 -60 0" fill="none" stroke-dasharray="2 3" opacity="0.5"/>
    <path d="M36 24 Q12 34 12 50 Q12 66 36 76" ${f(c, 0.12)}/>
    <ellipse cx="42" cy="50" rx="14" ry="21" ${f(c)}/><path d="M32 40 L52 60 M52 40 L32 60" fill="none" opacity="0.4"/>
    <circle cx="44" cy="30" r="6" ${f(c, 0.28)}/><circle cx="44" cy="70" r="6" ${f(c, 0.28)}/>
    <circle cx="57" cy="50" r="7.5" ${f(c, 0.28)}/><path d="M56 42 Q44 28 28 36 Q40 44 54 48 Z M56 58 Q44 72 28 64 Q40 56 54 52 Z" ${f(c, 0.35)}/>
    <line x1="50" y1="68" x2="92" y2="84" stroke-width="2.4"/><circle cx="92" cy="84" r="4" ${f(c, 0.5)}/>
    <rect x="58" y="58" width="14" height="4" rx="2" ${f(c, 0.3)}/>
  `, false)
}


// ---------------------------------------------------------------- Adeptus Mechanicus
// Brass line work with deep-red robes: hoods, cog halos, mechanical skulls and servo-arms.

const BRASS = BLUEPRINT_LINE.adeptus_mechanicus
const RED = '#c0392b'
const rd = (o = 0.4) => `fill="${RED}" fill-opacity="${o}"`

/** Toothed cog outline centred on (cx, cy). */
function cog(cx: number, cy: number, r: number, teeth = 10): string {
  const pts = Array.from({ length: teeth * 2 }, (_, i) => {
    const a = (i / (teeth * 2)) * Math.PI * 2
    const rr = i % 2 === 0 ? r : r * 0.8
    return `${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`
  })
  return `<path d="M${pts.join(' L')} Z" ${f(BRASS, 0.18)}/>`
}

/** Mechanical skull face: brow, two eye lenses and a grille, seen from above-front. */
const skull = (x: number, y: number, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle r="6.5" ${f(BRASS, 0.3)}/><circle cx="2.4" cy="-2.2" r="1.5" fill="${RED}" stroke="none"/><circle cx="2.4" cy="2.2" r="1.5" fill="${RED}" stroke="none"/><path d="M5 -2 V2" stroke-width="1"/></g>`

type TechKind = 'dominus' | 'manipulus' | 'enginseer'

/** Tech-Priest: robed adept under a cog halo, servo-arms behind, axe (Dominus), magnarail lance (Manipulus), or a short axe
 * and a big servo-arm with a wrench claw over a spare cog (Enginseer). */
function techPriest(kind: TechKind): string {
  const arms = `<path d="M34 40 Q16 30 10 18 M34 60 Q16 70 10 82 M34 50 Q14 50 8 50" fill="none" stroke-width="1.8"/><circle cx="10" cy="18" r="2.4" ${f(BRASS, 0.5)}/><circle cx="10" cy="82" r="2.4" ${f(BRASS, 0.5)}/>`
  const gear = kind === 'dominus'
    ? `<line x1="52" y1="62" x2="88" y2="40" stroke-width="2.6"/><path d="M82 30 L94 38 L86 48 L80 40 Z" ${f(BRASS, 0.5)}/><rect x="56" y="64" width="16" height="4.5" rx="2" ${f(BRASS, 0.3)}/>`
    : kind === 'enginseer'
      ? `<line x1="54" y1="64" x2="76" y2="72" stroke-width="2.4"/><path d="M74 66 L84 70 L80 80 L72 76 Z" ${f(BRASS, 0.5)}/>
        <path d="M40 30 Q56 14 74 22 L82 30" fill="none" stroke-width="3"/><circle cx="74" cy="22" r="2.6" ${f(BRASS, 0.5)}/>
        <path d="M82 30 L90 24 M82 30 L90 36" fill="none" stroke-width="2.4"/>${cog(88, 46, 7, 8)}<rect x="56" y="58" width="12" height="4" rx="1.5" ${f(BRASS, 0.3)}/>`
      : `<rect x="50" y="44" width="46" height="6" rx="2" ${f(BRASS, 0.3)}/><rect x="62" y="40" width="22" height="3" ${f(BRASS, 0.4)}/><line x1="50" y1="64" x2="74" y2="64" stroke-width="2.4"/><circle cx="76" cy="64" r="3.2" ${f(BRASS, 0.5)}/>`
  return base(BRASS, `${cog(44, 50, 30, 12)}${arms}
    <path d="M28 24 Q10 40 12 50 Q10 60 28 76 Q54 70 58 50 Q54 30 28 24 Z" ${rd(0.42)}/><path d="M30 40 L52 60 M52 40 L30 60" fill="none" opacity="0.4"/>
    <circle cx="48" cy="50" r="9.5" ${rd(0.55)}/>${skull(51, 50, 0.9)}${gear}`, false)
}

/** Belisarius Cawl: a big robed Archmagos under a double cog halo, a fan of mechadendrites behind, the solar atomiser to the
 * front (a tube with a star at its muzzle), the Omnissian axe above and the arc scourge below. */
function cawl(): string {
  const dendrites = [18, 34, 50, 66, 82].map((y) => `<path d="M30 50 Q14 ${(y + 50) / 2} 6 ${y}" fill="none" stroke-width="1.6"/><circle cx="6" cy="${y}" r="2" ${f(BRASS, 0.5)}/>`).join('')
  return base(BRASS, `${cog(42, 50, 34, 16)}${cog(42, 50, 24, 10)}${dendrites}
    <path d="M24 20 Q6 38 8 50 Q6 62 24 80 Q58 74 62 50 Q58 26 24 20 Z" ${rd(0.45)}/><path d="M28 36 L54 64 M54 36 L28 64" fill="none" opacity="0.4"/>
    <circle cx="48" cy="50" r="11" ${rd(0.6)}/>${skull(51, 50, 1)}
    <rect x="56" y="46" width="30" height="8" rx="3" ${f(BRASS, 0.35)}/><path d="M90 50 L96 50 M93 44 L93 56 M89 46 L97 54 M89 54 L97 46" stroke-width="1.6"/>
    <line x1="50" y1="34" x2="80" y2="16" stroke-width="2.6"/><path d="M74 8 L88 14 L82 26 L74 20 Z" ${f(BRASS, 0.5)}/>
    <path d="M50 66 Q66 78 84 76" fill="none" stroke-width="2"/><path d="M84 72 L90 76 L84 80" fill="none" stroke-width="1.6"/>`, false)
}

type SkitGear = 'rifle' | 'longRifle' | 'carbine' | 'arc' | 'caliver' | 'pistol'

/** Skitarii: slim hooded trooper with a mechanical skull; rifle length shows the role (Rangers long, Vanguard short). */
function skitarii(gear: SkitGear, opts: { alpha?: boolean; omnispex?: boolean; vanguard?: boolean } = {}): string {
  const weapon = {
    rifle: `<rect x="52" y="56" width="38" height="4.5" rx="2" ${f(BRASS, 0.3)}/><rect x="70" y="52.5" width="9" height="3.5" ${f(BRASS, 0.4)}/>`,
    longRifle: `<rect x="50" y="56" width="44" height="4" rx="2" ${f(BRASS, 0.3)}/><rect x="64" y="52" width="14" height="3" ${f(BRASS, 0.4)}/>`,
    carbine: `<rect x="52" y="55" width="28" height="7" rx="3" ${f(BRASS, 0.35)}/><path d="M80 55 L90 58.5 L80 62 Z" ${f(BRASS, 0.5)}/>`,
    arc: `<rect x="52" y="55" width="34" height="6" rx="2" ${f(BRASS, 0.3)}/><path d="M86 52 L92 58 L86 64 M90 50 L96 58 L90 66" fill="none" stroke-width="1.6"/>`,
    caliver: `<rect x="52" y="55" width="30" height="7" rx="2.5" ${f(BRASS, 0.3)}/><circle cx="84" cy="58.5" r="4.4" ${f(RED, 0.5)}/>`,
    pistol: `<rect x="56" y="61" width="15" height="5" rx="1.5" ${f(BRASS, 0.3)}/>`,
  }[gear]
  const alpha = opts.alpha ? `<line x1="54" y1="32" x2="84" y2="24" stroke-width="2.4"/><path d="M34 26 H52" stroke-width="2.2"/>` : ''
  const omni = opts.omnispex ? `<circle cx="64" cy="46" r="3.6" ${f(RED, 0.5)}/><line x1="60" y1="46" x2="52" y2="48"/>` : ''
  const rad = opts.vanguard ? `<circle cx="50" cy="50" r="23" fill="none" stroke-dasharray="1.5 3.5" opacity="0.6"/>` : ''
  return base(BRASS, `${rad}
    <path d="M22 36 Q10 50 22 64 L38 60 L38 40 Z" ${rd(0.3)}/>
    <ellipse cx="42" cy="50" rx="12" ry="18" ${rd(0.45)}/><path d="M34 42 L50 58" fill="none" opacity="0.4"/>
    <circle cx="44" cy="33" r="6" ${f(BRASS, 0.25)}/><circle cx="44" cy="67" r="6" ${f(BRASS, 0.25)}/>
    <circle cx="54" cy="50" r="7.5" ${rd(0.55)}/>${skull(57, 50, 0.7)}${alpha}${omni}${weapon}`, false)
}

type KataKind = 'breacher' | 'breacherTorsion' | 'breacherHydraulic' | 'destroyer' | 'destroyerCulverin'

/** Kataphron: hulking cyborg on tracks, armoured dome head, heavy gun on the right and a claw or flamer on the left. */
function kataphron(kind: KataKind): string {
  const breacher = kind.startsWith('breacher')
  const gun = kind === 'breacherTorsion'
    ? `<path d="M56 40 H92 V52 H56 Z" ${f(BRASS, 0.35)}/><circle cx="92" cy="46" r="5" ${f(RED, 0.5)}/>`
    : kind === 'destroyerCulverin'
      ? `<rect x="54" y="38" width="38" height="12" rx="5" ${f(BRASS, 0.35)}/><circle cx="92" cy="44" r="4.5" ${f(RED, 0.55)}/><rect x="60" y="34" width="20" height="4" ${f(BRASS, 0.4)}/>`
      : breacher
        ? `<rect x="54" y="40" width="36" height="9" rx="2" ${f(BRASS, 0.3)}/><path d="M90 38 L96 44.5 L90 51" fill="none" stroke-width="1.8"/>`
        : `<rect x="54" y="38" width="30" height="5" rx="2" ${f(BRASS, 0.35)}/><rect x="54" y="45" width="30" height="5" rx="2" ${f(BRASS, 0.35)}/><rect x="54" y="52" width="30" height="5" rx="2" ${f(BRASS, 0.35)}/>`
  const left = kind === 'breacherHydraulic'
    ? `<path d="M52 60 L78 66 L86 58 M78 66 L88 72" fill="none" stroke-width="3.4"/>`
    : breacher
      ? `<path d="M52 62 L72 68 M72 68 L82 62 M72 68 L84 70 M72 68 L80 76" fill="none" stroke-width="2.4"/>`
      : `<rect x="52" y="62" width="22" height="6" rx="3" ${f(BRASS, 0.3)}/><circle cx="78" cy="65" r="3.4" ${f(RED, 0.5)}/>`
  return base(BRASS, `
    <rect x="12" y="22" width="52" height="12" rx="4" ${f(BRASS, 0.18)}/><rect x="12" y="66" width="52" height="12" rx="4" ${f(BRASS, 0.18)}/>
    <path d="M16 26 H60 M16 74 H60" fill="none" stroke-dasharray="3 2" opacity="0.6"/>
    <rect x="20" y="30" width="40" height="40" rx="8" ${rd(0.42)}/><path d="M26 38 H54 M26 62 H54" fill="none" opacity="0.4"/>
    <circle cx="46" cy="50" r="12" ${f(BRASS, 0.3)}/><circle cx="46" cy="50" r="6" ${rd(0.6)}/>${skull(49, 50, 0.55)}${gun}${left}`, false)
}

type SicGear = 'carbine' | 'taser'

/** Sicarian Infiltrator: lean, forward-leaning stalker with a domed head, cloak tatters and a blade or taser goad. */
function sicarian(gear: SicGear, princeps = false): string {
  const arms = gear === 'carbine'
    ? `<line x1="52" y1="34" x2="92" y2="22" stroke-width="2.6"/><line x1="56" y1="30" x2="60" y2="40" stroke-width="2"/><rect x="58" y="60" width="18" height="6" rx="2" ${f(BRASS, 0.35)}/>`
    : `<path d="M52 34 L90 26 M52 34 L92 32 M52 34 L88 38" fill="none" stroke-width="1.8"/><path d="M90 24 L96 30 L90 40" fill="none" stroke-width="1.6"/><rect x="56" y="60" width="26" height="8" rx="3" ${f(BRASS, 0.35)}/>`
  return base(BRASS, `
    <path d="M30 30 L8 40 L18 46 L6 52 L18 56 L8 62 L30 72 Z" ${rd(0.22)} stroke-dasharray="2 2"/>
    <path d="M26 36 Q44 28 58 50 Q44 72 26 64 Z" ${rd(0.45)}/><path d="M34 46 H52 M34 54 H52" fill="none" opacity="0.4"/>
    <circle cx="56" cy="50" r="7.5" ${f(BRASS, 0.3)}/><path d="M52 44 Q64 50 52 56" fill="none"/><circle cx="60" cy="47" r="1.8" fill="${RED}" stroke="none"/><circle cx="60" cy="53" r="1.8" fill="${RED}" stroke="none"/>
    ${princeps ? `<path d="M40 24 L50 30 L40 36 M40 64 L50 70 L40 76" fill="none" stroke-width="1.8"/>` : ''}${arms}`, false)
}

type KastGear = 'combustor' | 'guns'

/** Kastelan Robot: boxy war-automaton with a cog chest plate, a massive fist and a shoulder weapon. */
function kastelan(gear: KastGear): string {
  const shoulder = gear === 'combustor'
    ? `<path d="M56 30 H76 L92 36 V44 L76 48 H56 Z" ${f(BRASS, 0.35)}/><circle cx="92" cy="40" r="4" ${f(RED, 0.6)}/>`
    : `<rect x="54" y="28" width="40" height="8" rx="2" ${f(BRASS, 0.35)}/><rect x="54" y="38" width="32" height="7" rx="2" ${f(BRASS, 0.35)}/>`
  return base(BRASS, `
    <rect x="14" y="16" width="14" height="20" rx="3" ${f(BRASS, 0.2)}/><rect x="14" y="64" width="14" height="20" rx="3" ${f(BRASS, 0.2)}/>
    <rect x="22" y="24" width="38" height="52" rx="6" ${rd(0.42)}/>${cog(41, 50, 13, 8)}<circle cx="41" cy="50" r="4" ${rd(0.7)}/>
    <rect x="52" y="42" width="14" height="16" rx="3" ${f(BRASS, 0.3)}/>${skull(60, 50, 0.7)}
    <circle cx="76" cy="66" r="11" ${f(BRASS, 0.3)}/><circle cx="76" cy="66" r="6" ${rd(0.55)}/><path d="M60 62 L68 64" stroke-width="3.4"/>${shoulder}`, false)
}

type HoundGear = 'pistols' | 'carbine'

/** Serberys Sulphurhound: a mechanical hound seen from above, a Skitarius rider on its back, sulphur cone ahead. */
function sulphurhound(gear: HoundGear, alpha = false): string {
  const weapon = gear === 'carbine'
    ? `<rect x="46" y="30" width="26" height="6" rx="2.5" ${f(BRASS, 0.35)}/><circle cx="73" cy="33" r="3.4" ${f(RED, 0.5)}/>`
    : `<rect x="48" y="30" width="14" height="4" rx="1.5" ${f(BRASS, 0.35)}/><rect x="48" y="66" width="14" height="4" rx="1.5" ${f(BRASS, 0.35)}/>`
  const maul = alpha ? `<line x1="40" y1="68" x2="62" y2="80" stroke-width="2.4"/><circle cx="64" cy="81" r="3.6" ${f(RED, 0.55)}/>` : ''
  return base(BRASS, `
    <path d="M84 50 L96 42 M84 50 L96 50 M84 50 L96 58" fill="none" stroke-dasharray="2 2" opacity="0.7"/>
    <path d="M22 36 L12 26 M22 64 L12 74 M56 36 L64 24 M56 64 L64 76" fill="none" stroke-width="3"/>
    <ellipse cx="44" cy="50" rx="30" ry="14" ${rd(0.38)}/><path d="M20 50 H66" fill="none" opacity="0.4" stroke-dasharray="3 2"/>
    <path d="M70 42 L86 46 L86 54 L70 58 Z" ${f(BRASS, 0.35)}/><circle cx="82" cy="47" r="1.6" fill="${RED}" stroke="none"/><circle cx="82" cy="53" r="1.6" fill="${RED}" stroke="none"/>
    <path d="M14 50 L6 50" stroke-width="2"/>
    <circle cx="40" cy="50" r="8" ${rd(0.55)}/>${skull(42, 50, 0.6)}${weapon}${maul}`, false)
}

type StriderGear = 'autocannon' | 'lascannon'

/** Ironstrider Ballistarius: a tall two-legged walker; the cockpit pod with the pilot and twin long barrels forward. */
function ironstrider(gear: StriderGear): string {
  const guns = gear === 'lascannon'
    ? `<rect x="58" y="38" width="38" height="5" rx="2" ${f(BRASS, 0.35)}/><rect x="58" y="57" width="38" height="5" rx="2" ${f(BRASS, 0.35)}/><circle cx="94" cy="40.5" r="2.8" ${f(RED, 0.6)}/><circle cx="94" cy="59.5" r="2.8" ${f(RED, 0.6)}/>`
    : `<rect x="58" y="37" width="32" height="7" rx="2" ${f(BRASS, 0.35)}/><rect x="58" y="56" width="32" height="7" rx="2" ${f(BRASS, 0.35)}/><rect x="88" y="38.5" width="6" height="4" ${f(BRASS, 0.5)}/><rect x="88" y="57.5" width="6" height="4" ${f(BRASS, 0.5)}/>`
  return base(BRASS, `
    <path d="M30 34 L16 16 L24 12 M30 66 L16 84 L24 88" fill="none" stroke-width="3"/><circle cx="16" cy="16" r="3" ${f(BRASS, 0.4)}/><circle cx="16" cy="84" r="3" ${f(BRASS, 0.4)}/>
    <rect x="26" y="30" width="34" height="40" rx="12" ${rd(0.4)}/>${cog(43, 50, 12, 8)}
    <circle cx="50" cy="50" r="7" ${f(BRASS, 0.3)}/>${skull(52, 50, 0.55)}${guns}`, false)
}

type OnagerGear = 'beamer' | 'missiles' | 'neutron' | 'phosphor'

/** Onager Dunecrawler: a wide four-legged hull with a turret; the turret weapon shows the loadout. */
function onager(gear: OnagerGear): string {
  const turret = {
    beamer: `<rect x="56" y="44" width="30" height="12" rx="4" ${f(BRASS, 0.35)}/><path d="M86 42 L96 50 L86 58" fill="none" stroke-width="1.8"/><circle cx="72" cy="50" r="3" ${f(RED, 0.6)}/>`,
    missiles: `<rect x="56" y="36" width="20" height="12" rx="2" ${f(BRASS, 0.35)}/><path d="M60 39 H72 M60 42 H72 M60 45 H72" fill="none" stroke-width="1"/><rect x="56" y="54" width="34" height="5" rx="2" ${f(BRASS, 0.35)}/><rect x="56" y="60" width="34" height="5" rx="2" ${f(BRASS, 0.35)}/>`,
    neutron: `<rect x="56" y="46" width="40" height="8" rx="3" ${f(BRASS, 0.35)}/><circle cx="62" cy="50" r="5" ${f(RED, 0.5)}/><path d="M70 46 V54 M78 46 V54 M86 46 V54" fill="none" stroke-width="1"/>`,
    phosphor: `<rect x="56" y="40" width="32" height="7" rx="3" ${f(BRASS, 0.35)}/><rect x="56" y="53" width="32" height="7" rx="3" ${f(BRASS, 0.35)}/><circle cx="90" cy="43.5" r="3" ${f(RED, 0.55)}/><circle cx="90" cy="56.5" r="3" ${f(RED, 0.55)}/>`,
  }[gear]
  return base(BRASS, `
    <path d="M24 28 L10 14 M24 72 L10 86 M60 28 L72 12 M60 72 L72 88" fill="none" stroke-width="3.4"/>
    <circle cx="10" cy="14" r="3" ${f(BRASS, 0.4)}/><circle cx="10" cy="86" r="3" ${f(BRASS, 0.4)}/><circle cx="72" cy="12" r="3" ${f(BRASS, 0.4)}/><circle cx="72" cy="88" r="3" ${f(BRASS, 0.4)}/>
    <path d="M16 36 L28 24 H58 L68 36 V64 L58 76 H28 L16 64 Z" ${rd(0.38)}/><path d="M22 40 H62 M22 60 H62" fill="none" opacity="0.4"/>
    <circle cx="44" cy="50" r="13" ${f(BRASS, 0.25)}/>${cog(44, 50, 9, 8)}${skull(30, 50, 0.6)}${turret}`, false)
}

/** Corpuscarii Electro-Priest: a robed zealot, arms spread, lightning arcing from the gauntlets. */
function electroPriest(): string {
  return base(BRASS, `
    <path d="M60 24 L72 18 L68 26 L80 22 M60 76 L72 82 L68 74 L80 78" fill="none" stroke-width="1.8" stroke="${RED}"/>
    <path d="M44 30 L60 24 M44 70 L60 76" fill="none" stroke-width="3"/><circle cx="60" cy="24" r="4" ${f(RED, 0.5)}/><circle cx="60" cy="76" r="4" ${f(RED, 0.5)}/>
    <path d="M22 34 Q12 50 22 66 L46 62 L46 38 Z" ${rd(0.4)}/><path d="M28 42 L40 58 M40 42 L28 58" fill="none" opacity="0.4"/>
    <circle cx="50" cy="50" r="9" ${rd(0.55)}/><path d="M46 44 L54 50 L46 56" fill="none" stroke-width="1.4"/>
    <path d="M58 50 L66 46 L64 52 L72 48" fill="none" stroke="${RED}" stroke-width="1.6"/>`, false)
}

/** Skorpius Dunerider: a long skimmer hull seen from above, a crew bay in the middle and the stubber array at the front. */
function dunerider(): string {
  return base(BRASS, `
    <path d="M14 40 Q14 30 26 28 H70 L90 44 V56 L70 72 H26 Q14 70 14 60 Z" ${rd(0.38)}/>
    <path d="M18 34 L10 26 M18 66 L10 74" fill="none" stroke-width="2.4"/>
    <rect x="30" y="38" width="30" height="24" rx="4" ${f(BRASS, 0.22)}/><path d="M34 44 H56 M34 50 H56 M34 56 H56" fill="none" opacity="0.5"/>
    <rect x="70" y="42" width="22" height="5" rx="2" ${f(BRASS, 0.35)}/><rect x="70" y="53" width="22" height="5" rx="2" ${f(BRASS, 0.35)}/>
    ${cog(22, 50, 7, 8)}${skull(66, 50, 0.55)}`, false)
}

// ---------------------------------------------------------------- Adeptus Custodes
// Pale-gold line work: giant gilded warriors with tall helms under a red crest, red cloaks, polearms, swords and shields.

const GOLD = BLUEPRINT_LINE.adeptus_custodes
const deg = (x1: number, y1: number, x2: number, y2: number) => ((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI).toFixed(1)

/** A polearm shaft from (x1, y1) to (x2, y2), a leaf blade `len` long beyond it and a bar at its foot; `gun` adds the bolt casing under the blade. */
function polearm(x1: number, y1: number, x2: number, y2: number, len = 12, gun = false): string {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="2.4"/><g transform="translate(${x2} ${y2}) rotate(${deg(x1, y1, x2, y2)})">`
    + `<path d="M0 -3.6 Q${len * 0.55} -3.6 ${len} 0 Q${len * 0.55} 3.6 0 3.6 Z" ${f(GOLD, 0.5)}/><line x1="-1" y1="-5" x2="-1" y2="5" stroke-width="1.8"/>`
    + `${gun ? `<rect x="-15" y="2.6" width="11" height="4.5" rx="1.5" ${f(GOLD, 0.35)}/>` : ''}</g>`
}

/** A straight blade from the hilt (x1, y1) to the point (x2, y2), `w` half-width, with a crossguard and a grip; `c` tints the blade. */
function sword(x1: number, y1: number, x2: number, y2: number, w = 2.4, c: string = GOLD): string {
  const l = Math.hypot(x2 - x1, y2 - y1)
  return `<g transform="translate(${x1} ${y1}) rotate(${deg(x1, y1, x2, y2)})"><path d="M0 -${w} L${l - w * 2} -${w} L${l} 0 L${l - w * 2} ${w} L0 ${w} Z" ${f(c, 0.45)}/>`
    + `<line x1="0" y1="-${w + 3}" x2="0" y2="${w + 3}" stroke-width="2"/><line x1="-5" y1="0" x2="0" y2="0" stroke-width="2.6"/></g>`
}

/** Tall Custodian helm with a visor and a red crest running from the brow back over the shoulders (`tail` is where it ends). */
const custHelm = (x = 57, tail = 40) =>
  `<ellipse cx="${x}" cy="50" rx="8" ry="7" ${f(GOLD, 0.3)}/><path d="M${x + 5.5} 45 Q${x + 8.5} 50 ${x + 5.5} 55" fill="none" stroke-width="1.6"/>`
  + `<path d="M${x + 6} 50 Q${x - 5} 46.5 ${tail} 49 Q${x - 5} 53.5 ${x + 6} 50 Z" ${rd(0.7)} stroke="${RED}" stroke-width="1.2"/>`

type CustBack = 'none' | 'cloak' | 'cape' | 'robe'

/** Custodian from above: a cloak, a long cape or a heavy robe (with a sash), a broad gilded torso, round pauldrons and the crested helm;
 * `captain` adds laurel arcs and a longer crest. */
function custodian(back: CustBack, captain = false): string {
  const behind = {
    none: '',
    cloak: `<path d="M40 24 Q18 32 16 50 Q18 68 40 76" ${rd(0.18)} stroke-dasharray="3 2"/>`,
    cape: `<path d="M40 20 Q12 28 10 50 Q12 72 40 80" ${rd(0.22)} stroke-dasharray="3 2"/>`,
    robe: `<path d="M44 20 Q12 24 10 50 Q12 76 44 80 L34 50 Z" ${rd(0.32)}/><path d="M20 36 Q26 50 20 64 M28 30 Q34 50 28 70" fill="none" opacity="0.45"/>`,
  }[back]
  const pauldrons = [30, 70].map((y) => `<circle cx="44" cy="${y}" r="10.5" ${f(GOLD, 0.2)}/><circle cx="44" cy="${y}" r="6.5" fill="none" opacity="0.6"/>`).join('')
  return `${behind}<ellipse cx="46" cy="50" rx="15" ry="20" ${f(GOLD)}/><path d="M38 42 Q46 50 38 58" fill="none" opacity="0.5"/>${pauldrons}`
    + (back === 'robe' ? `<path d="M38 36 L54 62" fill="none" stroke="${RED}" stroke-width="2.2" opacity="0.8"/>` : '')
    + custHelm(57, captain ? 34 : 40)
    + (captain ? `<path d="M50 41 Q57 38 63 43 M50 59 Q57 62 63 57" fill="none" stroke-dasharray="2 1.5"/>` : '')
}

/** Shield-Captain: long cape and laurels, the pyrithite spear angled forward and a round praesidium shield with a boss. */
const shieldCaptain = () => base(GOLD, custodian('cape', true) + polearm(32, 76, 76, 32, 13, true)
  + `<circle cx="64" cy="72" r="10" ${f(GOLD, 0.35)}/><circle cx="64" cy="72" r="5.5" fill="none" opacity="0.7"/><circle cx="64" cy="72" r="1.8" fill="${GOLD}" stroke="none"/>`, false)

/** Sentinel Guard: the sentinel blade raised forward and a tall storm shield with a rib and a chevron. */
const sentinelGuard = () => base(GOLD, custodian('cloak') + sword(56, 34, 86, 22)
  + `<path d="M54 58 L76 55 L79 70 L66 85 L52 73 Z" ${f(GOLD, 0.35)}/><path d="M65 59 L66 80" opacity="0.7"/><path d="M58 64 L66 68 L75 63" fill="none" opacity="0.6"/>`, false)

/** Custodian Guard (or, with the heavy robe, a Warden): the guardian spear levelled forward, its bolt casing under the blade. */
const custodianGuard = (warden = false) => base(GOLD, custodian(warden ? 'robe' : 'cloak') + polearm(20, 63, 80, 63, 12, true), false)

/** Allarus Custodian: Terminator plate (a boxy torso, big shoulder plates), the guardian spear and a balistus grenade launcher on the wrist. */
const allarus = () => base(GOLD, `<path d="M38 20 Q14 28 12 50 Q14 72 38 80" ${rd(0.18)} stroke-dasharray="3 2"/>
  <rect x="24" y="30" width="36" height="40" rx="9" ${f(GOLD)}/><path d="M30 40 H54 M30 60 H54" fill="none" opacity="0.5"/>
  <rect x="32" y="16" width="22" height="18" rx="6" ${f(GOLD, 0.22)}/><rect x="32" y="66" width="22" height="18" rx="6" ${f(GOLD, 0.22)}/>
  ${custHelm(58, 44)}<rect x="54" y="28" width="18" height="9" rx="3" ${f(GOLD, 0.35)}/><circle cx="74" cy="30.5" r="2.4" ${rd(0.55)}/><circle cx="74" cy="35" r="2.4" ${rd(0.55)}/>
  ${polearm(20, 64, 80, 64, 12, true)}`, false)

/** Venatari: a jump pack with two thrusters and their exhaust behind, a kinetic destroyer forward and a small tarsus buckler. */
const venatari = () => base(GOLD, `<path d="M19 40 L9 37 M19 40 L9 43 M19 60 L9 57 M19 60 L9 63" fill="none" stroke-dasharray="2 2" opacity="0.6"/>
  <rect x="22" y="36" width="12" height="28" rx="3" ${f(GOLD, 0.25)}/><circle cx="24" cy="40" r="4.5" ${f(GOLD, 0.3)}/><circle cx="24" cy="60" r="4.5" ${f(GOLD, 0.3)}/>
  <circle cx="24" cy="40" r="2" ${rd(0.6)}/><circle cx="24" cy="60" r="2" ${rd(0.6)}/>${custodian('none')}
  <circle cx="62" cy="33" r="7" ${f(GOLD, 0.35)}/><circle cx="62" cy="33" r="2" fill="${GOLD}" stroke="none"/>
  <rect x="56" y="58" width="26" height="8" rx="2.5" ${f(GOLD, 0.35)}/><path d="M64 58 V66 M70 58 V66" fill="none" opacity="0.7"/><circle cx="84" cy="62" r="3" ${rd(0.55)}/>`, false)

/** Blade Champion: a long cape and a vaultsword in each hand, both swept forward. */
const bladeChampion = () => base(GOLD, custodian('cape') + sword(54, 36, 86, 24) + sword(54, 64, 86, 76), false)

/** Contemptor Dreadnought from above (60 mm base): feet behind, a round hull with a dashed inner ring, round shoulders, the sarcophagus plate
 * and a small head with a red crest; `arms` draws the two weapon arms. */
const contemptor = (arms: string) => base(GOLD, `
  <rect x="14" y="30" width="14" height="12" rx="3" ${f(GOLD, 0.15)}/><rect x="14" y="58" width="14" height="12" rx="3" ${f(GOLD, 0.15)}/>
  <circle cx="42" cy="50" r="22" ${f(GOLD)}/><circle cx="42" cy="50" r="15" fill="none" stroke-dasharray="3 2" opacity="0.6"/>
  <circle cx="44" cy="27" r="9" ${f(GOLD, 0.3)}/><circle cx="44" cy="73" r="9" ${f(GOLD, 0.3)}/>
  <path d="M52 38 Q64 50 52 62 L46 59 Q54 50 46 41 Z" ${f(GOLD, 0.35)}/>
  <circle cx="60" cy="50" r="5" ${f(GOLD, 0.3)}/><path d="M64 50 H48" stroke="${RED}" stroke-width="2.6"/>${arms}`, false)

/** Contemptor-Achillus: a storm bolter arm above; below, the dreadspear angled forward with the second storm bolter under the forearm. */
const contemptorAchillus = () => contemptor(`<rect x="50" y="18" width="18" height="12" rx="3" ${f(GOLD, 0.3)}/><path d="M68 21 H82 M68 27 H82" fill="none" stroke-width="2.4"/>
  <rect x="50" y="68" width="16" height="12" rx="3" ${f(GOLD, 0.3)}/><rect x="56" y="80" width="14" height="5" rx="1.5" ${f(GOLD, 0.35)}/>${polearm(38, 88, 76, 64, 14)}`)

/** Contemptor-Galatus: the warblade with its flame nozzle above; below, a huge curved shield held across the front. */
const contemptorGalatus = () => contemptor(`<rect x="50" y="20" width="16" height="12" rx="3" ${f(GOLD, 0.3)}/>${sword(64, 27, 88, 27, 4.5)}<circle cx="60" cy="34.5" r="2.4" ${rd(0.6)}/>
  <rect x="50" y="66" width="14" height="12" rx="3" ${f(GOLD, 0.3)}/>
  <path d="M66 52 Q78 68 66 90 L74 88 Q88 66 74 50 Z" ${f(GOLD, 0.4)}/><path d="M70 55 Q81 68 70 86" fill="none" stroke-dasharray="2 2" opacity="0.7"/>`)

// ---------------------------------------------------------------- Chaos Space Marines
// Red-orange line work: corrupted power armour with spiked trims, snouted helms with swept horns, ragged capes and barbed blades.

const CHAOS = BLUEPRINT_LINE.chaos_space_marines
const n1 = (v: number) => +v.toFixed(1)

/** `n` triangular spikes `len` long standing out of a circle (cx, cy, r), spread between angles a0 and a1 (degrees, clockwise from +x). */
function spikes(cx: number, cy: number, r: number, n: number, len: number, a0 = 0, a1 = 360): string {
  const step = (a1 - a0) / n
  const p = (a: number, rr: number) => `${n1(cx + Math.cos((a * Math.PI) / 180) * rr)} ${n1(cy + Math.sin((a * Math.PI) / 180) * rr)}`
  const d = Array.from({ length: n }, (_, i) => {
    const a = a0 + step * (i + 0.5)
    return `M${p(a - step * 0.3, r)} L${p(a, r + len)} L${p(a + step * 0.3, r)} Z`
  }).join(' ')
  return `<path d="${d}" ${f(CHAOS, 0.45)}/>`
}

/** Snouted traitor helm at (x, 50) with an eye slit and a pair of horns `k` long curving out and forward (0 for none). */
function chaosHelm(x: number, k = 0): string {
  const horn = (s: number) => `<path d="M${x - 3} ${n1(50 + s * 6)} Q${x - 4} ${n1(50 + s * (7 + 9 * k))} ${n1(x + 5 * k)} ${n1(50 + s * (7 + 10 * k))} `
    + `Q${x + 1} ${n1(50 + s * (7 + 3 * k))} ${x + 3} ${n1(50 + s * 6.5)} Z" ${f(CHAOS, 0.4)}/>`
  return `<circle cx="${x}" cy="50" r="7.5" ${f(CHAOS, 0.25)}/><path d="M${x + 3.5} 45.5 L${x + 8.5} 50 L${x + 3.5} 54.5" fill="none" stroke-width="1.8"/>`
    + `<line x1="${x + 2}" y1="47" x2="${x + 2}" y2="53" stroke-width="1.4"/>${k > 0 ? horn(-1) + horn(1) : ''}`
}

type TraitorBack = 'none' | 'cape' | 'robe'

/** Traitor marine from above: a ragged cape or a robe behind, a backpack with two exhaust stacks (or, `spiny`, a row of back spikes),
 * the torso, round pauldrons with `n` spikes on the outer rim and the horned helm; the caller adds the weapons. */
function traitor(o: { horns?: number; n?: number; back?: TraitorBack; spiny?: boolean } = {}): string {
  const c = CHAOS
  const behind = {
    none: '',
    cape: `<path d="M40 20 Q18 26 14 38 L19 42 L11 50 L19 58 L14 62 Q18 74 40 80" ${f(c, 0.1)} stroke-dasharray="3 2"/>`,
    robe: `<path d="M44 20 Q14 22 10 36 L16 42 L8 50 L16 58 L10 64 Q14 78 44 80 L34 50 Z" ${f(c, 0.28)}/><path d="M22 34 Q28 50 22 66" fill="none" opacity="0.45"/>`,
  }[o.back ?? 'none']
  const pack = o.spiny
    ? spikes(47, 50, 14, 4, 7, 145, 215)
    : `<path d="M26 41 L15 35 M26 59 L15 65" stroke-width="2.6"/><rect x="23" y="37" width="13" height="26" rx="3" ${f(c)}/><circle cx="28" cy="50" r="3" ${f(c, 0.35)}/>`
  const pauldron = (y: number, a0: number) => `<circle cx="45" cy="${y}" r="11" ${f(c, 0.2)}/><circle cx="45" cy="${y}" r="7" fill="none" stroke-dasharray="2 1.5" opacity="0.7"/>`
    + spikes(45, y, 11, o.n ?? 3, 5, a0, a0 + 140)
  return `${behind}${pack}<ellipse cx="47" cy="50" rx="14" ry="19" ${f(c)}/><line x1="40" y1="50" x2="54" y2="50" opacity="0.5"/>`
    + pauldron(30, 200) + pauldron(70, 20) + chaosHelm(56, o.horns ?? 0)
}

/** A chain blade from the hilt (x1, y1) to (x2, y2): a thick bar with a dashed tooth line and a guard. */
function chainBlade(x1: number, y1: number, x2: number, y2: number): string {
  const l = n1(Math.hypot(x2 - x1, y2 - y1))
  return `<g transform="translate(${x1} ${y1}) rotate(${deg(x1, y1, x2, y2)})"><line x1="0" y1="0" x2="${l}" y2="0" stroke-width="4"/>`
    + `<line x1="4" y1="0" x2="${l - 2}" y2="0" stroke-width="1" stroke-dasharray="1.5 1.5" stroke="${PAPER}"/><line x1="0" y1="-3.5" x2="0" y2="3.5" stroke-width="2"/></g>`
}

/** An accursed blade: the straight sword with barbs hooked back along both edges. */
function accursed(x1: number, y1: number, x2: number, y2: number, w = 2.6): string {
  const l = Math.hypot(x2 - x1, y2 - y1)
  return sword(x1, y1, x2, y2, w, CHAOS) + `<g transform="translate(${x1} ${y1}) rotate(${deg(x1, y1, x2, y2)})">`
    + `<path d="M${n1(l * 0.35)} -${w} L${n1(l * 0.3)} -${w + 4} L${n1(l * 0.48)} -${w} M${n1(l * 0.58)} ${w} L${n1(l * 0.53)} ${w + 4} L${n1(l * 0.7)} ${w} Z" ${f(CHAOS, 0.45)}/></g>`
}

/** A haft from (x1, y1) to (x2, y2) ending in a head: `hammer` (a block with a forward spike), `mace` (a spiked ball) or `staff` (a ring between two horns). */
function haft(x1: number, y1: number, x2: number, y2: number, head: 'hammer' | 'mace' | 'staff'): string {
  const top = {
    hammer: `<rect x="-5" y="-9" width="10" height="18" rx="2" ${f(CHAOS, 0.45)}/><path d="M5 -3 L11 0 L5 3 Z" ${f(CHAOS, 0.6)}/><path d="M-5 -6 L-10 -9 M-5 6 L-10 9" stroke-width="1.8"/>`,
    mace: `<circle r="5" ${f(CHAOS, 0.4)}/>`,
    staff: `<circle r="4" ${f(CHAOS, 0.4)}/><path d="M0 -4 Q4 -12 11 -10 M0 4 Q4 12 11 10" fill="none" stroke-width="2"/>`,
  }[head]
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="2.6"/><g transform="translate(${x2} ${y2}) rotate(${deg(x1, y1, x2, y2)})">${top}</g>`
    + (head === 'mace' ? spikes(x2, y2, 5, 8, 3) : '')
}

type ChaosGun = 'boltgun' | 'boltPistol' | 'plasmaPistol' | 'heavyBolter' | 'melta' | 'flamer' | 'autocannon' | 'lascannon'

/** Guns held low on the right of the figure, the muzzle facing +x. */
const chaosGun = (g: ChaosGun): string => ({
  boltgun: `<rect x="55" y="55" width="32" height="6" rx="1.5" ${f(CHAOS, 0.3)}/><rect x="63" y="51.5" width="9" height="3.5" ${f(CHAOS, 0.3)}/>`
    + `<path d="M68 61 Q70 67 65 69" fill="none" stroke-width="2.4"/><path d="M87 56 L94 58 L87 60 Z" ${f(CHAOS, 0.5)}/>`,
  boltPistol: `<rect x="57" y="61" width="14" height="5" rx="1.5" ${f(CHAOS, 0.3)}/>`,
  plasmaPistol: `<rect x="57" y="61" width="16" height="5.5" rx="2" ${f(CHAOS, 0.3)}/><circle cx="63" cy="63.75" r="2.6" ${f(CHAOS, 0.5)}/><line x1="73" y1="63.75" x2="77" y2="63.75"/>`,
  heavyBolter: `<path d="M34 62 Q46 72 60 68" fill="none" stroke-dasharray="2 1.5"/><rect x="54" y="53" width="34" height="10" rx="2" ${f(CHAOS, 0.3)}/>`
    + `<rect x="88" y="55" width="6" height="6" ${f(CHAOS, 0.45)}/><rect x="60" y="63" width="10" height="7" rx="1" ${f(CHAOS, 0.35)}/>`,
  melta: `<rect x="55" y="54.5" width="22" height="8" rx="3" ${f(CHAOS, 0.3)}/><rect x="77" y="55.5" width="12" height="6" rx="1" ${f(CHAOS, 0.45)}/>`
    + `<path d="M80 55.5 V61.5 M83 55.5 V61.5 M86 55.5 V61.5" stroke-width="1"/>`,
  flamer: `<rect x="55" y="55" width="24" height="7" rx="3" ${f(CHAOS, 0.3)}/><path d="M79 54.5 L88 52 L88 65 L79 62.5 Z" ${f(CHAOS, 0.45)}/>`
    + `<circle cx="62" cy="66" r="3.6" ${f(CHAOS, 0.35)}/><path d="M90 53 Q96 58.5 90 64" fill="none" stroke-dasharray="2 1.5"/>`,
  autocannon: `<rect x="52" y="53" width="26" height="11" rx="3" ${f(CHAOS, 0.3)}/><path d="M78 55.5 H95 M78 61.5 H95" stroke-width="2.6"/><circle cx="60" cy="68" r="5" ${f(CHAOS, 0.35)}/>`,
  lascannon: `<path d="M36 60 Q46 70 56 63" fill="none" stroke-dasharray="2 1.5"/><rect x="52" y="54" width="22" height="9" rx="2.5" ${f(CHAOS, 0.3)}/>`
    + `<rect x="74" y="56" width="20" height="5" rx="1.5" ${f(CHAOS, 0.35)}/><rect x="60" y="50" width="10" height="4" ${f(CHAOS, 0.4)}/><circle cx="95" cy="58.5" r="2.4" ${f(CHAOS, 0.6)}/>`,
})[g]

const csm = (figure: string) => base(CHAOS, figure, false)

/** Chaos Lord: a ragged cape, big horns and spikier pauldrons, the daemon hammer raised forward and a plasma pistol. */
const chaosLord = () => csm(traitor({ horns: 1.4, n: 4, back: 'cape' }) + haft(50, 40, 80, 22, 'hammer') + chaosGun('plasmaPistol'))

/** Dark Apostle: a robe over the armour, the crozius mace raised and an open book of rites in the other hand. */
const darkApostle = () => csm(traitor({ horns: 0.6, back: 'robe' }) + haft(50, 38, 78, 24, 'mace')
  + `<path d="M56 60 L70 58 L72 70 L58 72 Z" ${f(CHAOS, 0.35)}/><line x1="63" y1="59" x2="65" y2="71" opacity="0.7"/>`)

/** Dark Disciple: a small hooded acolyte in a ragged robe, a lantern on a chain and a short knife. */
const darkDisciple = () => csm(`<path d="M32 38 L20 42 L27 46 L17 50 L27 54 L20 58 L32 62 Z" ${f(CHAOS, 0.15)} stroke-dasharray="2 2"/>
  <ellipse cx="44" cy="50" rx="11" ry="14" ${f(CHAOS)}/><path d="M38 40 Q46 50 38 60" fill="none" opacity="0.45"/>
  <circle cx="56" cy="50" r="7" ${f(CHAOS, 0.3)}/><path d="M58 45 Q63 50 58 55" fill="none" stroke-width="1.6"/>
  <path d="M50 40 L62 34" fill="none" stroke-width="1.4" stroke-dasharray="1.5 1"/><circle cx="65" cy="33" r="3" ${f(CHAOS, 0.55)}/>
  <line x1="52" y1="61" x2="70" y2="66" stroke-width="1.8"/>`)

/** Master of Possession: a robed psyker with long horns, tentacles writhing from the back and the staff of possession held across. */
const masterOfPossession = () => csm(`<path d="M28 40 Q14 34 18 24 Q21 17 13 13 M28 60 Q14 66 18 76 Q21 83 13 87 M24 50 Q14 44 6 50" fill="none" stroke-width="2"/>`
  + traitor({ horns: 1.2, back: 'robe' }) + haft(40, 74, 80, 30, 'staff') + chaosGun('boltPistol'))

/** Aspiring Champion: tall horns, the chainsword swung forward and a bolt pistol. */
const aspiringChampion = () => csm(traitor({ horns: 1 }) + chainBlade(54, 34, 86, 24) + chaosGun('boltPistol'))

/** Legionary or Havoc: short horns and the gun it carries (a boltgun with a bayonet, a heavy bolter with an ammo belt, a meltagun,
 * or, for Havocs, a twin-barrelled autocannon with a drum or a lascannon on a power cable). */
const legionary = (g: ChaosGun) => csm(traitor({ horns: 0.5 }) + chaosGun(g))

/** Chosen: more spikes, the accursed blade raised and a boltgun. */
const chosen = () => csm(traitor({ horns: 0.9, n: 5 }) + accursed(54, 36, 86, 22) + chaosGun('boltgun'))

/** Chaos Cultist: a small hooded human in rags, no armour; a crude cleaver and an autopistol with a box magazine. */
const cultist = () => csm(`<path d="M36 36 L28 32 L31 40 L22 44 L30 48 L22 54 L31 58 L28 66 L36 64 Z" ${f(CHAOS, 0.15)} stroke-dasharray="2 2"/>
  <ellipse cx="44" cy="50" rx="10" ry="15" ${f(CHAOS)}/><circle cx="45" cy="37" r="4.5" ${f(CHAOS, 0.2)}/><circle cx="45" cy="63" r="4.5" ${f(CHAOS, 0.2)}/>
  <circle cx="55" cy="50" r="6.5" ${f(CHAOS, 0.3)}/><path d="M57 46 Q61 50 57 54" fill="none" stroke-width="1.6"/>
  <line x1="49" y1="38" x2="68" y2="32" stroke-width="2"/><path d="M65 27 L77 24 L79 32 L69 34 Z" ${f(CHAOS, 0.35)}/>
  <rect x="54" y="59" width="15" height="4.5" rx="1.5" ${f(CHAOS, 0.3)}/><rect x="59" y="63.5" width="3" height="5" ${f(CHAOS, 0.4)}/>`)

/** Possessed: a mutated marine with a spiny back, huge horns, a taloned claw above and a tentacle lashing below. */
const possessed = () => csm(traitor({ horns: 1.8, n: 5, spiny: true })
  + `<path d="M52 38 L68 28" stroke-width="3.4"/><path d="M68 28 L84 16 M68 28 L88 25 M68 28 L83 36" fill="none" stroke-width="2.2"/>
  <path d="M54 62 Q66 74 78 66 Q86 60 92 68" fill="none" stroke-width="3"/><path d="M50 66 Q58 80 70 80 Q78 80 82 86" fill="none" stroke-width="1.8"/>`)

/** Chaos Terminator: a boxy torso under huge spiked shoulder plates, a trophy rack behind, the accursed blade and a combi-bolter. */
const chaosTerminator = () => csm(`<path d="M22 40 L12 34 M22 50 L9 50 M22 60 L12 66" stroke-width="2.4"/><rect x="20" y="36" width="12" height="28" rx="3" ${f(CHAOS, 0.25)}/>
  <rect x="24" y="30" width="36" height="40" rx="9" ${f(CHAOS)}/><path d="M30 40 H54 M30 60 H54" fill="none" opacity="0.5"/>
  <rect x="32" y="16" width="22" height="18" rx="6" ${f(CHAOS, 0.22)}/><rect x="32" y="66" width="22" height="18" rx="6" ${f(CHAOS, 0.22)}/>
  <path d="M35 16 L38 9 L41 16 M42 16 L45 8 L48 16 M35 84 L38 91 L41 84 M42 84 L45 92 L48 84" ${f(CHAOS, 0.45)}/>
  ${chaosHelm(58, 0.9)}${accursed(56, 36, 88, 24, 2.8)}
  <rect x="54" y="64" width="24" height="9" rx="2" ${f(CHAOS, 0.3)}/><path d="M78 66 H90 M78 71 H90" stroke-width="2.2"/>`)

/** Havoc Champion: horns, a flamer with its fuel canister and a chainsword. */
const havocChampion = () => csm(traitor({ horns: 1 }) + chainBlade(54, 34, 84, 24) + chaosGun('flamer'))

/** Helbrute (60 mm base): feet behind, a hunched hull with back spikes, the sarcophagus and a small horned head, a missile pod above
 * and the multi-melta arm below. */
const helbrute = () => csm(`<rect x="12" y="30" width="14" height="12" rx="3" ${f(CHAOS, 0.15)}/><rect x="12" y="58" width="14" height="12" rx="3" ${f(CHAOS, 0.15)}/>
  ${spikes(43, 50, 22, 5, 7, 130, 230)}<path d="M24 30 L36 22 H52 L62 34 V66 L52 78 H36 L24 70 Z" ${f(CHAOS)}/><path d="M32 34 L32 66 M40 30 V70" fill="none" opacity="0.5"/>
  <path d="M48 40 L58 44 V56 L48 60 Z" ${f(CHAOS, 0.35)}/>${chaosHelm(62, 0.8)}
  <rect x="40" y="9" width="22" height="15" rx="3" ${f(CHAOS, 0.35)}/>${[44, 51, 58].map((x) => `<circle cx="${x}" cy="13" r="2" fill="none"/><circle cx="${x}" cy="20" r="2" fill="none"/>`).join('')}
  <rect x="44" y="70" width="18" height="14" rx="4" ${f(CHAOS, 0.3)}/><rect x="60" y="72" width="26" height="10" rx="3" ${f(CHAOS, 0.3)}/><path d="M86 74 H94 M86 80 H94" stroke-width="2.6"/>`)

/** Forgefiend (105 mm): a four-legged daemon engine, a long ribbed body with a spiked spine and exhaust stacks, a horned head with jaws,
 * and a multi-barrelled Hades autocannon on each shoulder. */
const forgefiend = () => csm(`<path d="M26 37 L12 18 M26 63 L12 82 M54 37 L46 15 M54 63 L46 85" fill="none" stroke-width="3.6"/>
  <path d="M12 18 L6 16 M12 18 L10 12 M12 82 L6 84 M12 82 L10 88 M46 15 L41 11 M46 15 L48 9 M46 85 L41 89 M46 85 L48 91" fill="none" stroke-width="1.8"/>
  <path d="M20 42 L9 37 M20 58 L9 63" stroke-width="2.6"/>
  <ellipse cx="42" cy="50" rx="28" ry="17" ${f(CHAOS)}/>${[28, 38, 48, 58].map((x) => `<path d="M${x} 36 Q${x + 5} 50 ${x} 64" fill="none" opacity="0.5"/>`).join('')}
  <path d="M18 50 L22 46 L26 50 L30 46 L34 50 L38 46 L42 50 L46 46 L50 50 L54 46 L58 50" ${f(CHAOS, 0.4)}/>
  <path d="M68 42 L84 45 L91 50 L84 55 L68 58 Z" ${f(CHAOS, 0.35)}/><path d="M78 47 L90 50 L78 53" fill="none" stroke-width="1.4"/>
  <path d="M72 43 Q71 36 63 35 M72 57 Q71 64 63 65" fill="none" stroke-width="2.2"/>
  <rect x="56" y="21" width="20" height="11" rx="3" ${f(CHAOS, 0.3)}/><path d="M76 23 H94 M76 26.5 H94 M76 30 H94" stroke-width="1.6"/><line x1="86" y1="21" x2="86" y2="32"/>
  <rect x="56" y="68" width="20" height="11" rx="3" ${f(CHAOS, 0.3)}/><path d="M76 70 H94 M76 73.5 H94 M76 77 H94" stroke-width="1.6"/><line x1="86" y1="68" x2="86" y2="79"/>`)

/** Chaos Rhino from above: tracks with spiked guards, the hull with a toothed dozer plate at the front, the roof hatch and a pintle combi-bolter. */
const chaosRhino = () => csm(`${tracks(CHAOS)}
  <path d="M24 18 L27 12 L30 18 M44 18 L47 12 L50 18 M64 18 L67 12 L70 18 M24 82 L27 88 L30 82 M44 82 L47 88 L50 82 M64 82 L67 88 L70 82" ${f(CHAOS, 0.45)}/>
  <path d="M18 30 H74 L86 38 V62 L74 70 H18 Z" ${f(CHAOS)}/>
  <path d="M86 38 L94 41 L86 44 L94 47 L86 50 L94 53 L86 56 L94 59 L86 62" ${f(CHAOS, 0.4)}/>
  <rect x="26" y="38" width="30" height="24" rx="3" ${f(CHAOS, 0.3)}/><line x1="41" y1="38" x2="41" y2="62" opacity="0.6"/>
  <rect x="60" y="44" width="10" height="12" rx="2" ${f(CHAOS, 0.4)}/><line x1="70" y1="47" x2="82" y2="47"/><line x1="70" y1="53" x2="82" y2="53"/>`)

// ---------------------------------------------------------------- T'au Empire
// Sky-blue line work with ochre sensor lenses: smooth domed helmets with a visor slit, angular plates and long pulse guns;
// blocky battlesuits with jetpacks; sloped grav-tanks on engine pods; the Kroot are gaunt quilled avians.

const TAU = BLUEPRINT_LINE.tau_empire
const OCHRE = '#f2a65a'
const oc = (o = 0.55) => `fill="${OCHRE}" fill-opacity="${o}"`
const tau = (figure: string) => base(TAU, figure, false)

/** Domed helmet at (x, 50) from above: a rounded wedge sloping down to the face, the ochre visor slit across the front;
 * `spike` adds the sensor antenna of a Shas'ui standing out from the side of the dome. */
function tauHelm(x: number, spike = false): string {
  return `<path d="M${x - 7} 44.5 Q${x - 8} 50 ${x - 7} 55.5 Q${x} 58 ${x + 5} 55 Q${x + 9} 50 ${x + 5} 45 Q${x} 42 ${x - 7} 44.5 Z" ${f(TAU, 0.28)}/>`
    + `<path d="M${x + 4.5} 46 Q${x + 7} 50 ${x + 4.5} 54" fill="none" stroke="${OCHRE}" stroke-width="2"/>`
    + `<path d="M${x - 5} 47 Q${x + 1} 50 ${x - 5} 53" fill="none" opacity="0.5" stroke-width="1"/>`
    + (spike ? `<path d="M${x - 1} 44 L${x + 4} 33" fill="none" stroke-width="1.6"/><circle cx="${x + 4}" cy="33" r="2" ${oc(0.9)}/>` : '')
}

/** An angular shoulder plate centred on (x, y), its outer edge curved; `s` scales it. */
const tauPad = (x: number, y: number, s = 1) => {
  const p = (dx: number, dy: number) => `${n1(x + dx * s)} ${n1(y + dy * s)}`
  return `<path d="M${p(-7, -6)} L${p(6, -5)} Q${p(9, 0)} ${p(6, 5)} L${p(-7, 6)} Q${p(-9, 0)} ${p(-7, -6)} Z" ${f(TAU, 0.2)}/>`
    + `<line x1="${n1(x - 2 * s)}" y1="${n1(y - 5 * s)}" x2="${n1(x - 2 * s)}" y2="${n1(y + 5 * s)}" opacity="0.5"/>`
}

type TauGun = 'pulseRifle' | 'carbine' | 'blaster' | 'rail' | 'ion'

/** Infantry guns held low on the right, the muzzle facing +x: the long pulse rifle, the shorter carbine with its grenade launcher, the
 * short pulse blaster with a wide flared muzzle, the very long thin rail rifle with a scope, and the ion rifle with coils along the barrel. */
const tauGun = (g: TauGun): string => ({
  pulseRifle: `<rect x="54" y="54" width="20" height="8" rx="2.5" ${f(TAU, 0.35)}/><rect x="74" y="56.5" width="16" height="3" ${f(TAU, 0.35)}/><rect x="88" y="55.5" width="5" height="5" rx="1" ${f(TAU, 0.45)}/>`,
  carbine: `<rect x="54" y="54" width="18" height="8" rx="2.5" ${f(TAU, 0.35)}/><rect x="72" y="56.5" width="12" height="3" ${f(TAU, 0.35)}/><rect x="60" y="62" width="16" height="4" rx="2" ${f(TAU, 0.3)}/>`,
  blaster: `<rect x="54" y="53.5" width="16" height="9" rx="3" ${f(TAU, 0.35)}/><path d="M70 54 L84 51 V65 L70 62 Z" ${f(TAU, 0.4)}/><path d="M76 53 V63" stroke-width="1"/><line x1="85" y1="52.5" x2="85" y2="63.5" stroke="${OCHRE}" stroke-width="2"/>`,
  rail: `<rect x="52" y="55" width="14" height="7" rx="2.5" ${f(TAU, 0.35)}/><line x1="66" y1="58.5" x2="94" y2="58.5" stroke-width="2"/><rect x="56" y="50" width="12" height="3.5" rx="1.5" ${f(TAU, 0.4)}/><circle cx="94" cy="58.5" r="1.6" ${oc(0.9)}/>`,
  ion: `<rect x="54" y="54" width="14" height="8" rx="2.5" ${f(TAU, 0.35)}/><rect x="68" y="56" width="22" height="4" ${f(TAU, 0.3)}/>`
    + [73, 79, 85].map((x) => `<ellipse cx="${x}" cy="58" rx="1.6" ry="4.2" ${oc(0.6)}/>`).join(''),
})[g]

/** Fire Warrior from above: a power pack, a slim torso, angular shoulder plates and the domed helm. `spike` marks the Shas'ui;
 * `breacher` swaps the pack for the round field amplifier; `pathfinder` wears lighter plate (small pads, a dashed recon cloak, no pack). */
function fireWarrior(gear: TauGun, o: { spike?: boolean; breacher?: boolean; pathfinder?: boolean } = {}): string {
  const back = o.pathfinder
    ? `<path d="M38 28 Q22 34 20 50 Q22 66 38 72" ${f(TAU, 0.08)} stroke-dasharray="3 2"/>`
    : o.breacher
      ? `<circle cx="30" cy="50" r="8" ${f(TAU, 0.25)}/><circle cx="30" cy="50" r="3.5" ${oc(0.5)}/><path d="M24 44 L36 56 M24 56 L36 44" fill="none" opacity="0.4" stroke-width="1"/>`
      : `<rect x="26" y="40" width="10" height="20" rx="3" ${f(TAU, 0.25)}/><path d="M28 45 H34 M28 55 H34" fill="none" opacity="0.5"/>`
  const s = o.pathfinder ? 0.75 : 1
  return tau(back + `<ellipse cx="45" cy="50" rx="${o.pathfinder ? 10.5 : 12}" ry="16" ${f(TAU)}/><path d="M38 44 Q42 50 38 56" fill="none" opacity="0.5"/>`
    + tauPad(44, 34, s) + tauPad(44, 66, s) + tauHelm(55, o.spike) + tauGun(gear))
}

/** Cadre Fireblade: a veteran in Fire Warrior plate with larger pads and no helmet; the bare head with a topknot tied at the back,
 * a markerlight monocle and the pulse rifle. */
const cadreFireblade = () => tau(`<rect x="26" y="40" width="10" height="20" rx="3" ${f(TAU, 0.25)}/>
  <ellipse cx="45" cy="50" rx="12" ry="16" ${f(TAU)}/><path d="M38 44 Q42 50 38 56" fill="none" opacity="0.5"/>${tauPad(44, 34, 1.15)}${tauPad(44, 66, 1.15)}
  <circle cx="56" cy="50" r="6" ${f(TAU, 0.12)}/><path d="M59 45.5 Q62.5 50 59 54.5" fill="none" stroke-width="1.2" opacity="0.7"/>
  <path d="M50 50 Q44 46 38 49 Q42 51 36 54" fill="none" stroke-width="1.8"/><circle cx="50.5" cy="50" r="2.8" ${f(TAU, 0.45)}/>
  <circle cx="60" cy="47" r="1.9" fill="${OCHRE}" stroke="none"/>${tauGun('pulseRifle')}`)

/** Ethereal (40 mm): long layered robes with a sash, the tall crested headdress swept back over the shoulders, a small brow gem,
 * and the honour stave held across with a disc at its head. */
const ethereal = () => tau(`<path d="M48 18 Q14 20 10 50 Q14 80 48 82 L36 50 Z" ${f(TAU, 0.2)}/><path d="M22 32 Q30 50 22 68 M30 26 Q38 50 30 74" fill="none" opacity="0.45"/>
  <ellipse cx="46" cy="50" rx="12" ry="17" ${f(TAU, 0.25)}/><path d="M38 36 L54 64" fill="none" stroke="${OCHRE}" stroke-width="2.2" opacity="0.8"/>
  <path d="M60 50 Q56 42.5 46 44 L24 47 Q19 50 24 53 L46 56 Q56 57.5 60 50 Z" ${f(TAU, 0.3)}/><path d="M26 50 H52" fill="none" opacity="0.5" stroke-width="1"/>
  <circle cx="58" cy="50" r="5.5" ${f(TAU, 0.3)}/><circle cx="61.5" cy="50" r="1.5" fill="${OCHRE}" stroke="none"/>
  <line x1="38" y1="80" x2="76" y2="26" stroke-width="2.4"/><circle cx="78" cy="23" r="5.5" ${f(TAU, 0.35)}/><circle cx="78" cy="23" r="2.2" ${oc(0.8)}/>
  <path d="M71 26 L66 21 M81 30 L84 36" fill="none" stroke-width="1.6"/>`)

/** Stealth battlesuit (32 mm): a slim angular suit inside the dashed shimmer of its cloaking field, a small jetpack, a single round sensor head
 * with an ochre lens and the arm gun (a three-barrelled burst cannon, or a fusion blaster with a lit muzzle); `leader` (Shas'vre) adds an
 * antenna and a marker lens on the shoulder. */
function stealthSuit(gun: 'burst' | 'fusion', leader = false): string {
  const weapon = gun === 'burst'
    ? `<rect x="54" y="56" width="20" height="9" rx="2.5" ${f(TAU, 0.35)}/><path d="M74 57.5 H90 M74 60.5 H90 M74 63.5 H90" fill="none" stroke-width="1.4"/><rect x="86" y="56" width="3.5" height="9" ${f(TAU, 0.45)}/>`
    : `<rect x="54" y="55" width="18" height="11" rx="3" ${f(TAU, 0.35)}/><path d="M72 56 L83 54.5 V66.5 L72 65 Z" ${f(TAU, 0.4)}/><line x1="84.5" y1="55" x2="84.5" y2="66" stroke="${OCHRE}" stroke-width="2.2"/>`
  return tau(`<circle cx="46" cy="50" r="35" fill="none" stroke-dasharray="1.5 3.5" opacity="0.55"/>
    <rect x="24" y="38" width="10" height="24" rx="3" ${f(TAU, 0.25)}/><path d="M23 42 L15 40 M23 58 L15 60" fill="none" stroke-dasharray="2 2" opacity="0.6"/>
    <path d="M32 34 L50 33 L57 42 V58 L50 67 L32 66 L28 50 Z" ${f(TAU)}/><path d="M36 42 H50 M36 58 H50" fill="none" opacity="0.5"/>
    <rect x="37" y="23" width="13" height="10" rx="2.5" ${f(TAU, 0.2)}/><rect x="37" y="67" width="13" height="10" rx="2.5" ${f(TAU, 0.2)}/>
    <circle cx="58" cy="50" r="6" ${f(TAU, 0.3)}/><circle cx="60.5" cy="50" r="2.4" fill="${OCHRE}" stroke="none"/>
    ${leader ? `<path d="M55 45 L45 37" fill="none" stroke-width="1.5"/><circle cx="45" cy="37" r="1.8" ${oc(0.85)}/><circle cx="46" cy="28" r="2.4" ${oc(0.7)}/>` : ''}
    ${weapon}`)
}

type SuitGun = 'plasma' | 'missiles' | 'burst' | 'flamer' | 'fusion'

/** A battlesuit arm weapon on the axis y, from x0 forward: a plasma rifle with coolant cells, a missile pod with its tube mouths, a burst cannon
 * with three barrels, a flamer with a flared nozzle or a fusion blaster with ribs and a lit muzzle. */
function suitGun(g: SuitGun, y: number, x0 = 54): string {
  const x = (d: number) => x0 + d
  return {
    plasma: `<rect x="${x0}" y="${y - 4}" width="28" height="8" rx="2" ${f(TAU, 0.35)}/><circle cx="${x(9)}" cy="${y}" r="3.2" ${oc(0.5)}/><circle cx="${x(18)}" cy="${y}" r="3.2" ${oc(0.5)}/><line x1="${x(28)}" y1="${y}" x2="${x(34)}" y2="${y}" stroke-width="3"/>`,
    missiles: `<rect x="${x0}" y="${y - 7}" width="24" height="14" rx="2.5" ${f(TAU, 0.35)}/>`
      + [[14, -3], [20, -3], [14, 3], [20, 3]].map(([dx, dy]) => `<circle cx="${x(dx)}" cy="${y + dy}" r="2" ${oc(0.5)}/>`).join(''),
    burst: `<rect x="${x0}" y="${y - 5}" width="20" height="10" rx="3" ${f(TAU, 0.35)}/><path d="M${x(20)} ${y - 3} H${x(34)} M${x(20)} ${y} H${x(34)} M${x(20)} ${y + 3} H${x(34)}" fill="none" stroke-width="1.4"/><rect x="${x(31)}" y="${y - 4.5}" width="3.5" height="9" ${f(TAU, 0.45)}/>`,
    flamer: `<rect x="${x0}" y="${y - 4}" width="20" height="8" rx="3" ${f(TAU, 0.35)}/><path d="M${x(20)} ${y - 4} L${x(30)} ${y - 7} V${y + 7} L${x(20)} ${y + 4} Z" ${f(TAU, 0.45)}/><path d="M${x(32)} ${y - 6} Q${x(36)} ${y} ${x(32)} ${y + 6}" fill="none" stroke-dasharray="2 1.5"/>`,
    fusion: `<rect x="${x0}" y="${y - 5}" width="16" height="10" rx="3" ${f(TAU, 0.35)}/><path d="M${x(16)} ${y - 6} L${x(27)} ${y - 7.5} V${y + 7.5} L${x(16)} ${y + 6} Z" ${f(TAU, 0.4)}/><path d="M${x(20)} ${y - 6.5} V${y + 6.5} M${x(23.5)} ${y - 7} V${y + 7}" fill="none" stroke-width="1"/><line x1="${x(28.5)}" y1="${y - 6.5}" x2="${x(28.5)}" y2="${y + 6.5}" stroke="${OCHRE}" stroke-width="2.2"/>`,
  }[g]
}

/** Crisis-pattern battlesuit from above: a jetpack with two ochre-lit thrusters, a blocky chest, square shoulder blocks and the low head sensor
 * block with its lens; the arm weapons sit on y 30 and 70. A Commander adds a crest swept back from the head and side antennae; `heavy`
 * (Enforcer) adds bigger shoulder blocks and a second chest plate; `coldstar` swaps the jetpack for the big winged thruster pack. */
function battlesuit(top: SuitGun, bottom: SuitGun, o: { commander?: boolean; heavy?: boolean; coldstar?: boolean } = {}): string {
  const pack = o.coldstar
    ? `<path d="M32 38 L16 22 L10 28 L22 44 Z M32 62 L16 78 L10 72 L22 56 Z" ${f(TAU, 0.25)}/><rect x="16" y="39" width="18" height="22" rx="4" ${f(TAU, 0.3)}/>
       <circle cx="20" cy="44.5" r="3.6" ${oc(0.6)}/><circle cx="20" cy="55.5" r="3.6" ${oc(0.6)}/><circle cx="13" cy="25" r="2.4" ${oc(0.6)}/><circle cx="13" cy="75" r="2.4" ${oc(0.6)}/>
       <path d="M16 44.5 H7 M16 55.5 H7" fill="none" stroke-dasharray="2 2" opacity="0.6"/>`
    : `<rect x="20" y="36" width="14" height="28" rx="3" ${f(TAU, 0.25)}/><circle cx="24" cy="42" r="3.6" ${oc(0.5)}/><circle cx="24" cy="58" r="3.6" ${oc(0.5)}/>
       <path d="M20 42 L10 40 M20 58 L10 60" fill="none" stroke-dasharray="2 2" opacity="0.6"/>`
  const sh = o.heavy ? { x: 33, w: 23, y0: 15, h: 18 } : { x: 36, w: 19, y0: 19, h: 14 }
  const shoulders = `<rect x="${sh.x}" y="${sh.y0}" width="${sh.w}" height="${sh.h}" rx="3" ${f(TAU, 0.2)}/><rect x="${sh.x}" y="${100 - sh.y0 - sh.h}" width="${sh.w}" height="${sh.h}" rx="3" ${f(TAU, 0.2)}/>`
  const crest = o.commander
    ? `<path d="M60 50 L38 47 L42 50 L38 53 Z" ${oc(0.45)}/><path d="M58 45 L50 39 M58 55 L50 61" fill="none" stroke-width="1.4"/>`
    : ''
  return tau(`${pack}${shoulders}
    <path d="M30 33 L54 32 L63 40 V60 L54 68 L30 67 L26 50 Z" ${f(TAU, o.heavy ? 0.3 : 0.22)}/><path d="M34 40 H52 M34 60 H52" fill="none" opacity="0.5"/>
    ${o.heavy ? `<path d="M36 37 L50 37 L56 44 V56 L50 63 L36 63" fill="none" stroke-dasharray="2 1.5" opacity="0.7"/>` : ''}
    <rect x="55" y="44" width="12" height="12" rx="3" ${f(TAU, 0.3)}/><circle cx="64" cy="50" r="2.2" fill="${OCHRE}" stroke="none"/>${crest}
    ${suitGun(top, 30)}${suitGun(bottom, 70)}`)
}

/** Broadside (60 mm): a squat, broad suit on wide feet, heavy shoulder blocks carrying the twin heavy rail barrels over both shoulders,
 * a back pack and the low head sensor. */
const broadside = () => tau(`<rect x="12" y="28" width="16" height="13" rx="3" ${f(TAU, 0.15)}/><rect x="12" y="59" width="16" height="13" rx="3" ${f(TAU, 0.15)}/>
  <rect x="20" y="38" width="12" height="24" rx="3" ${f(TAU, 0.25)}/>
  <path d="M26 30 L56 28 L65 38 V62 L56 72 L26 70 L22 50 Z" ${f(TAU)}/><path d="M30 40 H54 M30 60 H54" fill="none" opacity="0.5"/>
  ${[21, 79].map((y) => `<rect x="28" y="${y - 6}" width="30" height="12" rx="3" ${f(TAU, 0.3)}/><rect x="58" y="${y - 2.5}" width="26" height="5" rx="1.5" ${f(TAU, 0.35)}/>`
    + `<line x1="60" y1="${y}" x2="82" y2="${y}" stroke-width="1" stroke-dasharray="3 2" opacity="0.7"/><circle cx="85" cy="${y}" r="1.8" ${oc(0.85)}/>`).join('')}
  <rect x="57" y="44" width="11" height="12" rx="3" ${f(TAU, 0.3)}/><circle cx="65" cy="50" r="2.2" fill="${OCHRE}" stroke="none"/>`)

/** Ghostkeel (90 mm): a big hunched suit under its cloak-like stealth fin (a swept, dashed shroud over the back), a forward wedge sensor head,
 * the fusion collider above, twin flamers below and two stealth drones hovering behind. */
const ghostkeel = () => tau(`${[28, 72].map((y) => `<circle cx="17" cy="${y}" r="5" ${f(TAU, 0.15)} stroke-dasharray="2 1.5"/><circle cx="17" cy="${y}" r="1.6" fill="${OCHRE}" stroke="none"/>`).join('')}
  <path d="M60 30 Q36 16 14 38 Q22 50 14 62 Q36 84 60 70 Z" ${f(TAU, 0.12)} stroke-dasharray="3 2"/><path d="M24 40 Q30 50 24 60 M34 34 Q40 50 34 66" fill="none" opacity="0.45"/>
  <path d="M28 36 L52 32 L62 42 V58 L52 68 L28 64 Q24 50 28 36 Z" ${f(TAU, 0.25)}/>
  <path d="M34 22 L56 21 L60 33 L38 35 Z" ${f(TAU, 0.2)}/><path d="M34 78 L56 79 L60 67 L38 65 Z" ${f(TAU, 0.2)}/>
  <path d="M58 43 L73 46.5 L77 50 L73 53.5 L58 57 Z" ${f(TAU, 0.3)}/><circle cx="71" cy="50" r="2.4" fill="${OCHRE}" stroke="none"/>
  <rect x="56" y="22" width="20" height="12" rx="3" ${f(TAU, 0.35)}/><circle cx="66" cy="28" r="3.6" ${oc(0.55)}/><path d="M76 23 L86 21.5 V34.5 L76 33 Z" ${f(TAU, 0.4)}/>
  <rect x="56" y="66" width="18" height="12" rx="3" ${f(TAU, 0.35)}/><path d="M74 66.5 L83 65 V71 L74 71.5 Z M74 72.5 L83 73 V79 L74 77.5 Z" ${f(TAU, 0.45)}/>`)

/** Riptide (105 mm): a huge suit; a broad jetpack with two big thrusters, the chest with the glowing nova reactor, a small crested head,
 * the heavy burst cannon on the upper arm and the big curved shield across the front of the lower arm. */
const riptide = () => tau(`<path d="M30 30 L16 26 L11 36 V64 L16 74 L30 70 Z" ${f(TAU, 0.22)}/>
  <circle cx="19" cy="38" r="5" ${f(TAU, 0.3)}/><circle cx="19" cy="38" r="2.4" ${oc(0.7)}/><circle cx="19" cy="62" r="5" ${f(TAU, 0.3)}/><circle cx="19" cy="62" r="2.4" ${oc(0.7)}/>
  <rect x="30" y="14" width="26" height="17" rx="4" ${f(TAU, 0.22)}/><rect x="30" y="69" width="26" height="17" rx="4" ${f(TAU, 0.22)}/>
  <path d="M26 30 L54 28 L64 38 V62 L54 72 L26 70 L22 50 Z" ${f(TAU)}/><path d="M30 38 H52 M30 62 H52" fill="none" opacity="0.5"/>
  <circle cx="42" cy="50" r="7.5" ${oc(0.3)}/><circle cx="42" cy="50" r="3.6" ${oc(0.75)}/>
  <rect x="56" y="44" width="11" height="12" rx="3" ${f(TAU, 0.3)}/><circle cx="64" cy="50" r="2.2" fill="${OCHRE}" stroke="none"/><path d="M58 50 L50 48.5 L50 51.5 Z" ${oc(0.5)}/>
  <rect x="52" y="22" width="18" height="14" rx="3" ${f(TAU, 0.35)}/><path d="M70 24.5 H86 M70 28 H86 M70 31.5 H86" fill="none" stroke-width="1.6"/><rect x="83" y="23" width="4" height="10.5" ${f(TAU, 0.45)}/>
  <rect x="50" y="64" width="14" height="12" rx="3" ${f(TAU, 0.3)}/>
  <path d="M64 54 Q82 68 68 90 L76 88 Q92 66 72 52 Z" ${f(TAU, 0.4)}/><path d="M69 57 Q84 68 72 85" fill="none" stroke-dasharray="2 2" opacity="0.7"/>`)

/** T'au grav-tank hull from above: a smooth teardrop body sloping to a rounded nose, panel lines, and two engine pods on pylons at the rear
 * sides with ochre fans. */
const tauHull = () => `<path d="M30 30 L32 22 M30 70 L32 78" fill="none" stroke-width="2.4"/>
  <rect x="18" y="12" width="26" height="11" rx="5.5" ${f(TAU, 0.3)}/><circle cx="25" cy="17.5" r="3" ${oc(0.6)}/><rect x="18" y="77" width="26" height="11" rx="5.5" ${f(TAU, 0.3)}/><circle cx="25" cy="82.5" r="3" ${oc(0.6)}/>
  <path d="M14 40 Q14 28 28 26 L62 30 Q90 38 92 50 Q90 62 62 70 L28 74 Q14 72 14 60 Z" ${f(TAU)}/>
  <path d="M22 34 Q50 32 80 44 M22 66 Q50 68 80 56" fill="none" opacity="0.45"/>`

/** Hammerhead: the grav-tank hull, a turret set back on the hull and the long railgun reaching past the nose. */
const hammerhead = () => tau(`${tauHull()}
  <path d="M24 40 L44 38 L52 44 V56 L44 62 L24 60 Z" ${f(TAU, 0.35)}/><circle cx="34" cy="50" r="4" ${f(TAU, 0.3)}/>
  <rect x="50" y="46.5" width="38" height="7" rx="1.5" ${f(TAU, 0.35)}/><line x1="54" y1="50" x2="86" y2="50" stroke-width="1" stroke-dasharray="3 2"/><rect x="86" y="45.5" width="5" height="9" rx="1" ${f(TAU, 0.45)}/>`)

/** Devilfish: the same hull with no big turret: a troop bay with its hatch on top, a sensor dome, a small burst cannon under the nose and two
 * gun drones docked on the flanks. */
const devilfish = () => tau(`${tauHull()}
  <rect x="26" y="39" width="30" height="22" rx="4" ${f(TAU, 0.3)}/><path d="M32 44 H50 M32 50 H50 M32 56 H50" fill="none" opacity="0.5"/>
  <circle cx="64" cy="50" r="3.6" ${oc(0.55)}/>
  <rect x="74" y="46.5" width="10" height="7" rx="2" ${f(TAU, 0.4)}/><path d="M84 48 H90 M84 50 H90 M84 52 H90" fill="none" stroke-width="1.1"/>
  ${[33, 67].map((y) => `<circle cx="62" cy="${y}" r="4" ${f(TAU, 0.3)} stroke-dasharray="2 1.5"/><line x1="65" y1="${y}" x2="71" y2="${y}" stroke-width="1.6"/>`).join('')}`)

/** Kroot from above: a gaunt avian body, a lean head with a hooked beak to the front and a fan of quills swept back from the crown, a leather
 * shoulder pad and the long Kroot rifle with a blade at the muzzle and another at the stock; `longQuill` has longer, denser quills and a scope. */
function kroot(longQuill = false): string {
  const n = longQuill ? 9 : 5
  const len = longQuill ? 17 : 10
  const quills = Array.from({ length: n }, (_, i) => {
    const a = ((150 + (60 * (i + 0.5)) / n) * Math.PI) / 180
    const l = len * (i % 2 === 0 ? 1 : 0.75)
    return `M${n1(54 + Math.cos(a) * 4)} ${n1(50 + Math.sin(a) * 4)} L${n1(54 + Math.cos(a) * (4 + l))} ${n1(50 + Math.sin(a) * (4 + l))}`
  }).join(' ')
  return tau(`<ellipse cx="42" cy="50" rx="11" ry="15" ${f(TAU)}/><path d="M35 41 Q39 50 35 59" fill="none" opacity="0.5"/>
    <path d="M35 29 L48 30 L51 38 L38 40 Z" ${f(TAU, 0.3)}/><path d="M46 37 L60 57 M46 63 L50 60" fill="none" stroke-width="2"/>
    <path d="${quills}" fill="none" stroke-width="1.5"/>
    <ellipse cx="56" cy="50" rx="6" ry="5" ${f(TAU, 0.3)}/><path d="M61 46.5 L71 49 Q72 50 71 51 L61 53.5 Z" ${f(TAU, 0.45)}/>
    <circle cx="59" cy="47.5" r="1.1" fill="${OCHRE}" stroke="none"/><circle cx="59" cy="52.5" r="1.1" fill="${OCHRE}" stroke="none"/>
    <rect x="34" y="58.5" width="${longQuill ? 54 : 50}" height="3.5" rx="1.5" ${f(TAU, 0.35)}/>
    <path d="M${longQuill ? 88 : 84} 57.5 L${longQuill ? 95 : 92} 60.25 L${longQuill ? 88 : 84} 63 Z" ${f(TAU, 0.5)}/><path d="M34 58.5 L26 54 L29 61 Z" ${f(TAU, 0.5)}/>
    <path d="M74 62 Q80 67 86 63" fill="none" stroke-width="1.4"/>
    ${longQuill ? `<rect x="56" y="53.5" width="14" height="3.5" rx="1.5" ${f(TAU, 0.4)}/><circle cx="70" cy="55.25" r="1.3" fill="${OCHRE}" stroke="none"/>` : ''}`)
}

// ---------------------------------------------------------------- vehicles and monsters of data/vehicles.ts

/** Tracked hull seen from above: two tracks and a body (Rhino, Predator). */
function tracks(c: string): string {
  const links = (y: number) => Array.from({ length: 9 }, (_, i) => `<line x1="${18 + i * 8}" y1="${y}" x2="${18 + i * 8}" y2="${y + 9}" opacity="0.5"/>`).join('')
  return `<rect x="14" y="18" width="70" height="11" rx="3" ${f(c, 0.2)}/>${links(19)}<rect x="14" y="71" width="70" height="11" rx="3" ${f(c, 0.2)}/>${links(72)}`
}

function rhino(): string {
  const c = BLUEPRINT_LINE.marines
  return base(c, `${tracks(c)}
    <path d="M18 30 H74 L86 38 V62 L74 70 H18 Z" ${f(c)}/>
    <rect x="26" y="38" width="30" height="24" rx="3" ${f(c, 0.3)}/><line x1="41" y1="38" x2="41" y2="62" opacity="0.6"/>
    <rect x="60" y="44" width="10" height="12" rx="2" ${f(c, 0.4)}/><line x1="70" y1="47" x2="82" y2="47"/><line x1="70" y1="53" x2="82" y2="53"/>`, false)
}

function predator(): string {
  const c = BLUEPRINT_LINE.marines
  return base(c, `${tracks(c)}
    <path d="M18 30 H74 L86 38 V62 L74 70 H18 Z" ${f(c)}/>
    <rect x="40" y="12" width="14" height="10" rx="2" ${f(c, 0.35)}/><line x1="54" y1="17" x2="78" y2="17" stroke-width="3"/>
    <rect x="40" y="78" width="14" height="10" rx="2" ${f(c, 0.35)}/><line x1="54" y1="83" x2="78" y2="83" stroke-width="3"/>
    <circle cx="44" cy="50" r="13" ${f(c, 0.35)}/><line x1="52" y1="46" x2="90" y2="46" stroke-width="3"/><line x1="52" y1="54" x2="90" y2="54" stroke-width="3"/>`, false)
}

function trukk(): string {
  const c = BLUEPRINT_LINE.orks
  return base(c, `
    <circle cx="26" cy="22" r="7" ${f(c, 0.2)}/><circle cx="26" cy="78" r="7" ${f(c, 0.2)}/><circle cx="70" cy="24" r="6" ${f(c, 0.2)}/><circle cx="70" cy="76" r="6" ${f(c, 0.2)}/>
    <path d="M14 30 H64 L82 36 V64 L64 70 H14 Z" ${f(c)}/>
    <path d="M18 36 H52 V64 H18 Z" fill="none" opacity="0.6"/><path d="M22 42 L48 58 M22 58 L48 42" opacity="0.35"/>
    <path d="M82 38 L94 42 L90 50 L94 58 L82 62 Z" ${f(c, 0.45)}/>
    <rect x="56" y="44" width="10" height="12" rx="2" ${f(c, 0.35)}/><line x1="66" y1="47" x2="80" y2="47"/><line x1="66" y1="53" x2="80" y2="53"/>`, false)
}

function battlewagon(): string {
  const c = BLUEPRINT_LINE.orks
  const plates = Array.from({ length: 4 }, (_, i) => `<path d="M${22 + i * 14} 28 l10 0 l-2 6 l-8 0 Z M${22 + i * 14} 72 l10 0 l-2 -6 l-8 0 Z" ${f(c, 0.3)}/>`).join('')
  return base(c, `${tracks(c)}
    <path d="M14 30 H70 L88 40 V60 L70 70 H14 Z" ${f(c)}/>${plates}
    <rect x="24" y="38" width="36" height="24" rx="2" ${f(c, 0.25)}/><path d="M24 50 H60 M42 38 V62" opacity="0.45"/>
    <path d="M88 40 L96 44 L96 56 L88 60" ${f(c, 0.5)}/><circle cx="66" cy="50" r="5" ${f(c, 0.4)}/>`, false)
}

/** A Necron Ark: a long keel with energy ribs, seen from above. */
function ark(cannon: boolean): string {
  const c = BLUEPRINT_LINE.necrons
  const ribs = Array.from({ length: 5 }, (_, i) => `<path d="M${26 + i * 10} 30 Q${30 + i * 10} 50 ${26 + i * 10} 70" fill="none" opacity="0.6"/>`).join('')
  return base(c, `
    <path d="M12 50 L26 26 H70 L88 50 L70 74 H26 Z" ${f(c, 0.18)}/>${ribs}
    <rect x="30" y="16" width="34" height="7" rx="3" ${f(c, 0.3)}/><rect x="30" y="77" width="34" height="7" rx="3" ${f(c, 0.3)}/>
    ${cannon ? `<rect x="34" y="44" width="58" height="12" rx="3" ${f(c, 0.4)}/><circle cx="40" cy="50" r="6" ${f(c, 0.5)}/>` : `<path d="M40 36 H62 V64 H40 Z" ${f(c, 0.3)}/><circle cx="51" cy="50" r="5" fill="#47e08a" fill-opacity="0.6" stroke="none"/>`}`, false)
}

/** An Aeldari grav-tank: a curved hull with a raised spine. */
function gravTank(prism: boolean): string {
  const c = BLUEPRINT_LINE.aeldari
  return base(c, `
    <path d="M10 50 Q14 24 40 22 L74 30 Q92 40 92 50 Q92 60 74 70 L40 78 Q14 76 10 50 Z" ${f(c)}/>
    <path d="M20 34 L8 26 M20 66 L8 74" fill="none" stroke-width="2.6"/>
    <path d="M30 40 Q50 36 70 44 V56 Q50 64 30 60 Z" ${f(c, 0.3)}/>
    ${prism ? `<path d="M44 42 L60 50 L44 58 Z" ${f(c, 0.5)}/><line x1="60" y1="50" x2="94" y2="50" stroke-width="3.2"/>` : `<circle cx="50" cy="50" r="7" ${f(c, 0.4)}/><line x1="56" y1="47" x2="76" y2="47"/><line x1="56" y1="53" x2="76" y2="53"/>`}
    <rect x="74" y="56" width="12" height="5" rx="2" ${f(c, 0.4)}/>`, false)
}

/** A gun beast of the Hive Fleets: carapace plates and a bio-cannon. */
function gunBeast(exocrine: boolean): string {
  const c = BLUEPRINT_LINE.tyranids
  const legs = [26, 42, 58].map((x) => `<path d="M${x} 32 L${x - 6} 16 M${x} 68 L${x - 6} 84" fill="none" stroke-width="2.6"/>`).join('')
  const plates = [28, 40, 52].map((x) => `<path d="M${x} 32 Q${x + 6} 50 ${x} 68" fill="none" opacity="0.55"/>`).join('')
  return base(c, `${legs}
    <ellipse cx="46" cy="50" rx="32" ry="20" ${f(c)}/>${plates}
    <path d="M70 42 Q84 44 88 50 Q84 56 70 58 Z" ${f(c, 0.35)}/>
    ${exocrine ? `<rect x="40" y="43" width="52" height="14" rx="6" ${f(c, 0.45)}/><circle cx="88" cy="50" r="4" fill="none"/>` : `<path d="M58 30 L86 34 L86 40 L58 40 Z M58 60 L86 60 L86 66 L58 70 Z" ${f(c, 0.4)}/>`}`, false)
}

const SVGS: Record<string, string> = {
  hiveTyrant: hiveTyrant(),
  termagant: termagant('fleshborer'),
  termagantShard: termagant('shard'),
  termagantSpike: termagant('spike'),
  termagantWeb: termagant('web'),
  hormagaunt: hormagaunt(),
  tyranidPrime: warrior('devourer', true),
  wingedPrime: wingedPrime(),
  neurothrope: zoanthrope(true),
  zoanthrope: zoanthrope(),
  carnifex: carnifex(),
  barbgaunt: barbgaunt(),
  tyranidWarrior: warrior('devourer'),
  tyranidWarriorVenom: warrior('venom'),
  tyranidWarriorStrangler: warrior('strangler'),
  overlord: overlord(),
  necronWarrior: necronWarrior(),
  royalWarden: immortal(true),
  immortal: immortal(),
  lychguard: lychguard(),
  canoptekWraith: canoptekWraith(),
  skorpekh: skorpekh(),
  scarab: scarabs(),
  farseer: farseer(),
  guardian: guardian(),
  heavyPlatform: heavyPlatform(),
  direAvenger: direAvenger(),
  autarch: autarch(),
  aeldariRanger: aeldariRanger(),
  wraithguard: wraithguard(),
  hawkExarch: swoopingHawk(true),
  swoopingHawk: swoopingHawk(),
  exarch: direAvenger(true),
  windrider: windrider('catapult'),
  windriderLaser: windrider('laser'),
  windriderCannon: windrider('cannon'),
  techDominus: techPriest('dominus'),
  techManipulus: techPriest('manipulus'),
  techEnginseer: techPriest('enginseer'),
  belisariusCawl: cawl(),
  rangerAlpha: skitarii('longRifle', { alpha: true }),
  ranger: skitarii('longRifle'),
  rangerOmnispex: skitarii('longRifle', { omnispex: true }),
  rangerArc: skitarii('arc'),
  rangerCaliver: skitarii('caliver'),
  vanguardAlpha: skitarii('pistol', { alpha: true, vanguard: true }),
  vanguard: skitarii('carbine', { vanguard: true }),
  vanguardArc: skitarii('arc', { vanguard: true }),
  vanguardCaliver: skitarii('caliver', { vanguard: true }),
  breacher: kataphron('breacher'),
  breacherTorsion: kataphron('breacherTorsion'),
  breacherHydraulic: kataphron('breacherHydraulic'),
  destroyer: kataphron('destroyer'),
  destroyerCulverin: kataphron('destroyerCulverin'),
  sicarianPrinceps: sicarian('carbine', true),
  sicarian: sicarian('carbine'),
  sicarianTaser: sicarian('taser'),
  kastelan: kastelan('combustor'),
  kastelanGun: kastelan('guns'),
  // wargear variants reuse the nearest art
  techDominusSerpenta: techPriest('dominus'),
  techDominusRay: techPriest('dominus'),
  techDominusSerpentaRay: techPriest('dominus'),
  techManipulusCannon: techPriest('manipulus'),
  rangerAlphaPistol: skitarii('pistol', { alpha: true }),
  rangerArquebus: skitarii('longRifle'),
  vanguardAlphaCarbine: skitarii('carbine', { alpha: true, vanguard: true }),
  vanguardArquebus: skitarii('longRifle', { vanguard: true }),
  vanguardOmnispex: skitarii('carbine', { omnispex: true, vanguard: true }),
  breacherTorsionHydraulic: kataphron('breacherTorsion'),
  destroyerFlamer: kataphron('destroyer'),
  destroyerCulverinPhosphor: kataphron('destroyerCulverin'),
  kastelanHeavyFists: kastelan('guns'),
  kastelanCombustorBlaster: kastelan('combustor'),
  kastelanCombustorTwin: kastelan('combustor'),
  kastelanHeavyTwin: kastelan('guns'),
  sulphurhoundAlpha: sulphurhound('pistols', true),
  sulphurhound: sulphurhound('pistols'),
  sulphurhoundCarbine: sulphurhound('carbine'),
  ironstrider: ironstrider('autocannon'),
  ironstriderLascannon: ironstrider('lascannon'),
  onager: onager('beamer'),
  onagerMissiles: onager('missiles'),
  onagerNeutron: onager('neutron'),
  onagerPhosphor: onager('phosphor'),
  electroPriest: electroPriest(),
  dunerider: dunerider(),
  shieldCaptain: shieldCaptain(),
  sentinelGuard: sentinelGuard(),
  custodianGuard: custodianGuard(),
  custodianWarden: custodianGuard(true),
  allarus: allarus(),
  venatari: venatari(),
  bladeChampion: bladeChampion(),
  contemptorAchillus: contemptorAchillus(),
  contemptorGalatus: contemptorGalatus(),
  chaosLord: chaosLord(),
  darkApostle: darkApostle(),
  darkDisciple: darkDisciple(),
  masterOfPossession: masterOfPossession(),
  aspiringChampion: aspiringChampion(),
  legionary: legionary('boltgun'),
  legionaryHeavyBolter: legionary('heavyBolter'),
  legionaryMelta: legionary('melta'),
  chosen: chosen(),
  cultist: cultist(),
  possessed: possessed(),
  chaosTerminator: chaosTerminator(),
  havocChampion: havocChampion(),
  havocAutocannon: legionary('autocannon'),
  havocLascannon: legionary('lascannon'),
  helbrute: helbrute(),
  forgefiend: forgefiend(),
  chaosRhino: chaosRhino(),
  commanderEnforcer: battlesuit('burst', 'plasma', { commander: true, heavy: true }),
  commanderColdstar: battlesuit('burst', 'missiles', { commander: true, coldstar: true }),
  cadreFireblade: cadreFireblade(),
  ethereal: ethereal(),
  strikeShasui: fireWarrior('pulseRifle', { spike: true }),
  fireWarrior: fireWarrior('pulseRifle'),
  breacherShasui: fireWarrior('blaster', { spike: true, breacher: true }),
  breacherWarrior: fireWarrior('blaster', { breacher: true }),
  pathfinderShasui: fireWarrior('carbine', { spike: true, pathfinder: true }),
  pathfinder: fireWarrior('carbine', { pathfinder: true }),
  pathfinderRail: fireWarrior('rail', { pathfinder: true }),
  pathfinderIon: fireWarrior('ion', { pathfinder: true }),
  stealthShasvre: stealthSuit('burst', true),
  stealthSuit: stealthSuit('burst'),
  stealthFusion: stealthSuit('fusion'),
  fireknife: battlesuit('plasma', 'missiles'),
  starscythe: battlesuit('burst', 'flamer'),
  sunforge: battlesuit('fusion', 'fusion'),
  broadside: broadside(),
  longQuill: kroot(true),
  krootCarnivore: kroot(),
  hammerhead: hammerhead(),
  devilfish: devilfish(),
  ghostkeel: ghostkeel(),
  riptide: riptide(),
  rhino: rhino(),
  predatorAnnihilator: predator(),
  trukk: trukk(),
  battlewagon: battlewagon(),
  ghostArk: ark(false),
  doomsdayArk: ark(true),
  waveSerpent: gravTank(false),
  firePrism: gravTank(true),
  exocrine: gunBeast(true),
  tyrannofex: gunBeast(false),
  lieutenant: marine('swordPistol', { officer: true }),
  captain: marine('bolterSword', { officer: true }),
  hellblasterSergeant: marine('plasma', { sergeant: true }),
  hellblaster: marine('plasma'),
  infernusSergeant: marine('pyre', { sergeant: true }),
  infernusMarine: marine('pyre'),
  bladeguardSergeant: marine('swordShield', { sergeant: true }),
  bladeguardVeteran: marine('swordShield'),
  intercessorSergeant: marine('rifle', { sergeant: true }),
  intercessor: marine('rifle'),
  intercessorGL: marine('rifleGL'),
  assaultSergeant: marine('chainPistol', { sergeant: true }),
  assaultIntercessor: marine('chainPistol'),
  redemptor: redemptor(),
  deffDread: deffDread(),
  nob: ork('bigChoppa', { nob: true }),
  boy: ork('sluggaChoppa'),
  boyBigShoota: ork('bigShoota'),
  boyRokkit: ork('rokkit'),
  warboss: ork('kustomChoppa', { boss: true }),
  nobzNob: ork('krumpa', { nob: true }),
  gretchin: gretchin(),
  kommandoNob: ork('bigChoppa', { nob: true, kommando: true }),
  kommando: ork('sluggaChoppa', { kommando: true }),
}

export const svgDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

/** Built-in blueprint token for a model profile, if one exists. */
export const portraitFor = (profileId: string): string | undefined => {
  // a wargear variant borrows the art of the profile it is built from
  const id = SVGS[profileId] ? profileId : VARIANT_FROM[profileId]
  return id && SVGS[id] ? svgDataUrl(SVGS[id]) : undefined
}

/** Every profile with a built-in token: its own art, or (wargear variants) the art of the profile it is built from. */
export const PORTRAIT_PROFILES = [...Object.keys(SVGS), ...Object.keys(VARIANT_FROM).filter((id) => !SVGS[id] && SVGS[VARIANT_FROM[id]])]
