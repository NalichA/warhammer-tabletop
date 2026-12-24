import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { seededRoller } from '../game/dice/dice'
import { apply } from '../game/engine'
import { battle, column, place } from '../game/__tests__/helpers'
import { scriptedRoller } from '../game/dice/dice'
import type { Command, GameState, UnitState, Vec } from '../game/types'
import { composeUnit } from '../game/army/armyList'
import { hasAbility, hasKeyword, newUnit } from '../game/gameState'
import { useStore } from '../store'
import { attackExam, chargeExam, distanceQuestion, rollLabel } from './examQuestions'
import { chargeForecast } from '../game/chargeAdvice'
import { p2d6AtLeast } from '../game/ai/ai'
import { DicePanel, ExamPanel, PhaseChecklist, TeacherCard } from './Exam'
import { phaseChecklist } from './phaseChecklist'

/** Sentinel Guard (Custodes) shooting Intercessors in the open: the exam must name the numbers the dice are rolled against. */
function custodesShot() {
  const s = battle('adeptus_custodes', 'marines', 'shooting', 'adeptus_custodes')
  const guard = s.units.find((u) => u.datasheetId === 'sentinelGuard')!
  const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
  place(s, guard.id, column(10, 10, 3, 2))
  place(s, foe.id, column(20, 10, 5, 1.2))
  return { s, cmd: { type: 'shoot', unitId: guard.id, targetId: foe.id } as Command }
}

