import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { deserialize, readStorage } from '../game/persistence'
import { AUTOSAVE_KEY, useStore } from '../store'
import { boardHints } from './aids'
import { PuzzleCard } from './Exam'
import { woundTarget } from '../game/combat/attack'
import { profileOf } from '../game/gameState'
import { validate } from '../game/engine'
import { PUZZLES, puzzleById } from './puzzles'
import { landed, MECHANICUS_PUZZLES } from './puzzlesMechanicus'

describe('situations', () => {
  it('every situation builds a position with a question the advisors can answer', () => {
    for (const p of PUZZLES) {
      const s = p.build()
      const q = p.question(s)
      expect(q.options.length, p.id).toBeGreaterThanOrEqual(2)
      expect(q.options.map((o) => o.value), p.id).toContain(q.answer)
      expect(q.why.length, p.id).toBeGreaterThan(0)
    }
  })

  it('the verutum lances should go into the Doomsday Ark, and In Auramite Clad pays against AP−1', () => {
    const lances = puzzleById('lances')!
    const s = lances.build()
    const q = lances.question(s)
    expect(q.options.find((o) => o.value === q.answer)!.label).toBe(s.units.find((u) => u.datasheetId === 'doomsdayArk')!.name)
    const clad = puzzleById('auramite')!
    expect(clad.question(clad.build()).answer).toBe(1)
    const charge = puzzleById('charge')!
    expect(charge.question(charge.build()).options).toHaveLength(2)
  })

  it('opens on the board, asks, explains, and lets the position be played on', () => {
    useStore.getState().startPuzzle('auramite')
    expect(useStore.getState().puzzle).toEqual({ id: 'auramite' })
    expect(useStore.getState().aiStep()).toBe(false) // the opponent waits while the card is open
    render(<PuzzleCard />)
    fireEvent.click(screen.getByRole('button', { name: 'Да' }))
    expect(screen.getByText('✓ Верно.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Играть дальше с этой позиции' }))
    expect(useStore.getState().puzzle).toBeNull()
  })
})

describe('situations of the Adeptus Mechanicus', () => {
  const ask = (id: string) => {
    const s = puzzleById(id)!.build()
    const q = puzzleById(id)!.question(s)
    return { s, q, best: q.options.find((o) => o.value === q.answer)!.label }
  }

  it('the whole unit should see the target, not a part of it', () => {
    const { q } = ask('firingLine')
    expect(q.answer).toBe(2)
    expect(q.why[1]).toContain('могут 5 из 10')
    expect(q.why[2]).toContain('могут 10 из 10')
  })

  it('galvanic rifles go into infantry in the open, not into the Dreadnought', () => {
    const { s, best } = ask('galvanic')
    expect(best).toBe(s.units.find((u) => u.datasheetId === 'assaultIntercessors')!.name)
    // the explanation names these numbers
    expect(profileOf(s.units.find((u) => u.datasheetId === 'redemptor')!.models[0]).t).toBe(10)
    expect(woundTarget(4, 10)).toBe(6)
  })

  it('the Vanguard get out behind the ruin, and both places are legal', () => {
    const { s, q } = ask('landing')
    expect(q.answer).toBe(1)
    const v = s.embarked![0]
    for (const side of ['open', 'covered'] as const) {
      const positions = Object.fromEntries(v.models.map((m, i) => [m.id, landed(side)[i]]))
      expect(validate(s, { type: 'disembark', unitId: v.id, positions }), side).toEqual({ ok: true })
    }
  })

  it('Overwatch is for the flamers', () => {
    const { s, best } = ask('overwatch')
    expect(best).toBe(s.units.find((u) => u.datasheetId === 'destroyers')!.name)
  })

  it('is played by the Mechanicus against the Space Marines', () => {
    for (const p of MECHANICUS_PUZZLES) {
      useStore.getState().startPuzzle(p.id)
      expect(useStore.getState().settings, p.id).toMatchObject({ human: 'adeptus_mechanicus', opponent: 'marines', tabletop: true })
    }
    useStore.getState().quit()
  })
})

describe('a situation and the player’s own battle', () => {
  const st = () => useStore.getState()
  const saved = () => {
    const r = deserialize(readStorage(AUTOSAVE_KEY))
    if (!r.ok) throw new Error(r.reason)
    return r.file
  }
  /** The situation's Venatari declare a volley at the Doomsday Ark: the exam before it opens. */
  const declareVolley = () => {
    const unit = (id: string) => st().game!.units.find((u) => u.datasheetId === id)!.id
    st().dispatch({ type: 'shoot', unitId: unit('venatari'), targetId: unit('doomsdayArk') })
    expect(st().quiz).not.toBeNull()
  }
  let ownId = ''

  beforeEach(() => {
    localStorage.clear()
    st().quit()
    st().setSettings({ human: 'adeptus_mechanicus', opponent: 'necrons', scenarioId: 'combat-patrol', tabletop: false, hideHints: false, ownDice: false, explain: 'standard' })
    st().newGame()
    ownId = st().match!.gameId
    st().quit()
  })

  it('left without an answer, it does not stay over the battle continued from the menu', () => {
    st().startPuzzle('lances')
    st().quit()
    expect(st().puzzle).toBeNull()
    expect(st().load(AUTOSAVE_KEY)).toBe(true)
    expect(st().match!.gameId).toBe(ownId)
    const { container } = render(<PuzzleCard />)
    expect(container).toBeEmptyDOMElement()
  })

  it('loading a battle over a situation drops its open questions', () => {
    st().startPuzzle('lances')
    st().closePuzzle()
    declareVolley()
    st().load(AUTOSAVE_KEY)
    expect(st()).toMatchObject({ quiz: null, puzzle: null, practice: null, teach: null, diceAsk: null })
  })

  it('played on, it never replaces the autosaved battle', () => {
    st().startPuzzle('lances')
    st().closePuzzle()
    declareVolley()
    st().resolveQuiz(true)
    expect(st().match!.history.length).toBeGreaterThan(0)
    expect(saved().match.gameId).toBe(ownId)
    // the player's own next battle is autosaved again
    st().quit()
    st().newGame()
    expect(st().match!.gameId).not.toBe(ownId)
    expect(saved().match.gameId).toBe(st().match!.gameId)
  })

  it('gives the player’s setup back on leaving, also after several situations in a row', () => {
    st().startPuzzle('lances')
    st().startPuzzle('auramite')
    expect(st().settings).toMatchObject({ human: 'adeptus_custodes', tabletop: true })
    st().toggleOwnDice() // a preference changed on the way is kept
    st().quit()
    expect(st().settings).toMatchObject({ human: 'adeptus_mechanicus', opponent: 'necrons', scenarioId: 'combat-patrol', tabletop: false, ownDice: true })
  })

  it('gives no hints and takes no actions until its card is closed', () => {
    st().startPuzzle('lances')
    expect(boardHints(st())).toBe(false)
    expect(st().dispatch({ type: 'endPhase' })).toBe(false)
    expect(st().game!.phase).toBe('shooting')
    st().closePuzzle()
    expect(boardHints(st())).toBe(true)
  })
})
