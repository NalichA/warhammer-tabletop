import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { readStorage, saveToStorage } from '../../game/persistence'
import { tr } from '../../i18n/index'
import type { WikiCard, WikiQuestion, WikiSection } from './types'

const BEST_KEY = 'wiki-best'
type Best = Record<string, number>

/** The best scores by section id; anything damaged in the storage is dropped. */
function loadBest(): Best {
  try {
    const v: unknown = JSON.parse(readStorage(BEST_KEY) ?? '{}')
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, n]) => Number.isInteger(n) && n >= 0)) : {}
  } catch {
    return {}
  }
}

/** The article: a tab per section with its cards, source and quiz. */
export function WikiScreen({ title, sections, onClose }: { title: string; sections: WikiSection[]; onClose: () => void }) {
  const [open, setOpen] = useState(0)
  const [best, setBest] = useState(loadBest)
  const saveBest = (id: string, right: number) => {
    const next = { ...best, [id]: Math.max(right, best[id] ?? 0) }
    setBest(next)
    saveToStorage(BEST_KEY, JSON.stringify(next))
  }
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = sections.length
    const to = { ArrowRight: (open + 1) % n, ArrowLeft: (open + n - 1) % n, Home: 0, End: n - 1 }[e.key]
    if (to === undefined) return
    e.preventDefault()
    setOpen(to)
    e.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[to].focus()
  }
  return (
    <div className="break-words">
      <button className="btn" onClick={onClose} autoFocus>◀ {tr('Main menu')}</button>
      <h2 className="mt-4 font-display text-3xl uppercase">{title}</h2>
      <p className="mt-1 text-xs text-stone-400">{tr('An unofficial summary in our own words. If it differs from the official rules, the official rules decide.')}</p>

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label={tr('Wiki sections')} onKeyDown={onKey}>
        {sections.map((s, i) => (
          <button
            key={s.id}
            id={`wiki-tab-${s.id}`}
            role="tab"
            aria-selected={i === open}
            aria-controls={`wiki-panel-${s.id}`}
            tabIndex={i === open ? 0 : -1}
            className={`btn max-w-full ${i === open ? 'border-yellow-400 font-semibold text-yellow-400' : ''}`}
            onClick={() => setOpen(i)}
          >
            {s.title}
            {s.id in best && (
              <>
                <small className="ml-2 text-stone-300 tabular-nums" aria-hidden>★ {Math.min(best[s.id], s.quiz.length)}/{s.quiz.length}</small>
                <span className="sr-only"> {tr('Best result: {right} of {total}', { right: Math.min(best[s.id], s.quiz.length), total: s.quiz.length })}</span>
              </>
            )}
          </button>
        ))}
      </div>

      {/* every section stays mounted: a look at another tab does not lose the quiz */}
      {sections.map((s, i) => (
        <section key={s.id} id={`wiki-panel-${s.id}`} role="tabpanel" aria-labelledby={`wiki-tab-${s.id}`} hidden={i !== open} className="mt-5">
          <div className="max-w-3xl space-y-2 text-sm text-stone-300">{s.intro.map((p) => <p key={p}>{p}</p>)}</div>
          <div className="mt-4 grid items-start gap-3 md:grid-cols-2">{s.cards.map((c) => <Card key={c.id} card={c} />)}</div>
          <p className="mt-3 text-xs text-stone-400">
            {tr('Source:')} <a className="underline hover:text-yellow-400" href={s.source.url} target="_blank" rel="noreferrer">{s.source.label}</a>
          </p>
          {s.quiz.length > 0 && <Quiz questions={s.quiz} onScore={(right) => saveBest(s.id, right)} />}
        </section>
      ))}
    </div>
  )
}

function Card({ card: c }: { card: WikiCard }) {
  const rows: [string, string | undefined][] = [
    [tr('When to use'), c.when],
    [tr('Effect'), c.effect],
    [tr('Recharge'), c.recharge],
    [tr('Tip'), c.tip],
    [tr('In the trainer'), c.trainer],
  ]
  return (
    <article className="min-w-0 rounded-lg border border-stone-600 bg-stone-800 p-3 text-sm">
      <div className="flex items-start justify-between gap-2">
        <h3 className="min-w-0 font-semibold">
          {c.name}
          {c.name !== c.nameEn && <small className="block text-xs font-normal text-stone-400" lang="en">{c.nameEn}</small>}
        </h3>
        {c.cp && <span className="cost">{c.cp} CP</span>}
      </div>
      <dl className="mt-2 space-y-1.5">
        {rows.map(([label, text]) => text && (
          <div key={label}>
            <dt className="text-xs text-yellow-400">{label}</dt>
            <dd className="text-stone-200">{text}</dd>
          </div>
        ))}
      </dl>
    </article>
  )
}

