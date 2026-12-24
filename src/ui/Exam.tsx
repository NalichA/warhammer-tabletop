import { useState } from 'react'
import { useStore } from '../store'
import { tr } from '../i18n/index'
import { EXAM_OPTIONS, NO_ROLL, rollLabel, type ExamKind, type ExamQuestion } from './examQuestions'
import { phaseChecklist, type CheckItem } from './phaseChecklist'
import type { DiceAsk } from '../game/dice/manual'
import type { Puzzle, PuzzleQuestion } from './puzzleKit'
import { PUZZLES, puzzleById } from './puzzles'
import { PHASE_NAME } from '../game/engine'

/** Tabletop mode: before the dice, the player names the roll each step needs; every answer is checked and explained. */
export function ExamPanel() {
  const quiz = useStore((s) => s.quiz)
  return quiz ? <ExamInner key={JSON.stringify(quiz.cmd)} questions={quiz.questions} known={quiz.known ?? []} notes={quiz.notes ?? []} defending={!!quiz.ai} /> : null
}

/** The buttons of a question: its own choices, or the rolls of its kind. */
const optionsOf = (q: ExamQuestion) => q.choices ?? EXAM_OPTIONS[q.kind].map((v) => ({ value: v, label: rollLabel(v, q.kind) }))

/** What a known question was about, in one word: "to hit 4+". */
const KIND_LABEL: Partial<Record<ExamKind, string>> = { hit: tr('to hit'), wound: tr('to wound'), save: tr('save|exam'), damage: tr('damage|exam') }
const answerOf = (q: ExamQuestion) => optionsOf(q).find((o) => o.value === q.answer)?.label ?? ''

/** The questions left out: their answers in a line, the full wording when opened. */
function KnownAnswers({ known }: { known: ExamQuestion[] }) {
  const forget = useStore((s) => s.forgetExam)
  return (
    <details className="mt-2 rounded border border-emerald-900 p-2 text-xs text-stone-300">
      <summary className="cursor-pointer">{tr('✓ You know this already: {list}', { list: [...new Set(known.map((q) => (q.kind === 'save' && q.answer === NO_ROLL ? answerOf(q) : `${KIND_LABEL[q.kind]} ${answerOf(q)}`)))].join(' · ') })}</summary>
      <ul className="mt-2 flex flex-col gap-1">
        {known.map((q) => <li key={q.key}>{q.ask} <b className="text-emerald-300">{answerOf(q)}</b></li>)}
      </ul>
      <p className="mt-2 text-stone-400">{tr('Three right answers in a row and a question is no longer asked. It comes back once in a while, and after a mistake.')}</p>
      <button className="btn mt-1 px-2 py-0.5 text-xs" onClick={forget}>{tr('Ask everything again')}</button>
    </details>
  )
}