describe('tabletop exam', () => {
  it('asks hit, wound and save with the targets the engine then rolls against', () => {
    const { s, cmd } = custodesShot()
    const questions = attackExam(s, cmd)
    expect(questions.map((q) => q.kind).sort()).toEqual(expect.arrayContaining(['hit', 'save', 'wound']))
    const after = apply(s, cmd, seededRoller(7))
    const steps = after.diceLog.slice(s.diceLog.length).flatMap((d) => d.steps)
    for (const q of questions.filter((x) => x.kind !== 'damage')) expect(steps.filter((x) => x.meta?.kind === q.kind && x.dice.length).map((x) => x.target), q.ask).toContain(rollLabel(q.answer))
    // Sentinel blade D2 against 2-wound Intercessors
    expect(questions.find((q) => q.kind === 'damage')?.answer).toBe(2)
  })

  it('counts the Overlord’s −1 Damage in the damage question (paragon blade D3 → 2)', () => {
    const s = battle('adeptus_custodes', 'necrons', 'fight', 'adeptus_custodes')
    const captain = s.units.find((u) => u.datasheetId === 'shieldCaptain')!
    captain.models[0].profileId = 'shieldCaptainBlade'
    const lord = s.units.find((u) => u.owner === 'necrons' && u.datasheetId === 'overlord')!
    place(s, captain.id, column(10, 10, 1, 2))
    place(s, lord.id, column(11.6, 10, 1, 2))
    const q = attackExam(s, { type: 'fight', unitId: captain.id, targetId: lord.id }).find((x) => x.kind === 'damage')
    expect(q?.answer).toBe(2)
  })

  it('asks the Martial Mastery of a Custodes fight and fights with the player’s pick', () => {
    const s0 = battle('adeptus_custodes', 'necrons', 'charge', 'adeptus_custodes')
    const warriors = s0.units.find((u) => u.datasheetId === 'necronWarriors')!
    for (const u of s0.units) if (u.id !== 'captain' && u.id !== warriors.id) place(s0, u.id, [])
    place(s0, 'captain', [{ x: 20, y: 10 }])
    place(s0, warriors.id, column(21.7, 8, 5, 1.3))
    s0.units.find((u) => u.id === 'captain')!.charged = true
    const s = apply(s0, { type: 'endPhase' }, scriptedRoller([]))
    const cmd: Command = { type: 'fight', unitId: 'captain', targetId: warriors.id }
    const q = attackExam(s, cmd).find((x) => x.kind === 'mastery')!
    expect(q.answer).toBe(2) // spear S8 against T4 wounds on 2+: Sustained Hits
    useStore.setState({ game: s, match: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'necrons', tabletop: true }, quiz: null, quizPass: false })
    expect(useStore.getState().dispatch(cmd)).toBe(false)
    useStore.getState().resolveQuiz(true, { mastery: 1 }) // the player picks Lethal Hits anyway
    const notes = useStore.getState().game!.diceLog.slice(s.diceLog.length).flatMap((d) => d.steps.map((x) => x.note)).join(' ')
    expect(notes).toContain('Lethal Hits')
    expect(notes).not.toContain('Sustained Hits')
  })

  it('the eye test asks the band of the real distance', () => {
    const { s, cmd } = custodesShot()
    if (cmd.type !== 'shoot') throw new Error('shot')
    const q = distanceQuestion(s, cmd.unitId, cmd.targetId)!
    expect(q.choices![q.answer].label).toBe('6–9″') // 10″ between the columns at x 10 and x 20, minus the bases
    useStore.setState({ game: s, match: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true }, quiz: null, quizPass: false })
    useStore.getState().dispatch(cmd)
    expect(useStore.getState().quiz!.questions[0].kind).toBe('distance')
  })

  it('asks the 2D6 a charge needs, the same roll the charge forecast prices', () => {
    const s = battle('adeptus_custodes', 'marines', 'charge', 'adeptus_custodes')
    const guard = s.units.find((u) => u.datasheetId === 'sentinelGuard')!
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
    place(s, guard.id, column(10, 10, 3, 2))
    place(s, foe.id, column(18.4, 10, 5, 1.2))
    const [q] = chargeExam(s, guard.id)
    const f = chargeForecast(s, guard).find((x) => x.targetId === foe.id)!
    expect(q.kind).toBe('charge')
    expect(p2d6AtLeast(q.answer)).toBe(f.p)
    expect(q.answer).toBe(Math.ceil(f.distance))
  })

  it('stops the attack in tabletop mode until the questions are answered, then rolls it', () => {
    const { s, cmd } = custodesShot()
    useStore.setState({ game: s, match: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true }, quiz: null, quizPass: false })
    expect(useStore.getState().dispatch(cmd)).toBe(false)
    expect(useStore.getState().quiz?.questions.length).toBeGreaterThan(0)
    expect(useStore.getState().game!.diceLog).toHaveLength(s.diceLog.length)
    useStore.getState().resolveQuiz(true)
    expect(useStore.getState().quiz).toBeNull()
    expect(useStore.getState().game!.diceLog.length).toBeGreaterThan(s.diceLog.length)
  })

  it('holds the opponent’s attack on the player’s unit until the player names their save, then rolls it', () => {
    const s = battle('adeptus_custodes', 'marines', 'shooting', 'marines')
    const guard = s.units.find((u) => u.datasheetId === 'sentinelGuard')!
    const foe = s.units.find((u) => u.owner === 'marines' && u.datasheetId === 'intercessors')!
    place(s, guard.id, column(10, 10, 3, 2))
    place(s, foe.id, column(20, 10, 5, 1.2))
    useStore.setState({ game: s, match: null, review: null, deploying: null, quiz: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true } })
    for (let i = 0; i < 20 && !useStore.getState().quiz; i++) useStore.getState().aiStep()
    const quiz = useStore.getState().quiz!
    expect(quiz.ai).toBeDefined()
    expect(quiz.questions.every((q) => q.kind === 'save' || q.kind === 'damage')).toBe(true)
    const before = useStore.getState().game!.diceLog.length
    expect(useStore.getState().aiStep()).toBe(false) // the AI waits for the answer
    useStore.getState().resolveQuiz(true)
    expect(useStore.getState().quiz).toBeNull()
    expect(useStore.getState().game!.diceLog.length).toBeGreaterThan(before)
  })

  it('an illegal action in tabletop mode brings the teacher with the rule and counts a mistake', () => {
    const { s } = custodesShot()
    useStore.setState({ game: s, match: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true }, teach: null, exam: { right: 0, asked: 0, slips: 0 } })
    expect(useStore.getState().dispatch({ type: 'declareCharge', unitId: s.units.find((u) => u.datasheetId === 'sentinelGuard')!.id })).toBe(false)
    expect(useStore.getState().teach?.kind).toBe('error')
    expect(useStore.getState().teach!.lines.length).toBe(3)
    expect(useStore.getState().exam.slips).toBe(1)
  })

  it('the exam card checks each answer, explains it, and rolls only when all are answered', () => {
    const { s, cmd } = custodesShot()
    useStore.setState({ game: s, match: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true }, quiz: null, quizPass: false, exam: { right: 0, asked: 0, slips: 0 } })
    useStore.getState().dispatch(cmd)
    const questions = useStore.getState().quiz!.questions
    render(<ExamPanel />)
    const roll = screen.getByRole('button', { name: /Бросить кубики/ })
    expect(roll).toBeDisabled()
    const items = screen.getAllByRole('listitem')
    questions.forEach((_, i) => fireEvent.click(items[i].querySelectorAll('button')[0]))
    expect(useStore.getState().exam.asked).toBe(questions.length)
    expect(screen.getAllByText(/Верно|Не совсем/).length).toBe(questions.length)
    fireEvent.click(roll)
    expect(useStore.getState().game!.diceLog.length).toBeGreaterThan(s.diceLog.length)
  })

  it('the Command phase checklist of the Custodes has CP, Aquila Commander and the ka’tahs, plus decoys', () => {
    const s = battle('adeptus_custodes', 'necrons', 'command', 'adeptus_custodes')
    const items = phaseChecklist(s, 'adeptus_custodes', 'command')
    expect(items.filter((x) => x.due).map((x) => x.id)).toEqual(expect.arrayContaining(['cp', 'aquila', 'katah']))
    expect(items.some((x) => !x.due)).toBe(true)
    // the Movement phase list brings the Command phase steps along when that phase passed without a stop
    expect(phaseChecklist(s, 'adeptus_custodes', 'movement', true).some((x) => x.id === 'katah')).toBe(true)
  })

  describe('the Mechanicus steps', () => {
    const ids = (s: GameState, phase: GameState['phase']) => phaseChecklist(s, 'adeptus_mechanicus', phase).filter((x) => x.due).map((x) => x.id)
    const army = (phase: GameState['phase']) => battle('adeptus_mechanicus', 'orks', phase, 'adeptus_mechanicus')
    const add = (s: GameState, id: string, datasheet: 'techEnginseer' | 'belisariusCawl', at: Vec) =>
      s.units.push(newUnit(id, datasheet, 'adeptus_mechanicus', id, composeUnit(datasheet, 1).map((p) => [p, at])))

    it('Command phase: the Imperative always, the canticle and the repair only with Cawl and an Enginseer', () => {
      const s = army('command')
      expect(ids(s, 'command')).toContain('imperative')
      expect(ids(s, 'command')).not.toEqual(expect.arrayContaining(['canticle']))
      expect(ids(s, 'command')).not.toEqual(expect.arrayContaining(['blessing']))
      add(s, 'Cawl', 'belisariusCawl', { x: 4, y: 4 })
      add(s, 'Enginseer', 'techEnginseer', { x: 8, y: 4 })
      expect(ids(s, 'command')).toEqual(expect.arrayContaining(['imperative', 'canticle', 'blessing']))
    })

    it('Command phase: Rangers on an objective they control secure it', () => {
      const s = army('command')
      const rangers = s.units.find((u) => u.datasheetId === 'rangers')!
      const o: GameState['objectives'][number] = { id: 'O1', pos: { x: 20, y: 10 }, controller: null }
      s.objectives = [o]
      place(s, rangers.id, column(20, 10, rangers.models.length, 1.2))
      expect(ids(s, 'command')).not.toContain('scouted')
      o.controller = 'adeptus_mechanicus'
      expect(ids(s, 'command')).toContain('scouted')
    })

    it('Movement phase: units inside a transport', () => {
      const s = army('movement')
      expect(ids(s, 'movement')).not.toContain('disembark')
      s.embarked = [s.units.find((u) => u.datasheetId === 'rangers')!]
      expect(ids(s, 'movement')).toContain('disembark')
    })

    it('Shooting phase: what the chosen Imperative gives, nothing when none was chosen', () => {
      const s = army('shooting')
      const me = s.players.adeptus_mechanicus
      const doctrine = () => ids(s, 'shooting').filter((x) => x === 'protector' || x === 'conqueror')
      me.imperative = null
      expect(doctrine()).toEqual([])
      me.imperative = 'protector'
      expect(doctrine()).toEqual(['protector'])
      me.imperative = 'conqueror'
      expect(doctrine()).toEqual(['conqueror'])
    })

    it('Fight phase: Data-spike next to a vehicle, Divine Work next to anyone and only once', () => {
      const s = army('fight')
      expect(ids(s, 'fight')).not.toEqual(expect.arrayContaining(['spike']))
      const spiker = s.units.find((u) => hasAbility(u, 'dataSpike'))!
      const manipulus = s.units.find((u) => hasAbility(u, 'defendDivineWork'))!
      const dread = s.units.find((u) => u.owner === 'orks' && hasKeyword(u, 'VEHICLE'))!
      const boyz = s.units.find((u) => u.owner === 'orks' && u.datasheetId === 'boyz')!
      const next = (u: UnitState, foe: UnitState, y: number) => {
        place(s, u.id, u.models.map((_, i) => ({ x: 10 - i * 2, y })))
        place(s, foe.id, [{ x: 13, y }])
      }
      next(spiker, dread, 5)
      expect(ids(s, 'fight')).toContain('spike')
      next(manipulus, boyz, 20)
      expect(ids(s, 'fight')).toContain('divine')
      s.players.adeptus_mechanicus.divineUsed = true
      expect(ids(s, 'fight')).not.toContain('divine')
    })

    it('other armies do not get them', () => {
      const s = battle('adeptus_custodes', 'necrons', 'command', 'adeptus_custodes')
      expect(phaseChecklist(s, 'adeptus_custodes', 'command').some((x) => x.id === 'imperative')).toBe(false)
    })
  })

  it('the checklist card checks the ticks, explains them and is not shown again', () => {
    const s = battle('adeptus_custodes', 'necrons', 'command', 'adeptus_custodes')
    useStore.setState({ game: s, match: null, quiz: null, teach: null, deploying: null, checkSeen: [], settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'necrons', tabletop: true }, exam: { right: 0, asked: 0, slips: 0 } })
    const items = phaseChecklist(s, 'adeptus_custodes', 'command', true)
    const { unmount } = render(<PhaseChecklist />)
    const boxes = screen.getAllByRole('checkbox')
    items.forEach((x, i) => { if (x.due) fireEvent.click(boxes[i]) })
    fireEvent.click(screen.getByRole('button', { name: 'Проверить' }))
    fireEvent.click(screen.getByRole('button', { name: 'Понятно' }))
    expect(useStore.getState().exam).toMatchObject({ asked: 1, right: 1 })
    unmount()
    render(<PhaseChecklist />)
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('the teacher card shows the reason, the rule and the tabletop check', () => {
    useStore.setState({ teach: { kind: 'error', lines: ['причина', 'правило', 'как проверить'] } })
    render(<TeacherCard />)
    expect(screen.getByText('✋ За столом так нельзя')).toBeInTheDocument()
    expect(screen.getByText(/как проверить/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Понятно' }))
    expect(useStore.getState().teach).toBeNull()
  })
})

describe('model’s-eye view card', () => {
  it('names the engine’s line-of-sight verdict for the chosen target', async () => {
    const { default: EyeView } = await import('./EyeView')
    const { s } = custodesShot()
    useStore.setState({ game: s, aimTargetId: null })
    const guard = s.units.find((u) => u.datasheetId === 'sentinelGuard')!
    render(<EyeView unitId={guard.id} onClose={() => {}} />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/может стрелять|не видит/)).toBeInTheDocument()
  })
})

