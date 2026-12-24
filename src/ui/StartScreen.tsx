import { useState } from 'react'
import { CUSTODES_PUZZLES } from './puzzles'
import { MECHANICUS_PUZZLES } from './puzzlesMechanicus'
import { openOnlineMenu } from '../multiplayer/session'
import { FACTION_STYLE, tokenImageFor } from '../assets/manifest'
import { FACTION_NAME } from '../game/data/datasheets'
import { armyPoints, fmtPoints, POINTS_SOURCE, unitCost } from '../game/data/points'
import { deserialize, readStorage } from '../game/persistence'
import { SCENARIOS, takesLists } from '../game/scenarios/scenarios'
import { PRIMARY, PRIMARY_IDS } from '../game/rules/missions'
import { FIXED_IDS, SECONDARY } from '../game/rules/secondaries'
import { FACTIONS, type PlayerId, type SecondaryId, type UnitState } from '../game/types'
import { AUTOSAVE_KEY, MANUAL_KEY, useStore, type Settings } from '../store'
import { LAYOUT_IDS, LAYOUT_NAME, MAP_IDS, MAPS, PATROL_LAYOUT_NAME } from '../game/scenarios/strikeForce'
import { armyUnits, battleListProblems } from './armyUnits'
import { ArmyBuilder } from './ArmyBuilder'
import { LegalDialog } from './LegalDialog'
import { LEARNING_STYLE, learningStyleOf, plain, type LearningStyle } from './help'
import { LOCALES, LOCALE_NAMES, locale, setLocale, tr, type Locale } from '../i18n/index'
import { WikiScreen } from './wiki/WikiScreen'
import { KATAHS } from './wiki/katahs'
import { COMMAND } from './wiki/command'
import { STRATAGEMS_WIKI } from './wiki/stratagems'
import { CHARACTERS } from './wiki/characters'
import { MECH_DOCTRINES } from './wiki/mechanicus/doctrines'
import { MECH_STRATAGEMS } from './wiki/mechanicus/stratagems'
import { MECH_CHARACTERS } from './wiki/mechanicus/characters'

const WIKIS = [
  { title: tr('Custodes wiki'), about: tr('Ka’tahs, Command Points, Stratagems and characters, with quizzes'), sections: [COMMAND, KATAHS, STRATAGEMS_WIKI, CHARACTERS] },
  { title: tr('Mechanicus wiki'), about: tr('Imperatives, Command Points, Stratagems and characters, with quizzes'), sections: [MECH_DOCTRINES, MECH_STRATAGEMS, MECH_CHARACTERS] },
]

/** A name with the official English one beside it; English shows the name alone. */
const withEn = ({ name, nameEn }: { name: string; nameEn: string }) => (name === nameEn ? name : `${name} (${nameEn})`)

/** Lists the army of `faction`: unit, model count and cost (its army list, or the scenario's training roster). */
function ArmyList({ faction, army }: { faction: PlayerId; army: UnitState[] }) {
  const total = army.reduce((n, u) => n + u.models.length, 0)
  return (
    <ul className="mt-1 space-y-0.5 text-[11px] text-stone-300" aria-label={tr('Roster: {item}', { item: FACTION_NAME[faction] })}>
      {army.map((u) => {
        const cost = unitCost(army, u)
        return (
          <li key={u.id}>
            {u.name} <span className="text-stone-400">× {u.models.length}</span>{' '}
            <span className="text-stone-500" title={cost.exact ? undefined : tr('This unit size is not in the Munitorum Field Manual — the cost was recalculated per model')}>
              · {fmtPoints(cost)}
            </span>
          </li>
        )
      })}
      <li className="text-stone-400">{tr('Total models: {total}', { total })}</li>
      <li className="font-semibold text-amber-200">{tr('Army cost: {fmtPoints}', { fmtPoints: fmtPoints(armyPoints(army)) })}</li>
    </ul>
  )
}

