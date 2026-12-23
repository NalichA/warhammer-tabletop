import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useStore } from '../store'
import { PuzzleCard } from './Exam'
import { PUZZLES, puzzleById } from './puzzles'

describe('situations against the Necrons', () => {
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