describe('own dice', () => {
  it('asks each handful in turn and rolls the attack with the dice the player typed', () => {
    const { s, cmd } = custodesShot()
    useStore.setState({ game: s, match: null, diceAsk: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true, ownDice: true }, quiz: null, quizPass: false })
    useStore.getState().dispatch(cmd)
    useStore.getState().resolveQuiz(true)
    const first = useStore.getState().diceAsk!
    expect(first.ask.hint.kind).toBe('hit')
    const shots = first.ask.count
    expect(shots).toBeGreaterThan(0)
    // all hit but the first two (1s), then every wound roll a 6
    useStore.getState().enterDice([1, 1, ...Array<number>(shots - 2).fill(5)])
    const wound = useStore.getState().diceAsk!
    expect(wound.ask.hint.kind).toBe('wound')
    expect(wound.ask.count).toBeGreaterThanOrEqual(shots - 2)
    useStore.getState().enterDice(Array<number>(wound.ask.count).fill(6))
    expect(useStore.getState().diceAsk).toBeNull()
    const steps = useStore.getState().game!.diceLog.slice(s.diceLog.length).flatMap((d) => d.steps)
    const hitDice = steps.filter((x) => x.meta?.kind === 'hit').flatMap((x) => x.dice.map((d) => d.value))
    expect(hitDice.filter((v) => v === 1)).toHaveLength(2)
    expect(steps.filter((x) => x.meta?.kind === 'wound').flatMap((x) => x.dice.map((d) => d.value)).every((v) => v === 6)).toBe(true)
  })

  it('against the opponent’s attack the player rolls only the saves, through a reaction window and a Command Re-roll', () => {
    // the Orks' Deff Dread has charged the player's Redemptor (as in commandReroll.test.ts)
    const s0 = battle('marines', 'orks', 'charge', 'orks')
    for (const u of s0.units) if (!['red', 'dread'].includes(u.id)) place(s0, u.id, [])
    s0.players.marines.cp = 2
    s0.players.orks.cp = 0
    place(s0, 'red', [{ x: 10, y: 10 }])
    place(s0, 'dread', [{ x: 14.2, y: 10 }])
    s0.units.find((u) => u.id === 'dread')!.charged = true
    const s = apply(s0, { type: 'endPhase' }, scriptedRoller([]))
    useStore.setState({ game: s, match: null, review: null, deploying: null, quiz: null, diceAsk: null, diceCarry: null, puzzle: null, settings: { ...useStore.getState().settings, human: 'marines', opponent: 'orks', tabletop: true, ownDice: true } })
    for (let i = 0; i < 10 && !useStore.getState().quiz; i++) useStore.getState().aiStep()
    useStore.getState().resolveQuiz(true)
    // Armour of Contempt is offered first: pass, then the attack rolls and the player is asked for the saves only
    expect(useStore.getState().game!.reaction).toMatchObject({ player: 'marines', window: 'onTargeted' })
    useStore.getState().dispatch({ type: 'passReaction' })
    const saves = useStore.getState().diceAsk!
    expect(saves.ask.hint.kind).toBe('save')
    const n = saves.ask.count
    // the first save fails: the player is asked whether to re-roll it, the rest wait
    useStore.getState().enterDice([2, ...Array<number>(n - 1).fill(5)])
    expect(useStore.getState().game!.pendingReroll).toMatchObject({ player: 'marines', kind: 'save', value: 2 })
    useStore.getState().dispatch({ type: 'rerollChoice', reroll: true })
    expect(useStore.getState().diceAsk!.ask).toMatchObject({ count: 1, hint: { kind: 'save', reroll: true } })
    useStore.getState().enterDice([6])
    expect(useStore.getState().diceAsk).toBeNull()
    const step = useStore.getState().game!.diceLog.slice(s.diceLog.length).flatMap((d) => d.steps).find((x) => x.meta?.kind === 'save')!
    expect(step.dice[0]).toMatchObject({ value: 6, rerolledFrom: 2 })
    expect(step.dice.slice(1).map((d) => d.value)).toEqual(Array<number>(n - 1).fill(5))
  })

  it('the dice card adds up the faces and lets the app roll instead', () => {
    const { s, cmd } = custodesShot()
    useStore.setState({ game: s, match: null, diceAsk: null, settings: { ...useStore.getState().settings, human: 'adeptus_custodes', opponent: 'marines', tabletop: true, ownDice: true }, quiz: null, quizPass: false })
    useStore.getState().dispatch(cmd)
    useStore.getState().resolveQuiz(true)
    render(<DicePanel />)
    expect(screen.getByRole('button', { name: /Готово: 0 из/ })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Пусть бросит приложение' }))
    expect(useStore.getState().diceAsk).toBeNull()
    expect(useStore.getState().game!.diceLog.length).toBeGreaterThan(s.diceLog.length)
  })
})