/** Compares the two armies' points so a lopsided pairing is visible before the battle. */
function PointsMatchup({ settings }: { settings: Settings }) {
  const { human, opponent } = settings
  const a = armyPoints(armyUnits(settings, human))
  const b = armyPoints(armyUnits(settings, opponent))
  const ratio = Math.max(a.points, b.points) / Math.max(1, Math.min(a.points, b.points))
  const lopsided = ratio >= 1.25
  return (
    <p className={`mt-3 rounded p-2 text-xs ${lopsided ? 'bg-amber-950 text-amber-200' : 'bg-stone-900 text-stone-300'}`} aria-label={tr('Army points balance')}>
      {FACTION_NAME[human]}: <b>{fmtPoints(a)}</b> {tr('vs {item}:', { item: FACTION_NAME[opponent] })} <b>{fmtPoints(b)}</b>
      {lopsided && <> {tr('— about {toFixed}× advantage, the battle will be uneven.', { toFixed: ratio.toFixed(1) })}</>}
      <span className="block text-[10px] text-stone-500">
        {tr('Approximate, per {name} from {updated}. “≈” — the unit size is not from the handbook, the cost was recalculated per model.', { name: POINTS_SOURCE.name, updated: POINTS_SOURCE.updated })}
      </span>
    </p>
  )
}

