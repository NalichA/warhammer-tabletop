import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { battle, column, place } from '../game/__tests__/helpers'
import { seededRoller } from '../game/dice/dice'
import { apply } from '../game/engine'
import { readStorage } from '../game/persistence'
import type { Command } from '../game/types'
import { EXAM_KEY, useStore } from '../store'
import { ExamPanel } from './Exam'
import { KNOWN_STREAK, leftOut, parseMemory, REFRESH_AFTER, remember, splitKnown, type ExamMemory } from './examMemory'
import type { ExamQuestion } from './examQuestions'

const hit: ExamQuestion = { key: 'hit|4|4', kind: 'hit', ask: '', answer: 4, why: '' }
const times = (n: number, m: ExamMemory, right = true) => Array.from({ length: n }).reduce<ExamMemory>((a) => remember(a, hit.key, right), m)
const asked = (m: ExamMemory, q = hit) => splitKnown(m, [q]).due.length === 1

describe('what the player knows', () => {
  it('a question answered right several times in a row is no longer asked; a mistake brings it back', () => {
    expect(asked(times(KNOWN_STREAK - 1, {}))).toBe(true)
    const known = times(KNOWN_STREAK, {})
    expect(asked(known)).toBe(false)
    expect(asked(times(1, known, false))).toBe(true)
  })

  it('comes back once after a while, and one right answer is enough then', () => {
    let m = times(KNOWN_STREAK, {})
    for (let i = 0; i < REFRESH_AFTER; i++) {
      expect(asked(m), `attack ${i}`).toBe(false)
      m = leftOut(m, [hit])
    }
    expect(asked(m)).toBe(true)
    expect(asked(times(1, m))).toBe(false)
  })

  it('a distance by eye, a charge and the Martial Mastery are asked every time', () => {
    for (const kind of ['distance', 'charge', 'mastery'] as const) expect(asked(times(9, {}), { ...hit, kind })).toBe(true)
  })

  it('reads a damaged save as an empty one', () => {
    for (const raw of [null, '', '[]', '1', '{', '{"a":null,"b":{"streak":"3"}}']) expect(parseMemory(raw)).toEqual({})
    const m = times(2, {})
    expect(parseMemory(JSON.stringify(m))).toEqual(m)
  })
})

describe('known questions on the card', () => {
  const st = () => useStore.getState()
  const knowAll = (qs: ExamQuestion[]) => useStore.setState({ examMemory: Object.fromEntries(qs.map((q) => [q.key, { streak: KNOWN_STREAK, skipped: 0 }])) })
  /** Intercessors shooting Boyz; the player is one of the two. */
  const shot = (human: 'marines' | 'orks') => {
    const s = battle('marines', 'orks', 'shooting', 'marines')
    const a = s.units.find((u) => u.datasheetId === 'intercessors')!
    const b = s.units.find((u) => u.datasheetId === 'boyz')!
    for (const u of s.units) if (u !== a && u !== b) place(s, u.id, [])
    place(s, a.id, column(10, 8, a.models.length, 1.6))
    place(s, b.id, column(24, 6, b.models.length, 1.5))
    useStore.setState({ game: s, match: null, review: null, deploying: null, quiz: null, quizPass: false, diceAsk: null, puzzle: null, teach: null, settings: { ...st().settings, human, opponent: human === 'marines' ? 'orks' : 'marines', tabletop: true, ownDice: false } })
    return { type: 'shoot', unitId: a.id, targetId: b.id } as Command
  }
  /** The same two units in combat: no distance to name, so every question can be known. */
  const fight = (): Command => {
    shot('marines')
    const s = battle('marines', 'orks', 'charge', 'marines')
    const a = s.units.find((u) => u.datasheetId === 'intercessors')!
    const b = s.units.find((u) => u.datasheetId === 'boyz')!
    for (const u of s.units) if (u !== a && u !== b) place(s, u.id, [])
    place(s, a.id, column(10, 8, a.models.length, 1.6))
    place(s, b.id, column(11.8, 6, b.models.length, 1.5))
    a.charged = true
    useStore.setState({ game: apply(s, { type: 'endPhase' }, seededRoller(1)) })
    return { type: 'fight', unitId: a.id, targetId: b.id }
  }
  beforeEach(() => { localStorage.clear(); useStore.setState({ examMemory: {} }) })

  it('a right answer is remembered in this browser', () => {
    st().dispatch(shot('marines'))
    const q = st().quiz!.questions[0]
    st().answerExam(true, q.key)
    expect(parseMemory(readStorage(EXAM_KEY))).toEqual({ [q.key]: { streak: 1, skipped: 0 } })
  })

  it('with everything known the card shows the numbers and rolls on one click', () => {
    const cmd = fight()
    st().dispatch(cmd)
    const all = st().quiz!.questions
    st().resolveQuiz(false)
    knowAll(all)
    st().dispatch(cmd)
    expect(st().quiz).toMatchObject({ questions: [], known: all })
    render(<ExamPanel />)
    expect(screen.getByText(/Это ты уже знаешь/)).toBeInTheDocument()
    const before = st().game!.diceLog.length
    fireEvent.click(screen.getByRole('button', { name: /Бросить кубики/ }))
    expect(st().game!.diceLog.length).toBeGreaterThan(before)
    expect(st().examMemory[all[0].key].skipped).toBe(1)
  })

  it('“Ask everything again” puts the questions back at once', () => {
    const cmd = shot('marines')
    st().dispatch(cmd)
    const all = st().quiz!.questions
    st().resolveQuiz(false)
    knowAll(all)
    st().dispatch(cmd)
    render(<ExamPanel />)
    expect(st().quiz!.questions.map((q) => q.kind)).toEqual(['distance'])
    fireEvent.click(screen.getByRole('button', { name: 'Спрашивать всё заново' }))
    expect(st().quiz!.questions).toHaveLength(all.length)
    expect(screen.getByRole('button', { name: /Бросить кубики/ })).toBeDisabled()
    expect(st().examMemory).toEqual({})
  })

  it('the opponent’s attack does not stop for saves the player knows', () => {
    shot('orks')
    for (let i = 0; i < 10 && !st().quiz; i++) st().aiStep()
    const saves = st().quiz!.questions
    expect(saves.length).toBeGreaterThan(0)
    shot('orks')
    knowAll(saves)
    const before = st().game!.diceLog.length
    for (let i = 0; i < 10 && !st().quiz && st().game!.diceLog.length === before; i++) st().aiStep()
    expect(st().quiz).toBeNull()
    expect(st().game!.diceLog.length).toBeGreaterThan(before)
  })
})