function ExamInner({ questions, known, notes, defending }: { questions: ExamQuestion[]; known: ExamQuestion[]; notes: string[]; defending: boolean }) {
  const resolve = useStore((s) => s.resolveQuiz)
  const answer = useStore((s) => s.answerExam)
  const [picked, setPicked] = useState<Record<string, number>>({})
  const done = questions.every((q) => q.key in picked)
  const pick = (q: ExamQuestion, v: number) => {
    if (q.key in picked) return
    setPicked({ ...picked, [q.key]: v })
    answer(v === q.answer, q.key)
  }
  return (
    <section className="absolute bottom-16 left-1/2 z-[3] max-h-[70%] w-[min(94%,600px)] -translate-x-1/2 overflow-y-auto rounded-lg border border-sky-500 bg-stone-950/95 p-3 text-sm shadow-2xl" aria-label={tr('Exam before the roll')} role="region">
      <div className="font-semibold text-sky-300">{defending ? tr('⚠ The opponent attacks your unit. At the table you roll the saves yourself: what do you need?') : !questions.length ? tr('🎓 You know these numbers: check them and roll') : tr('🎓 Before the roll: name what you need, as at the table')}</div>
      {notes.map((n) => <p key={n} className="mt-1 rounded border border-amber-600 bg-amber-950/60 p-2 text-xs text-amber-200">🎓 {n}</p>)}
      <ol className="mt-2 flex flex-col gap-2">
        {questions.map((q) => {
          const got = picked[q.key]
          const answered = got !== undefined
          return (
            <li key={q.key} className="rounded border border-stone-700 p-2">
              <p>{q.ask}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {optionsOf(q).map(({ value: v, label }) => (
                  <button
                    key={v}
                    className={`btn px-2 py-0.5 text-xs ${answered && v === q.answer ? 'border-emerald-400 bg-emerald-800' : answered && v === got ? 'border-rose-400 bg-rose-900' : ''}`}
                    disabled={answered}
                    aria-pressed={got === v}
                    onClick={() => pick(q, v)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {answered && (
                <p className={`mt-1 text-xs ${got === q.answer ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {got === q.answer ? tr('✓ Right.') : tr('✗ Not quite: you need {answer}.', { answer: answerOf(q) })} <span className="text-stone-300">{q.why}</span>
                </p>
              )}
            </li>
          )
        })}
      </ol>
      {known.length > 0 && <KnownAnswers known={known} />}
      <div className="mt-3 flex items-center gap-2">
        <button className="btn btn-primary" disabled={!done} onClick={() => resolve(true, picked)} autoFocus>{tr('🎲 Roll the dice')}</button>
        {!defending && <button className="btn" onClick={() => resolve(false)}>{tr('✕ Another target')}</button>}
        {!done && <span className="text-xs text-stone-400">{tr('Answer every question to roll.')}</span>}
      </div>
    </section>
  )
}

/** Tabletop mode: why the action was not allowed (or what was risky about it), the rule and how to check it at the table. */
export function TeacherCard() {
  const teach = useStore((s) => s.teach)
  const close = useStore((s) => s.closeTeach)
  if (!teach) return null
  const [first, ...rest] = teach.lines
  return (
    <section className={`absolute bottom-16 left-1/2 z-[3] max-h-[60%] w-[min(94%,560px)] -translate-x-1/2 overflow-y-auto rounded-lg border bg-stone-950/95 p-3 text-sm shadow-2xl ${teach.kind === 'error' ? 'border-rose-500' : 'border-amber-500'}`} aria-label={tr('Teacher')} role="alert">
      <div className={`font-semibold ${teach.kind === 'error' ? 'text-rose-300' : 'text-amber-300'}`}>{teach.kind === 'error' ? tr('✋ At the table this would not be allowed') : tr('🎓 Teacher’s note: this was risky')}</div>
      <p className="mt-1">{first}</p>
      {teach.kind === 'error' ? (
        <>
          {rest[0] && <p className="mt-2 text-xs text-stone-300"><b>{tr('The rule:')}</b> {rest[0]}</p>}
          {rest[1] && <p className="mt-1 text-xs text-sky-200">📏 {rest[1]}</p>}
        </>
      ) : (
        rest.map((l) => <p key={l} className="mt-1 text-xs text-stone-300">{l}</p>)
      )}
      <button className="btn btn-primary mt-3" onClick={close} autoFocus>{tr('Got it')}</button>
    </section>
  )
}

/** Tabletop mode: at the start of each of the player's phases, tick what has to be done now; then the teacher checks. */
export function PhaseChecklist() {
  const game = useStore((s) => s.game)
  const settings = useStore((s) => s.settings)
  const gameId = useStore((s) => s.match?.gameId ?? '')
  const seen = useStore((s) => s.checkSeen)
  const busy = useStore((s) => !!(s.quiz || s.teach || s.deploying || s.shared || s.puzzle || s.diceAsk))
  if (!game || !settings.tabletop || busy || game.winner || game.activePlayer !== settings.human) return null
  const turn = `${gameId}:${game.round}:${game.activePlayer}:`
  const key = turn + game.phase
  if (seen.includes(key)) return null
  // the Command phase passed without a stop: its steps come with the first checklist of the turn
  const withCommand = !seen.some((k) => k.startsWith(turn))
  return <ChecklistInner key={key} id={key} items={phaseChecklist(game, settings.human, game.phase, withCommand)} phase={PHASE_NAME[game.phase]} />
}

function ChecklistInner({ id, items, phase }: { id: string; items: CheckItem[]; phase: string }) {
  const close = useStore((s) => s.closeChecklist)
  const [ticked, setTicked] = useState<Record<string, boolean>>({})
  const [checked, setChecked] = useState(false)
  const right = items.every((x) => !!ticked[x.id] === x.due)
  return (
    <section className="absolute left-1/2 top-12 z-[3] max-h-[70%] w-[min(94%,560px)] -translate-x-1/2 overflow-y-auto rounded-lg border border-violet-500 bg-stone-950/95 p-3 text-sm shadow-2xl" aria-label={tr('Phase checklist')} role="region">
      <div className="font-semibold text-violet-300">{tr('📋 {phase}: what do you do now? Tick every step of this phase.', { phase })}</div>
      <ul className="mt-2 flex flex-col gap-1">
        {items.map((x) => {
          const ok = !!ticked[x.id] === x.due
          return (
            <li key={x.id} className={`rounded border p-2 ${checked ? (ok ? 'border-emerald-600' : 'border-rose-500') : 'border-stone-700'}`}>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" disabled={checked} checked={!!ticked[x.id]} onChange={(e) => setTicked({ ...ticked, [x.id]: e.target.checked })} />
                <span>{x.text}</span>
              </label>
              {checked && <p className={`mt-1 text-xs ${ok ? 'text-emerald-300' : 'text-rose-300'}`}>{x.due ? tr('✓ This phase.') : tr('✗ Not this phase.')} <span className="text-stone-300">{x.why}</span></p>}
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex items-center gap-2">
        {!checked ? (
          <button className="btn btn-primary" onClick={() => setChecked(true)} autoFocus>{tr('Check')}</button>
        ) : (
          <>
            <span className={right ? 'text-emerald-300' : 'text-rose-300'}>{right ? tr('All right.') : tr('Some steps were missed or out of place: read why above.')}</span>
            <button className="btn btn-primary ml-auto" onClick={() => close(id, right)} autoFocus>{tr('Got it')}</button>
          </>
        )}
      </div>
    </section>
  )
}

/** What each kind of die is for, said to the player. */
function diceTitle(a: DiceAsk): string {
  const n = a.count
  const need = a.hint.need ?? ''
  if (a.hint.reroll) return tr('Re-roll: pick up {n} dice and roll them again (need {need}).', { n, need })
  switch (a.hint.kind) {
    case 'hit': return tr('Hit rolls: roll {n} dice, you need {need}. Set the misses aside.', { n, need })
    case 'wound': return tr('Wound rolls: roll {n} dice for the hits, you need {need}.', { n, need })
    case 'save': return tr('Your unit is hit: roll {n} saves, you need {need}.', { n, need })
    case 'fnp': return tr('Feel No Pain: roll {n} dice, one per wound, you need {need}.', { n, need })
    case 'damage': return need === 'D3' ? tr('Damage D3: roll {n} dice; 1–2 is 1, 3–4 is 2, 5–6 is 3.', { n }) : tr('Damage {need}: roll {n} dice.', { n, need })
    case 'attacks': return tr('Random attacks {need}: roll {n} dice.', { n, need })
    case 'charge': return tr('Charge: roll 2D6 — the sum is how far the unit may go.')
    case 'advance': return tr('Advance: roll a D6 and add it to the Move.')
  }
}

/** Tabletop mode with own dice: the player rolls real dice and enters how many of each face came up. */
export function DicePanel() {
  const d = useStore((s) => s.diceAsk)
  return d ? <DiceInner key={`${d.ask.key}:${Object.values(d.queues).flat().length}`} ask={d.ask} ai={!!d.ai} /> : null
}

function DiceInner({ ask, ai }: { ask: DiceAsk; ai: boolean }) {
  const enter = useStore((s) => s.enterDice)
  const drop = useStore((s) => s.dropDice)
  const [faces, setFaces] = useState([0, 0, 0, 0, 0, 0])
  const sum = faces.reduce((a, b) => a + b, 0)
  const bump = (i: number, by: number) => setFaces(faces.map((x, k) => (k === i ? Math.max(0, x + by) : x)))
  // the dice in a fixed order, 6s first: inside one handful the order does not matter
  const values = faces.flatMap((x, i) => Array<number>(x).fill(i + 1)).reverse()
  return (
    <section className="absolute bottom-16 left-1/2 z-[4] w-[min(94%,520px)] -translate-x-1/2 rounded-lg border border-emerald-500 bg-stone-950/95 p-3 text-sm shadow-2xl" aria-label={tr('Your dice')} role="region">
      <div className="font-semibold text-emerald-300">🎲 {diceTitle(ask)}</div>
      <p className="mt-1 text-xs text-stone-400">{tr('Count how many of each face came up.')}</p>
      <div className="mt-2 grid grid-cols-6 gap-1">
        {faces.map((x, i) => (
          <div key={i} className="flex flex-col items-center gap-1 rounded border border-stone-700 p-1">
            <span className="text-lg" aria-hidden>{'⚀⚁⚂⚃⚄⚅'[i]}</span>
            <span className="font-mono">{x}</span>
            <div className="flex gap-1">
              <button className="btn px-1.5 py-0 text-xs" onClick={() => bump(i, -1)} disabled={!x} aria-label={tr('One fewer {face}', { face: i + 1 })}>−</button>
              <button className="btn px-1.5 py-0 text-xs" onClick={() => bump(i, 1)} disabled={sum >= ask.count} aria-label={tr('One more {face}', { face: i + 1 })}>+</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button className="btn btn-primary" disabled={sum !== ask.count} onClick={() => enter(values)}>{tr('Done: {sum} of {count}', { sum, count: ask.count })}</button>
        <button className="btn" onClick={() => drop(true)}>{tr('Let the app roll')}</button>
        {!ai && <button className="btn" onClick={() => drop(false)}>{tr('✕ Cancel')}</button>}
      </div>
    </section>
  )
}

/** A situation: the question over the position, then why, then play on or the next one. */
export function PuzzleCard() {
  const puzzle = useStore((s) => s.puzzle)
  const game = useStore((s) => s.game)
  const p = puzzle && puzzleById(puzzle.id)
  return p && game ? <PuzzleInner key={p.id} p={p} q={p.question(game)} /> : null
}

function PuzzleInner({ p, q }: { p: Puzzle; q: PuzzleQuestion }) {
  const close = useStore((s) => s.closePuzzle)
  const start = useStore((s) => s.startPuzzle)
  const answer = useStore((s) => s.answerExam)
  const [got, setGot] = useState<number | null>(null)
  const next = PUZZLES[(PUZZLES.indexOf(p) + 1) % PUZZLES.length]
  return (
    <section className="absolute left-1/2 top-12 z-[3] max-h-[75%] w-[min(94%,600px)] -translate-x-1/2 overflow-y-auto rounded-lg border border-amber-500 bg-stone-950/95 p-3 text-sm shadow-2xl" aria-label={tr('Situation')} role="region">
      <div className="font-semibold text-amber-300">🧩 {p.title}</div>
      <p className="mt-1 text-stone-300">{p.setup}</p>
      <p className="mt-2 font-semibold">{q.ask}</p>
      <div className="mt-1 flex flex-col gap-1">
        {q.options.map((o) => (
          <button
            key={o.value}
            className={`btn text-left ${got !== null && o.value === q.answer ? 'border-emerald-400 bg-emerald-800' : got === o.value ? 'border-rose-400 bg-rose-900' : ''}`}
            disabled={got !== null}
            onClick={() => { setGot(o.value); answer(o.value === q.answer) }}
          >
            {o.label}
          </button>
        ))}
      </div>
      {got !== null && (
        <div className="mt-2">
          <p className={got === q.answer ? 'text-emerald-300' : 'text-rose-300'}>{got === q.answer ? tr('✓ Right.') : tr('✗ Not the best choice.')}</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-stone-300">{q.why.map((w) => <li key={w}>{w}</li>)}</ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={close} autoFocus>{tr('Play on from this position')}</button>
            <button className="btn" onClick={() => start(next.id)}>{tr('Next situation ▶')}</button>
          </div>
        </div>
      )}
    </section>
  )
}