export function LearningStylePicker() {
  const st = useStore()
  const cur = learningStyleOf(st.settings)
  return (
    <fieldset className="mt-3">
      <legend className="text-sm">{tr('Learning style')}</legend>
      <div className="mt-1 grid gap-1 sm:grid-cols-2">
        {(Object.keys(LEARNING_STYLE) as LearningStyle[]).map((k) => (
          <label key={k} className={`cursor-pointer rounded border p-2 text-xs ${cur === k ? 'border-yellow-400 bg-stone-700' : 'border-stone-600'}`}>
            <input type="radio" name="learning-style" className="mr-1" checked={cur === k} onChange={() => st.setSettings(LEARNING_STYLE[k].settings)} />
            <b>{LEARNING_STYLE[k].label}</b>
            <span className="block text-stone-400">{LEARNING_STYLE[k].hint}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Step 1: who plays. */
function ArmyStep() {
  const st = useStore()
  const { human, opponent } = st.settings
  return (
    <>
      <h2 className="font-semibold">{tr('Your army')}</h2>
      <div className="mt-3 grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FACTIONS.map((p) => {
          const army = armyUnits(st.settings, p)
          const faces = [...new Set(army.flatMap((u) => u.models.map((m) => m.profileId)))].slice(0, 4)
          return (
            <div
              key={p}
              className={`overflow-hidden rounded-xl border-2 transition-colors ${human === p ? 'border-yellow-400 shadow-lg shadow-yellow-600/20' : 'border-stone-600 hover:border-stone-500'}`}
              style={{ background: `linear-gradient(160deg, ${FACTION_STYLE[p].primary}80, ${FACTION_STYLE[p].primary}1f)` }}
            >
              <button onClick={() => st.setSettings({ human: p })} aria-pressed={human === p} className="flex w-full cursor-pointer flex-col items-start p-3 text-left">
                <div className="mb-3 flex -space-x-3">
                  {faces.map((id) => (
                    <img key={id} src={tokenImageFor(id, st.customTokens)} alt="" className="h-11 w-11 rounded-full border-2 border-stone-900" />
                  ))}
                </div>
                <div className="font-semibold">{FACTION_NAME[p]}</div>
                <div className="text-xs text-stone-300" aria-hidden>{fmtPoints(armyPoints(army))}</div>
              </button>
              <details className="border-t border-white/10 px-3 py-1.5">
                <summary className="cursor-pointer text-xs text-stone-300">{tr('Army rosters')}</summary>
                <ArmyList faction={p} army={army} />
              </details>
            </div>
          )
        })}
      </div>
      <label className="mt-4 block text-sm sm:max-w-sm">{tr('Opponent (computer-controlled)')}
        <select className="input" value={opponent} onChange={(e) => st.setSettings({ opponent: e.target.value as PlayerId })}>
          {FACTIONS.filter((f) => f !== human).map((f) => <option key={f} value={f}>{tr('{item} (AI)', { item: FACTION_NAME[f] })}</option>)}
        </select>
      </label>
      <PointsMatchup settings={st.settings} />
    </>
  )
}

/** Step 2: the scenario and what it asks for. */
function BattleStep() {
  const st = useStore()
  const { human, opponent, scenarioId } = st.settings
  const both = (s: (typeof SCENARIOS)[number]) => s.factions.includes(human) && s.factions.includes(opponent)
  const lists = [st.settings.armies?.[human], st.settings.armies?.[opponent]]
  const playable = (s: (typeof SCENARIOS)[number]) => both(s) && takesLists(s, lists)
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">{tr('Scenario')}
          <select className="input" value={scenarioId} onChange={(e) => st.setSettings({ scenarioId: e.target.value })}>
            {SCENARIOS.map((s) => (
              <option key={s.id} value={s.id} disabled={!playable(s)}>
                {s.name}{!both(s) ? tr(' — no armies for this pair') : playable(s) ? '' : s.customArmies ? tr(' — rosters over {maxPoints} points need a bigger board', { maxPoints: s.maxPoints ?? 0 }) : tr(' — own rosters only in “Combat Patrol”')}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">{tr('AI level')}
          <select className="input" value={st.settings.aiLevel} onChange={(e) => st.setSettings({ aiLevel: e.target.value as never })}>
            <option value="beginner">{tr('Beginner — simple priorities')}</option>
            <option value="standard">{tr('Standard — tactical evaluation')}</option>
          </select>
        </label>
        {scenarioId === 'combat-patrol' && (
          <label className="text-sm">{tr('Cover layout')}
            <select className="input" value={st.settings.layoutId ?? 'A'} onChange={(e) => st.setSettings({ layoutId: e.target.value })}>
              {LAYOUT_IDS.map((id) => <option key={id} value={id}>{id} — {PATROL_LAYOUT_NAME[id]}</option>)}
              <option value="random">{tr('Random|f')}</option>
            </select>
          </label>
        )}
        {scenarioId === 'strike-force' && (
          <>
            <label className="text-sm">{tr('Deployment map')}
              <select className="input" value={st.settings.mapId ?? 'random'} onChange={(e) => st.setSettings({ mapId: e.target.value })}>
                <option value="random">{tr('Random (as drawn from the deck)')}</option>
                {MAP_IDS.map((id) => <option key={id} value={id}>{withEn(MAPS[id])}</option>)}
              </select>
            </label>
            <label className="text-sm">{tr('Cover layout')}
              <select className="input" value={st.settings.layoutId ?? 'random'} onChange={(e) => st.setSettings({ layoutId: e.target.value })}>
                <option value="random">{tr('Random|f')}</option>
                {LAYOUT_IDS.map((id) => <option key={id} value={id}>{id} — {LAYOUT_NAME[id]}</option>)}
              </select>
            </label>
            <label className="text-sm">{tr('Primary mission (one for both)')}
              <select className="input" value={st.settings.primary ?? 'random'} onChange={(e) => st.setSettings({ primary: e.target.value })}>
                <option value="random">{tr('Random (D6 roll, as in Mirrored World)')}</option>
                {PRIMARY_IDS.map((id) => <option key={id} value={id}>{withEn(PRIMARY[id])}</option>)}
                <option value="training">{tr('Training score — 5 VP per objective from round 2')}</option>
              </select>
            </label>
            <label className="text-sm">{tr('Secondary missions (yours; the AI plays Tactical)')}
              <select className="input" value={st.settings.secondary ?? 'tactical'} onChange={(e) => st.setSettings({ secondary: e.target.value as never })}>
                <option value="tactical">{tr('Tactical — two cards from the deck each turn')}</option>
                <option value="fixed">{tr('Fixed — two cards for the whole battle')}</option>
                <option value="none">{tr('No secondaries (for both)')}</option>
              </select>
            </label>
            {st.settings.secondary === 'fixed' && [0, 1].map((i) => {
              const cards = st.settings.fixedCards ?? ['assassination', 'bringItDown']
              return (
                <label key={i} className="text-sm">{tr('Fixed card {n}', { n: i + 1 })}
                  <select className="input" value={cards[i]} onChange={(e) => { const next = [...cards]; next[i] = e.target.value as SecondaryId; st.setSettings({ fixedCards: next }) }}>
                    {FIXED_IDS.filter((id) => id === cards[i] || id !== cards[1 - i]).map((id) => <option key={id} value={id}>{withEn(SECONDARY[id])} — {SECONDARY[id].fixedText}</option>)}
                  </select>
                </label>
              )
            })}
          </>
        )}
      </div>
      <p className="mt-3 rounded bg-stone-900 p-2 text-xs text-stone-300">
        {scenario?.description}
        <br />
        <span className="text-amber-300">{scenario?.victory}</span>
      </p>
    </>
  )
}

/** Step 3: own army lists (optional). */
function RosterStep() {
  const { human, opponent } = useStore((s) => s.settings)
  return (
    <>
      <h2 className="font-semibold">{tr('Army rosters')}</h2>
      <p className="mt-1 text-xs text-stone-400">{tr('Optional: skip it to use the standard rosters.')}</p>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <ArmyBuilder faction={human} role={tr('Your army')} />
        <ArmyBuilder faction={opponent} role={tr('Opponent (AI)')} />
      </div>
    </>
  )
}

/** Step 4: what you are about to play, and how much the game explains. */
function ReadyStep() {
  const st = useStore()
  const { human, opponent, scenarioId } = st.settings
  const scenario = SCENARIOS.find((s) => s.id === scenarioId)
  return (
    <>
      <p className="rounded bg-stone-900 p-3 text-sm">
        <b>{FACTION_NAME[human]}</b> ⚔ <b>{FACTION_NAME[opponent]}</b>
        <span className="block text-xs text-stone-400">{scenario?.name} · {st.settings.aiLevel === 'beginner' ? tr('Beginner — simple priorities') : tr('Standard — tactical evaluation')}</span>
      </p>
      <LearningStylePicker />
    </>
  )
}

const STEPS = [
  { label: () => tr('Your army'), body: <ArmyStep /> },
  { label: () => tr('Scenario'), body: <BattleStep /> },
  { label: () => tr('Army rosters'), body: <RosterStep /> },
  { label: () => tr('Ready to start'), body: <ReadyStep /> },
]

/** The pairing "Quick start" would launch, drawn as a table: both armies' tokens facing each other over an objective. */
function TablePreview() {
  const st = useStore()
  const side = (p: PlayerId, mirrored: boolean) => (
    <div className={`flex flex-1 flex-col gap-3 ${mirrored ? 'items-end text-right' : 'items-start'}`}>
      <span className="font-display text-lg uppercase" style={{ color: FACTION_STYLE[p].secondary }}>{FACTION_NAME[p]}</span>
      {/* a deployment zone: one token per model, two ranks deep, every other one staggered */}
      <div className={`grid flex-1 grid-flow-row-dense grid-cols-[repeat(2,3.5rem)] content-center gap-3 ${mirrored ? '[direction:rtl]' : ''}`}>
        {armyUnits(st.settings, p).flatMap((u) => u.models).slice(0, 12).map((m, i) => (
          <img key={m.id} src={tokenImageFor(m.profileId, st.customTokens)} alt="" className={`h-14 w-14 rounded-full ${i % 2 ? 'translate-y-6' : ''}`} />
        ))}
      </div>
    </div>
  )
  return (
    <div className="table-grid relative hidden min-h-[30rem] gap-4 border border-stone-600 p-5 lg:flex" aria-hidden>
      <div className="absolute top-1/2 left-1/2 grid h-44 w-44 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-dashed border-yellow-500/50">
        <div className="h-9 w-9 rounded-full border-2 border-yellow-500" />
      </div>
      {side(st.settings.human, false)}
      {side(st.settings.opponent, true)}
    </div>
  )
}

/** The main menu: a short home, then "New battle" walks through army → scenario → rosters → start. */
export function StartScreen() {
  const st = useStore()
  const [step, setStep] = useState(-1) // -1 = home
  const [legalOpen, setLegalOpen] = useState(false)
  const [wiki, setWiki] = useState<(typeof WIKIS)[number] | null>(null)
  const auto = deserialize(readStorage(AUTOSAVE_KEY))
  const manual = deserialize(readStorage(MANUAL_KEY))
  const listIssues = battleListProblems(st.settings)
  const last = step === STEPS.length - 1
  const canContinue = auto.ok && !auto.file.state.winner
  return (
    <div className="min-h-full px-4 text-stone-100">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col py-6">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-5xl leading-none uppercase sm:text-6xl">{tr('Tabletop Trainer')}</h1>
            <p className="mt-1 max-w-xl text-sm text-stone-400">
              {tr('A training simulator for the Warhammer 40,000 rules (11th edition). An unofficial hobby project.')}
            </p>
          </div>
          <label className="flex shrink-0 items-center gap-2 text-sm text-stone-400">
            <span className="sr-only sm:not-sr-only">{tr('Language')}</span>
            <select className="input !mt-0 !w-auto" value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
              {LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAMES[l]}</option>)}
            </select>
          </label>
        </header>

        <main className="mt-10 flex-1">
          {wiki ? <WikiScreen title={wiki.title} sections={wiki.sections} onClose={() => setWiki(null)} /> : step < 0 ? (
            <div className="grid gap-10 lg:grid-cols-[minmax(0,26rem)_1fr]">
              <div>
                <nav className="flex flex-col">
                  {canContinue && (
                    <button className="menu-row text-yellow-400" onClick={() => st.load(AUTOSAVE_KEY)}>
                      <span className="!text-xl">{plain(tr('▶ Continue the battle (round {round}, {toLocaleString})', { round: auto.file.state.round, toLocaleString: new Date(auto.file.savedAt).toLocaleString(locale) }))}</span>
                    </button>
                  )}
                  <button className="menu-row" onClick={() => setStep(0)}>
                    <span>{tr('New battle')}</span>
                  </button>
                  <button className="menu-row" disabled={listIssues.length > 0} title={listIssues[0] ?? ''} onClick={() => st.newGame()}>
                    <span>{tr('Quick start')}</span>
                    <small aria-hidden>{plain(tr('— straight into battle, units at standard positions.'))}</small>
                  </button>
                  <button className="menu-row" onClick={() => openOnlineMenu()}>
                    <span>{plain(tr('🌐 Play online together'))}</span>
                  </button>
                  <button className="menu-row" disabled={!manual.ok} onClick={() => st.load(MANUAL_KEY)} title={manual.ok ? '' : manual.reason}>
                    <span>{tr('Load a save')}</span>
                  </button>
                  {WIKIS.map((w) => (
                    <button key={w.title} className="menu-row" onClick={() => setWiki(w)}>
                      <span>{w.title}</span>
                      <small>{w.about}</small>
                    </button>
                  ))}
                </nav>
                {[{ title: tr('🧩 Situations: Custodes against Necrons'), list: CUSTODES_PUZZLES }, { title: tr('🧩 Situations: Mechanicus against Space Marines'), list: MECHANICUS_PUZZLES }].map((g, i) => (
                <section key={g.title}>
                <h2 className={`${i ? 'mt-6' : 'mt-10'} mb-2 text-xs tracking-widest text-stone-500 uppercase`}>{plain(g.title)}</h2>
                <ol className="list-decimal pl-5 text-sm marker:text-stone-500">
                  {g.list.map((p) => <li key={p.id}><button className="cursor-pointer py-1 text-left text-stone-300 hover:text-yellow-400" onClick={() => st.startPuzzle(p.id)}>{p.title}</button></li>)}
                </ol>
                </section>
                ))}
              </div>
              <TablePreview />
            </div>
          ) : (
            <>
              <ol className="grid grid-cols-4 gap-2 text-xs" aria-label={tr('New battle')}>
                {STEPS.map((s, i) => (
                  <li key={i}>
                    <button className={`w-full cursor-pointer border-t-4 pt-2 text-left ${i === step ? 'border-yellow-400 font-semibold' : i < step ? 'border-yellow-600/50 text-stone-300' : 'border-stone-600 text-stone-400'}`} aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}>
                      {i + 1}. {s.label()}
                    </button>
                  </li>
                ))}
              </ol>
              <div className="mt-6">{STEPS[step].body}</div>
              {/* sticky: the next step stays one click away however long the step is */}
              <div className="sticky bottom-0 z-[1] mt-6 border-t border-stone-700 bg-stone-900/90 py-3 backdrop-blur">
                {last && listIssues.length > 0 && <p className="mb-2 text-sm text-rose-300">{tr('Fix the army roster to start: {item}', { item: listIssues[0] })}</p>}
                <div className="flex gap-2">
                  <button className="btn" onClick={() => setStep(step - 1)}>{step === 0 ? tr('Main menu') : tr('◀ Back')}</button>
                  {last
                    ? <button className="btn btn-primary flex-1" disabled={listIssues.length > 0} title={listIssues[0] ?? ''} onClick={() => st.startDeployment()}>{tr('Start a new battle')}</button>
                    : <button className="btn btn-primary flex-1" onClick={() => setStep(step + 1)}>{tr('Next ▶')}</button>}
                </div>
                {last && <p className="mt-2 text-xs text-stone-400">{tr('First you will place your army in your zone, then round 1 begins. ')}</p>}
              </div>
            </>
          )}
          {st.message && <p className="mt-2 text-sm text-rose-300">{st.message.text}</p>}
        </main>

        <footer className="mt-8 border-t border-stone-700 pt-3 text-[11px] text-stone-500">
          {tr('Unofficial fan project, not affiliated with Games Workshop.')}{' '}
          <button className="cursor-pointer underline" onClick={() => setLegalOpen(true)}>{tr('About & legal')}</button>
        </footer>
      </div>
      {legalOpen && <LegalDialog onClose={() => setLegalOpen(false)} />}
    </div>
  )
}
