import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { tr } from '../../i18n/index'
import { StartScreen } from '../StartScreen'
import { CHARACTERS } from './characters'
import { COMMAND } from './command'
import { KATAHS } from './katahs'
import { MECH_CHARACTERS } from './mechanicus/characters'
import { MECH_DOCTRINES } from './mechanicus/doctrines'
import { MECH_STRATAGEMS } from './mechanicus/stratagems'
import { STRATAGEMS_WIKI } from './stratagems'
import type { WikiQuestion, WikiSection } from './types'
import { WikiScreen } from './WikiScreen'

const question = (id: string, answer: number): WikiQuestion => ({ id, ask: `Ask ${id}?`, options: ['a', 'b', 'c'].map((o) => `${id}-${o}`), answer, why: `Because ${id}.` })
const section = (id: string, quiz: WikiQuestion[]): WikiSection => ({
  id,
  title: `Title ${id}`,
  intro: [`Intro ${id}`],
  cards: [{ id: `${id}-card`, name: `Карта ${id}`, nameEn: `Card ${id}`, cp: '1', when: `When ${id}`, effect: `Effect ${id}` }],
  quiz,
  source: { label: `Source ${id}`, url: `https://example.com/${id}` },
})
const SECTIONS = [section('one', [question('q1', 0), question('q2', 2), question('q3', 1)]), section('two', [question('q4', 1)])]

const show = () => render(<WikiScreen title="Title" sections={SECTIONS} onClose={() => {}} />)
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const next = () => fireEvent.click(document.activeElement!) // the way on takes the focus after an answer

beforeEach(() => localStorage.clear())

describe('wiki screen', () => {
  it('shows the cards of one section at a time, and the arrow keys move between the tabs', () => {
    show()
    expect(screen.getByRole('heading', { name: /Card one/ })).toBeVisible()
    expect(screen.getByText('Card two')).not.toBeVisible()
    const link = screen.getByRole('link', { name: 'Source one' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noreferrer')
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Title one' }), { key: 'ArrowLeft' })
    const two = screen.getByRole('tab', { name: 'Title two' })
    expect(two).toHaveFocus()
    expect(two).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tabpanel')).toHaveTextContent('Intro two')
  })

  it('checks each answer, scores the run, and repeats only the mistakes', () => {
    show()
    press('q1-a')
    expect(screen.getByRole('status')).toHaveTextContent(/✓.*Because q1\./)
    expect(screen.getByRole('button', { name: '✓ q1-a' })).toBeDisabled()
    next()
    expect(screen.getByText('Ask q2?')).toHaveFocus()
    press('q2-a')
    expect(screen.getByRole('status')).toHaveTextContent(/✗.*q2-c.*Because q2\./)
    expect(screen.getByRole('button', { name: '✗ q2-a' })).toBeDisabled()
    expect(screen.getByRole('button', { name: '✓ q2-c' })).toBeDisabled()
    next()
    press('q3-b')
    next()
    const panel = within(screen.getByRole('tabpanel'))
    expect(panel.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['Ask q2? ✓ q2-c'])
    expect(screen.getByRole('tab', { name: /Title one/ })).toHaveTextContent('2/3')

    press(tr('Only the mistakes'))
    expect(screen.getByText('Ask q2?')).toBeVisible()
    press('q2-c')
    next()
    expect(panel.queryAllByRole('listitem')).toHaveLength(0)
    // the repeat of one question is not a result of the section
    expect(screen.getByRole('tab', { name: /Title one/ })).toHaveTextContent('2/3')

    press(tr('Try again'))
    for (const wrong of ['q1-b', 'q2-a', 'q3-a']) { press(wrong); next() }
    expect(panel.getAllByRole('listitem')).toHaveLength(3)
    // a worse run does not replace the best one
    expect(screen.getByRole('tab', { name: /Title one/ })).toHaveTextContent('2/3')
  })

  it('keeps the shuffled order after an answer and the quiz after a look at another tab', () => {
    show()
    const order = () => within(screen.getByRole('tabpanel')).getAllByRole('button').map((b) => b.textContent!.replace(/^[✓✗] /, '')).filter((x) => x.startsWith('q1-'))
    const before = order()
    press('q1-b')
    expect(order()).toEqual(before)
    fireEvent.click(screen.getByRole('tab', { name: 'Title two' }))
    fireEvent.click(screen.getByRole('tab', { name: 'Title one' }))
    expect(order()).toEqual(before)
    expect(screen.getByRole('button', { name: '✗ q1-b' })).toBeVisible()
  })

  it('remembers the best result, and survives a damaged or blocked storage', () => {
    localStorage.setItem('wiki-best', '{"one":3,"two":"x"}')
    const first = show()
    expect(screen.getByRole('tab', { name: /Title one/ })).toHaveTextContent('3/3')
    expect(screen.getByRole('tab', { name: 'Title two' })).toHaveTextContent(/^Title two$/)
    first.unmount()
    for (const bad of ['{oops', 'null', '7', '{"one":-1}', '{"one":null}']) {
      localStorage.setItem('wiki-best', bad)
      const view = show()
      expect(screen.getByRole('tab', { name: 'Title one' }), bad).toBeVisible()
      view.unmount()
    }
    const blocked = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })
    show()
    fireEvent.click(screen.getByRole('tab', { name: 'Title two' }))
    press('q4-b')
    next()
    expect(screen.getByRole('tab', { name: /Title two/ })).toHaveTextContent('1/1')
    blocked.mockRestore()
  })

  it.each([
    [tr('Custodes wiki'), [COMMAND, KATAHS, STRATAGEMS_WIKI, CHARACTERS]],
    [tr('Mechanicus wiki'), [MECH_DOCTRINES, MECH_STRATAGEMS, MECH_CHARACTERS]],
  ])('opens “%s” from the main menu and goes back to it', (title, sections) => {
    render(<StartScreen />)
    press(new RegExp(title))
    expect(screen.getByRole('heading', { name: title })).toBeVisible()
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(sections.map((s) => s.title))
    press(new RegExp(tr('Main menu')))
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.getByRole('navigation')).toBeVisible()
  })
})

describe('wiki content', () => {
  const real = [COMMAND, KATAHS, STRATAGEMS_WIKI, CHARACTERS, MECH_DOCTRINES, MECH_STRATAGEMS, MECH_CHARACTERS]
  const unique = (xs: string[]) => expect(xs.filter((x, i) => xs.indexOf(x) !== i)).toEqual([])

  it('has unique ids, answers that exist, distinct options and a source for every section', () => {
    unique(real.map((s) => s.id))
    unique(real.flatMap((s) => s.cards.map((c) => c.id)))
    unique(real.flatMap((s) => s.quiz.map((q) => q.id)))
    for (const s of real) {
      expect(s.source.url, s.id).toMatch(/^https:\/\//)
      expect(s.quiz.length, s.id).toBeGreaterThan(0)
      for (const q of s.quiz) {
        expect(q.options[q.answer], q.id).toBeTruthy()
        unique(q.options)
      }
    }
  })
})