/** The option indexes in a random order (Fisher–Yates). */
function shuffled(n: number): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

const attempt = (questions: WikiQuestion[]) => questions.map((q) => ({ q, order: shuffled(q.options.length) }))

function Quiz({ questions, onScore }: { questions: WikiQuestion[]; onScore: (right: number) => void }) {
  const [run, setRun] = useState(() => attempt(questions))
  const [at, setAt] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [missed, setMissed] = useState<WikiQuestion[]>([])
  // the button just pressed disappears with its question, so the focus goes to the new heading (not on the first render)
  const heading = useRef<HTMLParagraphElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (moved.current) heading.current?.focus() }, [run, at])

  const start = (qs: WikiQuestion[]) => {
    moved.current = true
    setRun(attempt(qs))
    setAt(0)
    setPicked(null)
    setMissed([])
  }
  const next = () => {
    moved.current = true
    setAt(at + 1)
    setPicked(null)
    // only a run over the whole section counts as its result
    if (at + 1 === run.length && run.length === questions.length) onScore(run.length - missed.length)
  }
  const pick = (o: number) => {
    setPicked(o)
    if (o !== run[at].q.answer) setMissed([...missed, run[at].q])
  }

  const done = at === run.length
  const { q, order } = run[done ? 0 : at]
  return (
    <section className="mt-6 max-w-3xl rounded-lg border border-sky-500 bg-stone-950/60 p-3 text-sm" aria-label={tr('Test yourself')}>
      <h3 className="font-semibold text-sky-300">🎓 {tr('Test yourself')}</h3>
      {!done && <p className="mt-1 text-xs text-stone-400">{tr('Question {n} of {total}', { n: at + 1, total: run.length })}</p>}
      <p ref={heading} tabIndex={-1} className="mt-1 font-semibold outline-none">
        {done ? tr('Your result: {right} of {total}', { right: run.length - missed.length, total: run.length }) : q.ask}
      </p>
      {!done && (
        <div className="mt-2 flex flex-col gap-1">
          {order.map((o) => {
            const right = picked !== null && o === q.answer
            const wrong = picked === o && !right
            return (
              <button key={o} className={`btn text-left disabled:opacity-100 ${right ? 'border-emerald-400 bg-emerald-800' : wrong ? 'border-rose-400 bg-rose-900' : ''}`} disabled={picked !== null} onClick={() => pick(o)}>
                {right ? '✓ ' : wrong ? '✗ ' : ''}{q.options[o]}
              </button>
            )
          })}
        </div>
      )}
      {/* always in the page, so a screen reader announces the text that appears in it */}
      <div role="status" className="mt-2">
        {!done && picked !== null && (
          <p>
            <span className={picked === q.answer ? 'text-emerald-300' : 'text-rose-300'}>
              {picked === q.answer ? tr('✓ Right.') : tr('✗ Wrong. The right answer: {answer}', { answer: q.options[q.answer] })}
            </span>
            <span className="mt-1 block text-stone-300">{q.why}</span>
          </p>
        )}
      </div>
      {!done && picked !== null && <button className="btn btn-primary mt-3" onClick={next} autoFocus>{at + 1 < run.length ? tr('Next ▶') : tr('Show the result')}</button>}
      {done && (
        <>
          {missed.length > 0 && (
            <>
              <p className="text-rose-300">✗ {tr('Questions to go over again:')}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-stone-300">
                {missed.map((m) => <li key={m.id}>{m.ask} <span className="block text-emerald-300">✓ {m.options[m.answer]}</span></li>)}
              </ul>
            </>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-primary" onClick={() => start(questions)}>{tr('Try again')}</button>
            {missed.length > 0 && <button className="btn" onClick={() => start(missed)}>{tr('Only the mistakes')}</button>}
          </div>
        </>
      )}
    </section>
  )
}
