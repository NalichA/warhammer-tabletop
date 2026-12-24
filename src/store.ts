import { create } from 'zustand'
import type { AiDecision, AiLevel } from './game/ai/ai'
import { advanceWarning } from './game/advanceAdvice'
import { deploymentWarning } from './game/deploymentAdvice'
import { disembarkWarning } from './game/disembarkAdvice'
import { chargeWarning } from './game/chargeAdvice'
import { aiEmbark, carryProblem, disembarkSpot, embark, emptyDedicated, leaveBeforeBattle } from './game/rules/transports'
import { aiReserves, arrivalSpot, fromReserve, reserveProblem, toReserve } from './game/rules/reserves'
import { decideAsync } from './game/ai/aiClient'
import { legalCommand } from './game/ai/legal'
import { seededRoller, type DieKind, type Roller } from './game/dice/dice'
import { manualRoller, missingDice, type DiceAsk, type DiceQueues } from './game/dice/manual'
import { actor, apply, startGame, validate, type MoveOptions } from './game/engine'
import { other, sidesOf } from './game/gameState'
import {
  aiProposal, controllerOf, createMatch, isLocallyUndoable, localPlayerOf, nextEnvelope, soloAssignments, submit as submitCommand, undoTo,
} from './game/match/match'
import type { ActionRecord, CommandEnvelope, MatchState, PlayerAssignments, SubmitResult } from './game/match/types'
import { deserialize, readStorage, saveMatch, saveToStorage } from './game/persistence'
import { boardForLists, scenarioById, takesLists } from './game/scenarios/scenarios'
import { parseArmies, type ArmyList } from './game/army/armyList'
import { applyPreset, deployWithPreset, recommendedPreset, type DeployPresetId } from './game/army/deployPresets'
import { deploymentIssues, deploymentProblem } from './game/rules/deployment'
import { parseLayout } from './game/terrainLayout'
import { FACTIONS, type Command, type ExplainLevel, type GameState, type PlayerId, type SecondaryId, type Terrain, type Vec } from './game/types'
import { PHASE_HELP, type TutorialStart } from './ui/help'
import { puzzleById } from './ui/puzzles'
import { leftOut, parseMemory, remember, splitKnown, type ExamMemory } from './ui/examMemory'
import { attackExam, chargeExam, distanceQuestion, katahNotes, TABLE_TIP, type ExamQuestion } from './ui/examQuestions'
import { actionableUnits, canActNow } from './ui/guidance'
import { quote, tr } from './i18n/index'

export const AUTOSAVE_KEY = 'wh40k-training-autosave'
export const MANUAL_KEY = 'wh40k-training-save'
const SETTINGS_KEY = 'wh40k-training-settings'
export const TUTORIAL_KEY = 'wh40k-training-tutorial'
export const TERRAIN_KEY = 'wh40k-training-terrain'
const LAYOUT_KEY = 'wh40k-training-layout'
export const EXAM_KEY = 'wh40k-training-exam'

/** Which side panels are expanded. Defaults depend on screen size (13″ laptops start compact). */
export interface Layout {
  roster: boolean
  log: boolean
}

function loadLayout(): Layout {
  const def = { roster: window.innerWidth >= 1600, log: window.innerHeight >= 1000 }
  try {
    const v = JSON.parse(localStorage.getItem(LAYOUT_KEY) ?? 'null')
    return v && typeof v.roster === 'boolean' && typeof v.log === 'boolean' ? v : def
  } catch {
    return def
  }
}
/** Host's autosave of a shared (online) match. Never mixed with the single-player autosave. */
export const MP_SAVE_KEY = 'wh40k-training-mp-save'
export const TOKENS_KEY = 'wh40k-training-tokens'
const MAX_AI_ACTIONS_PER_TURN = 150
/** Shown for an AI action that replaced a plan the engine refused (ai/legal.ts). */
const PLAN_REFUSED = tr('The AI’s plan was against the rules, so it took a simpler legal action.')
export const AI_STEP_MS = 550
/** the pause between decisions while a decided battle plays itself out */
export const PLAY_OUT_MS = 80

export interface Settings {
  human: PlayerId
  /** the computer's faction; must differ from `human` */
  opponent: PlayerId
  aiLevel: AiLevel
  explain: ExplainLevel
  tutorial: boolean
  /** tabletop mode: no hints before an action; the player names the rolls before an attack and a mistake is explained */
  tabletop?: boolean
  /** tabletop mode without the hints shown before an action (where a model can go, who it can target): a pure exam */
  hideHints?: boolean
  /** tabletop mode: the player rolls real dice and types them in (their attacks, charges, Advances and their saves) */
  ownDice?: boolean
  scenarioId: string
  /** army-builder lists by faction; a faction without one fields its default training roster */
  armies?: Partial<Record<PlayerId, ArmyList>>
  /** 44″×60″ board: the deployment map and the terrain layout ('random' or absent = a random one each battle) */
  mapId?: string
  layoutId?: string
  /** 44″×60″ board: the primary mission ('random' or absent = a random one; 'training' = 5 VP per objective) */
  primary?: string
  /** 44″×60″ board: the player's secondaries (absent = Tactical; the AI always plays Tactical) and the two Fixed cards */
  secondary?: 'tactical' | 'fixed' | 'none'
  fixedCards?: SecondaryId[]
}

/** A measuring endpoint: a point, or a model base (r > 0) for edge-to-edge distance. */
export interface MeasurePoint {
  p: Vec
  r: number
  label?: string
}

export interface AiNote {
  id: number
  text: string
}

/** Online match info. The store only knows `send`; networking lives in src/multiplayer. */
export interface SharedInfo {
  role: 'host' | 'guest'
  /** guest only: ship a command to the host (the guest never applies commands itself) */
  send: ((env: CommandEnvelope) => boolean) | null
  /** single-player settings to restore (and persist) when the online match ends */
  prevSettings: Settings
}

interface Store {
  game: GameState | null
  shared: SharedInfo | null
  settings: Settings
  selectedUnitId: string | null
  draft: Record<string, Vec>
  groupDrag: boolean
  measuring: boolean
  measure: { a: MeasurePoint | null; b: MeasurePoint | null; range: number }
  message: { text: string; kind: 'error' | 'info' } | null
  /** the match behind `game`: assignments, state version, sequence counters, accepted-action history.
   * null during setup. `game` is always `match.state` while a battle runs (published projection). */
  match: MatchState | null
  /** local undo snapshots (training mode only; never filled in a shared match) */
  history: MatchState[]
  aiNotes: AiNote[]
  aiActionsThisTurn: number
  /** true while the AI is computing its next decision (off the main thread when workers are available) */
  aiThinking: boolean
  /** ids of tutorial lessons already learned (persisted across games) */
  tutorialDone: string[]
  tutorialStart: TutorialStart
  /** non-null while the human sets up their army before round 1 */
  deploying: { placed: string[] } | null
  deployHistory: { game: GameState; placed: string[] }[]
  /** a reserve unit waiting for the player to click where it arrives (`rapid`: Rapid Ingress), or an embarked unit
   * waiting for where it disembarks (`disembark`) */
  arriving: { unitId: string; rapid: boolean; disembark?: boolean } | null
  /** pick an embarked unit to disembark with the next click on the board (null cancels) */
  startDisembark: (unitId: string | null) => void
  /** deployment: start the battle inside a transport, or take the unit out again */
  embarkBeforeBattle: (unitId: string, transportId: string) => void
  leaveTransport: (unitId: string) => void
  /** deployment: put the unit into Strategic Reserves, or back onto the battlefield */
  toggleReserve: (unitId: string) => void
  /** pick a reserve unit to set up with the next click on the board (null cancels) */
  startArrival: (unitId: string | null, rapid?: boolean) => void
  /** set up the picked reserve unit as close to this point as the rules allow */
  arriveAt: (p: Vec) => void
  /** shooting target picked on the board, waiting for the "Fire" button */
  aimTargetId: string | null
  /** a question before an action that usually wastes a unit: a charge the forecast advises against (chargeAdvice.ts
   * chargeWarning; no `kind`), an Advance that costs the unit its shooting (advanceAdvice.ts, kind 'advance'), or the
   * start of the battle with an empty Dedicated Transport (kind 'start', `unitId` is the transport) or with units the
   * enemy could destroy in the first turn (deploymentAdvice.ts, kind 'exposed'), or getting out of a
   * transport into the open (disembarkAdvice.ts, kind 'disembark', `cmd` is that action) */
  chargeConfirm: { unitId: string; why: string[]; kind?: 'advance' | 'start' | 'exposed' | 'disembark'; cmd?: Command } | null
  /** the player confirmed that action: the next declareCharge of this unit (or declareAdvance, as `advance:<id>`, or
   * disembark, as `disembark:<id>`) goes through */
  chargeOk: string | null
  /** answer the question: true does it anyway, false drops it */
  confirmCharge: (go: boolean) => void
  /** step-by-step replay of attacks with dice id > afterId; pauses the AI while open */
  review: { afterId: number } | null
  layout: Layout
  /** terrain piece being edited during setup */
  selectedTerrainId: string | null
  /** `weapons`: split fire, the weapon types that shoot in the next volley (absent = all of them) */
  shotOptions: { profiles: Record<string, number>; usePistols: boolean; useAmmoRunts: boolean; weapons?: string[] }
  /** FLY / Swift as the Wind toggles for the move being planned */
  moveOptions: MoveOptions
  /** user photos per model profile (data URLs), kept only in this browser */
  customTokens: Record<string, string>
  /** tabletop mode: the attack waiting for the player's answers (`resolveQuiz` rolls it or drops it). `ai`: the opponent's
   * attack on the player's unit, held until the player names their save; it is rolled either way. `known`: questions left
   * out because the player knows the answers */
  quiz: { cmd: Command; questions: ExamQuestion[]; known?: ExamQuestion[]; notes?: string[]; ai?: { envelope: CommandEnvelope; note: string } } | null
  /** the next dispatch of the quizzed attack goes through */
  quizPass: boolean
  /** tabletop mode: answers this battle and rules mistakes (illegal actions tried) */
  exam: { right: number; asked: number; slips: number }
  /** tabletop mode: the teacher's card — why an action is illegal (`error`) or what was risky about it (`tip`) */
  teach: { kind: 'error' | 'tip'; lines: string[] } | null
  /** `picks`: the answers by question key; a question with `patch` changes the command with its pick */
  resolveQuiz: (go: boolean, picks?: Record<string, number>) => void
  /** `key`: the question, for the memory of what the player knows (a checklist or a situation has none) */
  answerExam: (right: boolean, key?: string) => void
  /** answers the player gave right several times in a row: no longer asked (kept in this browser) */
  examMemory: ExamMemory
  /** ask everything again */
  forgetExam: () => void
  /** tabletop mode: the phase checklists already shown (`gameId:round:side:phase`) */
  checkSeen: string[]
  /** tabletop mode with own dice: the command waiting for the player's dice, what they typed so far and the next handful.
   * `ai`: the opponent's attack (the player rolls only the saves), with the AI's note */
  diceAsk: { env: CommandEnvelope; kinds: DieKind[]; queues: DiceQueues; ask: DiceAsk; ai?: string } | null
  /** own dice typed for an attack that paused (a re-roll decision) before using them; the attack goes on with them */
  diceCarry: DiceQueues | null
  /** the values of the handful asked for */
  enterDice: (values: number[]) => void
  /** `appRolls`: the app rolls the rest; otherwise the command is dropped (only the player's own) */
  dropDice: (appRolls: boolean) => void
  toggleOwnDice: () => void
  /** a situation against the Necrons on the board (its card asks the question; null once closed) */
  puzzle: { id: string } | null
  /** the battle on the board came from a situation, and stays so after its card is closed. It is practice: never
   * autosaved, so the player's own battle is still there to continue. `settings`: the player's own setup, back on leaving */
  practice: { id: string; settings: Settings } | null
  startPuzzle: (id: string) => void
  closePuzzle: () => void
  closeChecklist: (key: string, right: boolean) => void
  closeTeach: () => void
  toggleHints: () => void

  newGame: (s?: Partial<Settings>) => void
  startDeployment: (s?: Partial<Settings>) => void
  placeUnit: (unitId: string) => boolean
  autoDeploy: () => void
  /** Sets up every unit of the player in a deployment preset (all count as placed; each can still be moved). */
  deployPreset: (id: DeployPresetId) => void
  /** start the battle; without `force` an empty Dedicated Transport (removed at the start) is asked about first */
  finishDeployment: (confirmed?: 'start' | 'exposed') => boolean
  quit: () => void
  /** The single entry point for every command from any controller (local UI, AI, future remote).
   * Returns the full result (accepted action or reject code) so a network adapter can answer the sender. */
  submit: (env: CommandEnvelope, opts?: { silent?: boolean; roller?: Roller }) => SubmitResult
  /** Publish a match the pipeline already accepted (host: after `submit`; guest: after verifying the host's action). */
  commitAccepted: (prev: MatchState, r: { match: MatchState; action: ActionRecord }) => void
  /** Host: build a fresh battle for an online match (host seed, default positions) and publish it. */
  startSharedHost: (c: { scenarioId: string; hostSide: PlayerId; guestSide: PlayerId; hostArmy?: ArmyList | null; guestArmy?: ArmyList | null; assignments: PlayerAssignments }) => MatchState
  /** Publish an online match (host start / restore, guest start / snapshot). The viewer's side comes from the local controller. */
  installShared: (match: MatchState, role: 'host' | 'guest', send?: SharedInfo['send']) => void
  /** Local player's command: wraps it in an envelope and goes through `submit`. */
  dispatch: (cmd: Command) => boolean
  /** One AI decision, computed synchronously (tests, and the fallback path). */
  aiStep: () => boolean
  /** One AI decision computed in a Web Worker; a result for a game that has moved on meanwhile is dropped. */
  aiStepAsync: () => Promise<boolean>
  /** after an army is destroyed: the rest of the battle plays itself (the tactical AI also takes the player's turns) */
  playOut: boolean
  setPlayOut: (on: boolean) => void
  /** One decision of the tactical AI for the player's own side, while `playOut` is on. */
  playOutStep: () => Promise<boolean>
  select: (unitId: string | null) => void
  setDraft: (positions: Record<string, Vec>) => void
  clearDraft: () => void
  setGroupDrag: (v: boolean) => void
  toggleMeasure: () => void
  setMeasurePoint: (p: MeasurePoint) => void
  setMeasureRange: (r: number) => void
  clearMeasure: () => void
  undo: () => void
  save: () => void
  load: (key?: string) => boolean
  setSettings: (s: Partial<Settings>) => void
  setMessage: (text: string | null, kind?: 'error' | 'info') => void
  setAim: (targetId: string | null) => void
  selectTerrain: (id: string | null) => void
  toggleLayout: (key: keyof Layout) => void
  editTerrain: (terrain: Terrain[]) => void
  resetTerrain: () => void
  closeReview: () => void
  completeLesson: (id: string) => void
  resetTutorial: () => void
  setShotOptions: (o: Partial<Store['shotOptions']>) => void
  setMoveOptions: (o: Partial<MoveOptions>) => void
  setCustomToken: (profileId: string, dataUrl: string | null) => boolean
}

function loadTokens(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(TOKENS_KEY) ?? '{}')
  } catch {
    return {}
  }
}

/** After a turn or phase change, select the first unit the human can act with. */
function autoSelect(game: GameState, prev: GameState | null, human: PlayerId, selected: string | null): string | null {
  if (actor(game) !== human || game.winner) return selected
  const changed = !prev || prev.phase !== game.phase || prev.activePlayer !== game.activePlayer || actor(prev) !== human
  if (!changed) return selected
  const cur = selected ? game.units.find((u) => u.id === selected) : undefined
  if (cur && cur.owner === human && canActNow(game, cur)) return selected
  return actionableUnits(game, human)[0]?.id ?? selected
}

function loadSettings(): Settings {
  const def: Settings = { human: 'marines', opponent: 'orks', aiLevel: 'standard', explain: 'beginner', tutorial: true, scenarioId: 'training-outpost' }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? normalizeSettings({ ...def, ...JSON.parse(raw) }) : def
  } catch {
    return def
  }
}

/** Valid factions, different from each other, on a board that has both armies. */
export function normalizeSettings(s: Settings): Settings {
  const human = FACTIONS.includes(s.human) ? s.human : 'marines'
  let opponent = FACTIONS.includes(s.opponent) && s.opponent !== human ? s.opponent : human === 'orks' ? 'marines' : 'orks'
  if (opponent === human) opponent = FACTIONS.find((f) => f !== human)!
  const armies = parseArmies(s.armies)
  const sc = scenarioById(s.scenarioId)
  // own army lists play on a board that takes them (Combat Patrol; lists over 1000 points on the 44″×60″ board)
  const lists = [armies[human], armies[opponent]]
  const scenarioId = sc.factions.includes(human) && sc.factions.includes(opponent) && takesLists(sc, lists) ? sc.id : boardForLists(human, opponent, lists)
  return { ...s, human, opponent, scenarioId, armies }
}

/** The army lists that play in a battle with these settings (only the two sides', only on a board that takes them). */
export function battleArmies(s: Settings): Partial<Record<PlayerId, ArmyList>> {
  if (!scenarioById(s.scenarioId).customArmies) return {}
  const out: Partial<Record<PlayerId, ArmyList>> = {}
  for (const f of [s.human, s.opponent]) if (s.armies?.[f]) out[f] = s.armies[f]
  return out
}

/** [west, east]: the lower faction in the standard order stands in the west (Marines vs Orks stays as it always was). */
export const sidesFor = (a: PlayerId, b: PlayerId): [PlayerId, PlayerId] => (FACTIONS.indexOf(a) <= FACTIONS.indexOf(b) ? [a, b] : [b, a])

const persistSettings = (s: Settings) => saveToStorage(SETTINGS_KEY, JSON.stringify(s))

function loadTutorialDone(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(TUTORIAL_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function savedLayouts(): Record<string, unknown> {
  try {
    const v = JSON.parse(localStorage.getItem(TERRAIN_KEY) ?? '{}')
    return v && typeof v === 'object' ? v : {}
  } catch {
    return {}
  }
}

/** Scenario state with the player's saved terrain layout (if valid) and the army lists. Throws when a list does not fit. */
function buildScenario(s: Settings): GameState {
  const sc = scenarioById(s.scenarioId)
  // the 44″×60″ boards change with the map, so a saved layout of the editor is not used there
  // nor on Combat Patrol when another layout than the original (A) is chosen
  const custom = sc.id === 'strike-force' || (sc.id === 'combat-patrol' && s.layoutId && s.layoutId !== 'A') ? null : parseLayout(savedLayouts()[sc.id])
  const g = sc.build(sidesFor(s.human, s.opponent), battleArmies(s), custom ?? undefined, { mapId: s.mapId, layoutId: s.layoutId, primary: s.primary, secondaries: s.secondary === 'none' ? 'none' : { [s.human]: { mode: s.secondary ?? 'tactical', fixed: s.fixedCards } } })
  if (custom) g.terrain = custom
  if (sc.customArmies) {
    // open battle: both armies start in the deployment preset that suits them (the AI first, unaware of the player)
    const ai = other(g, s.human)
    applyPreset(g, ai, recommendedPreset(g, ai), false)
    applyPreset(g, s.human, recommendedPreset(g, s.human), true)
  }
  return g
}

/** `buildScenario`, or the reason it failed (shown on the start screen). */
function tryBuild(s: Settings): { game: GameState } | { error: string } {
  try {
    return { game: buildScenario(s) }
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) }
  }
}

function saveLayout(scenarioId: string, terrain: Terrain[] | null) {
  const all = savedLayouts()
  if (terrain) all[scenarioId] = terrain
  else delete all[scenarioId]
  return saveToStorage(TERRAIN_KEY, JSON.stringify(all))
}

/** Deterministic from the (random) battle seed; chosen here, outside the pure match layer. */
const newGameId = (seed: number) => `g-${(seed >>> 0).toString(36)}`

/**
 * The match that belongs to `game`. If `game` was replaced from outside the pipeline (deployment, tests,
 * a changed human side) a fresh baseline match is built around it, keeping the game id.
 * A shared match is never rebuilt: its `state` is the only truth and cannot be swapped from the UI.
 */
function matchOf(game: GameState, match: MatchState | null, humanSetting: PlayerId): MatchState {
  if (match?.mode === 'shared') return match
  const human = sidesOf(game).includes(humanSetting) ? humanSetting : sidesOf(game)[0]
  if (match && match.state === game && match.assignments[human]?.type === 'local') return match
  return createMatch(game, soloAssignments(human, other(game, human)), { gameId: match?.gameId ?? newGameId(game.rng) })
}

/** Own dice: what the player rolls for their attack, for their other commands (charge, Advance), and against the
 * opponent's attack. */
const ATTACK_KINDS: DieKind[] = ['attacks', 'hit', 'wound', 'damage']
const OWN_KINDS: DieKind[] = [...ATTACK_KINDS, 'charge', 'advance']
const SAVE_KINDS: DieKind[] = ['save', 'fnp']

/** The dice the player rolls for this command: those of the attack it makes or resumes (a re-roll answer, a reaction
 * that closes the window before the attack) go by who attacks, whoever sends the command; the rest by who sends it. */
function diceKinds(s: GameState, cmd: Command, human: PlayerId, commander: PlayerId): DieKind[] {
  const attack = cmd.type === 'shoot' || cmd.type === 'fight' ? cmd : s.pendingReroll?.cmd ?? s.reaction?.attack
  if (attack) return s.units.find((u) => u.id === attack.unitId)?.owner === human ? ATTACK_KINDS : SAVE_KINDS
  return commander === human ? OWN_KINDS : []
}

/** The next handful the player has to roll for this command (null: none, or the command fails anyway — submit says why). */
function askDice(m: MatchState, env: CommandEnvelope, kinds: DieKind[], queues: DiceQueues): DiceAsk | null {
  try {
    return missingDice(seededRoller(m.state.rng), kinds, queues, (r) => apply(m.state, env.command, r))
  } catch {
    return null
  }
}

const tutorialStartOf = (g: GameState): TutorialStart => ({ round: g.round, activePlayer: g.activePlayer, diceCount: g.diceLog.length })

/** Everything that belongs to the battle on the board and would block or mislead the next one if it stayed open. */
const NOTHING_OPEN = { quiz: null, quizPass: false, teach: null, diceAsk: null, diceCarry: null, puzzle: null, practice: null } as const

export const useStore = create<Store>((set, get) => {
  /** The player's own setup: a situation borrows the settings for its two armies and the tabletop mode. */
  const ownSettings = () => get().practice?.settings ?? get().settings
  /** The single-player autosave. A situation leaves the player's own battle in it. */
  const autosave = (m: MatchState) => { if (!get().practice) saveMatch(AUTOSAVE_KEY, m, get().settings.human) }
  /** The match whose next decision belongs to the AI, or null (no battle, setup, review, finished, or a human's turn). */
  const aiMatch = (): MatchState | null => {
    const { game, settings } = get()
    if (!game || get().deploying || get().review || get().quiz || get().diceAsk || get().puzzle || game.winner) return null
    const m = matchOf(game, get().match, settings.human)
    return controllerOf(m).type === 'ai' ? m : null
  }
  const keepExam = (examMemory: ExamMemory) => {
    saveToStorage(EXAM_KEY, JSON.stringify(examMemory))
    set({ examMemory })
  }
  /** Submit the AI's proposal (or force the end of the phase if it has none or seems stuck). */
  const noteAi = (text: string) => set({ aiNotes: [...get().aiNotes, { id: Date.now() + Math.random(), text }].slice(-30) })
  /** Roll a command with the dice the player typed. An attack that pauses for a re-roll keeps the unused ones for later. */
  const rollTyped = (m: MatchState, env: CommandEnvelope, kinds: DieKind[], queues: DiceQueues, note?: string): boolean => {
    const roller = manualRoller(seededRoller(m.state.rng), kinds, queues)
    set({ diceAsk: null, diceCarry: null })
    const r = get().submit(env, { roller, silent: !!note })
    if (r.ok && r.match.state.pendingReroll) set({ diceCarry: roller.left() })
    if (r.ok && note) noteAi(note)
    return r.ok
  }
  /** Own dice for a command of `commander`: ask for the first handful, or roll it with the dice already typed.
   * null: the player rolls nothing here (or own dice are off). */
  const ownDice = (m: MatchState, env: CommandEnvelope, commander: PlayerId, note?: string): 'asked' | boolean | null => {
    const { settings } = get()
    if (!settings.tabletop || !settings.ownDice || get().shared) return null
    const kinds = diceKinds(m.state, env.command, settings.human, commander)
    if (!kinds.length) return null
    const queues = get().diceCarry ?? {}
    const ask = askDice(m, env, kinds, queues)
    if (ask) {
      set({ diceAsk: { env, kinds, queues, ask, ...(note ? { ai: note } : {}) }, teach: null })
      return 'asked'
    }
    return Object.keys(queues).length ? rollTyped(m, env, kinds, queues, note) : null
  }
  const applyAiProposal = (m: MatchState, p: { envelope: CommandEnvelope; decision: AiDecision } | null): boolean => {
    // safeguard against loops: past the limit the phase is ended; a plan the engine refuses gets a legal substitute
    const planned: Command = p && get().aiActionsThisTurn < MAX_AI_ACTIONS_PER_TURN ? p.envelope.command : { type: 'endPhase' }
    const cmd = legalCommand(m.state, planned)
    if (!cmd) return false
    const env = p?.envelope.command === cmd ? p.envelope : nextEnvelope(m, controllerOf(m).playerId, cmd)
    const note = cmd === planned && p ? p.decision.explanation : PLAN_REFUSED
    // tabletop mode: an attack on the player's unit waits until the player names their save, as the defender at a table
    const { settings } = get()
    if (p && settings.tabletop && (cmd.type === 'shoot' || cmd.type === 'fight') && m.state.units.find((u) => u.id === cmd.targetId)?.owner === settings.human && validate(m.state, cmd).ok) {
      const { due: questions, known } = splitKnown(get().examMemory, attackExam(m.state, cmd).filter((q) => q.kind === 'save' || q.kind === 'damage'))
      if (!questions.length) keepExam(leftOut(get().examMemory, known))
      else {
        set({ quiz: { cmd, questions, known, ai: { envelope: env, note } }, teach: null })
        return true
      }
    }
    // own dice: the player's saves against this attack, or the rest of their own attack the AI's answer resumes
    const own = p ? ownDice(m, env, other(m.state, settings.human), note) : null
    if (own === 'asked') return true
    const ok = own ?? get().submit(env).ok
    if (own === null && ok && env.command.type !== 'endPhase' && p) noteAi(note)
    set({ aiActionsThisTurn: get().aiActionsThisTurn + 1, history: [] })
    return ok
  }
  return {
  game: null,
  shared: null,
  settings: loadSettings(),
  selectedUnitId: null,
  draft: {},
  groupDrag: true,
  measuring: false,
  measure: { a: null, b: null, range: 12 },
  message: null,
  match: null,
  history: [],
  aiNotes: [],
  aiActionsThisTurn: 0,
  aiThinking: false,
  playOut: false,
  tutorialDone: loadTutorialDone(),
  tutorialStart: { round: 1, activePlayer: 'marines', diceCount: 0 },
  deploying: null,
  deployHistory: [],
  arriving: null,
  chargeConfirm: null,
  chargeOk: null,
  aimTargetId: null,
  review: null,
  selectedTerrainId: null,
  layout: loadLayout(),
  shotOptions: { profiles: {}, usePistols: false, useAmmoRunts: false },
  moveOptions: { fly: false, swift: false },
  customTokens: loadTokens(),
  quiz: null,
  quizPass: false,
  exam: { right: 0, asked: 0, slips: 0 },
  examMemory: parseMemory(readStorage(EXAM_KEY)),
  teach: null,
  checkSeen: [],
  diceAsk: null,
  diceCarry: null,
  puzzle: null,
  practice: null,

  newGame: (patch = {}) => {
    if (get().shared) return // an online match is left through `leaveRoom`
    const settings = normalizeSettings({ ...ownSettings(), ...patch })
    persistSettings(settings)
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
    const r = seededRoller(seed)
    const built = tryBuild(settings)
    if ('error' in built) return set({ settings, message: { text: built.error, kind: 'error' } })
    const game = startGame(built.game, r)
    const match = createMatch(game, soloAssignments(settings.human, settings.opponent), { gameId: newGameId(seed) })
    saveMatch(AUTOSAVE_KEY, match, settings.human)
    set({ game, match, settings, selectedUnitId: autoSelect(game, null, settings.human, null), draft: {}, history: [], aiNotes: [], message: null, deploying: null, deployHistory: [], review: null, aimTargetId: null, tutorialStart: tutorialStartOf(game), aiActionsThisTurn: 0, measure: { a: null, b: null, range: 12 }, exam: { right: 0, asked: 0, slips: 0 }, ...NOTHING_OPEN })
  },

  /** Guided setup: the human places their units, the AI army stands at the
   * scenario's default positions. Nothing is autosaved until the battle starts,
   * so an existing autosaved game is never replaced by a half-finished setup. */
  startDeployment: (patch = {}) => {
    if (get().shared) return // an online match is left through `leaveRoom`
    const settings = normalizeSettings({ ...ownSettings(), ...patch })
    persistSettings(settings)
    const built = tryBuild(settings)
    if ('error' in built) return set({ settings, message: { text: built.error, kind: 'error' } })
    const game = built.game
    // the AI keeps its Deep Strike units in reserve (44″×60″)
    if (game.deployment) aiReserves(game, settings.opponent)
    // the AI fills its Dedicated Transports (an empty one would be removed before the battle)
    aiEmbark(game, settings.opponent)
    const first = game.units.find((u) => u.owner === settings.human)?.id ?? null
    set({ game, match: null, settings, deploying: { placed: [] }, deployHistory: [], review: null, aimTargetId: null, selectedUnitId: first, draft: {}, history: [], aiNotes: [], message: null, groupDrag: true, measuring: false, aiActionsThisTurn: 0, measure: { a: null, b: null, range: 12 }, exam: { right: 0, asked: 0, slips: 0 }, ...NOTHING_OPEN })
  },

  placeUnit: (unitId) => {
    const { game, deploying, draft, deployHistory } = get()
    const unit = game?.units.find((u) => u.id === unitId)
    if (!game || !deploying || !unit || unit.owner !== get().settings.human) return false
    const why = deploymentProblem(game, unit, draft)
    if (why) {
      set({ message: { text: why, kind: 'error' } })
      return false
    }
    const next = structuredClone(game)
    for (const m of next.units.find((u) => u.id === unitId)!.models) if (draft[m.id]) m.pos = { ...draft[m.id] }
    const placed = [...new Set([...deploying.placed, unitId])]
    const nextUnplaced = next.units.find((u) => u.owner === get().settings.human && !placed.includes(u.id))
    set({ game: next, deploying: { placed }, deployHistory: [...deployHistory, { game, placed: deploying.placed }], draft: {}, message: null, selectedUnitId: nextUnplaced?.id ?? unitId })
    return true
  },

  autoDeploy: () => {
    const { game, deploying, settings } = get()
    if (!game || !deploying) return
    set({ draft: {} })
    for (const u of game.units) if (u.owner === settings.human && !deploying.placed.includes(u.id)) get().placeUnit(u.id)
  },

  deployPreset: (id) => {
    const { game, deploying, deployHistory, settings } = get()
    if (!game || !deploying) return
    const res = deployWithPreset(game, settings.human, id, true)
    const next = structuredClone(game)
    for (const u of next.units) if (u.owner === settings.human) for (const m of u.models) if (res.positions[m.id]) m.pos = { ...res.positions[m.id] }
    const placed = next.units.filter((u) => u.owner === settings.human).map((u) => u.id)
    set({
      game: next,
      deploying: { placed },
      deployHistory: [...deployHistory, { game, placed: deploying.placed }],
      draft: {},
      message: res.followed ? null : { text: tr('The army is too dense for this formation: the units stand as close together as possible.'), kind: 'info' },
    })
  },

  finishDeployment: (confirmed) => {
    const { game, deploying, settings } = get()
    if (!game || !deploying) return false
    const issues = deploymentIssues(game, settings.human, deploying.placed)
    if (issues.length) {
      set({ message: { text: issues[0], kind: 'error' } })
      return false
    }
    // an empty Dedicated Transport is removed when the battle starts: its points are lost, so ask first
    const empty = confirmed || settings.explain === 'minimal' ? [] : emptyDedicated(game, settings.human)
    if (empty.length) {
      set({ chargeConfirm: { kind: 'start', unitId: empty[0].id, why: empty.map((t) => tr('{transport} has nobody inside: a Dedicated Transport without passengers is removed before the battle.', { transport: quote(t.name) })) } })
      return false
    }
    // units the enemy could destroy before they do anything, if it goes first
    const ask = confirmed !== 'exposed' && settings.explain !== 'minimal' && !(settings.tabletop && settings.hideHints)
    const exposed = ask ? deploymentWarning(game, settings.human) : null
    if (exposed) {
      set({ chargeConfirm: { kind: 'exposed', ...exposed } })
      return false
    }
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
    const started = startGame(game, seededRoller(seed))
    const match = createMatch(started, soloAssignments(settings.human, settings.opponent), { gameId: newGameId(seed) })
    saveMatch(AUTOSAVE_KEY, match, settings.human)
    set({ game: started, match, deploying: null, deployHistory: [], selectedTerrainId: null, draft: {}, history: [], message: null, selectedUnitId: autoSelect(started, null, settings.human, null), tutorialStart: tutorialStartOf(started) })
    return true
  },

  quit: () => set({ game: null, match: null, shared: null, settings: get().shared?.prevSettings ?? ownSettings(), selectedUnitId: null, draft: {}, history: [], deploying: null, deployHistory: [], review: null, aimTargetId: null, ...NOTHING_OPEN }),

  submit: (env, opts) => {
    const { game, settings } = get()
    if (!game) return { ok: false, code: 'illegal', reason: tr('The game has not started.') }
    if (get().shared?.role === 'guest') return { ok: false, code: 'unauthorized', reason: tr('Only the room host executes commands.') }
    if (get().deploying) {
      const reason = tr('First finish placing the army.')
      set({ message: { text: reason, kind: 'error' } })
      return { ok: false, code: 'illegal', reason }
    }
    const prev = matchOf(game, get().match, settings.human)
    const r = submitCommand(prev, env, opts?.roller)
    if (!r.ok) {
      set(opts?.silent ? { match: prev } : { match: prev, message: { text: r.reason, kind: 'error' } })
      return r
    }
    get().commitAccepted(prev, r)
    return r
  },

  commitAccepted: (prev, r) => {
    const { settings, history } = get()
    const next = r.match.state
    // Undo policy lives in the match layer; here we only keep the snapshots.
    const undoable = isLocallyUndoable(r.action, r.match)
    const turnChanged = next.activePlayer !== prev.state.activePlayer
    const lastId = prev.state.diceLog.at(-1)?.id ?? 0
    const attacked = next.diceLog.some((d) => d.id > lastId && d.steps.some((x) => x.meta?.kind === 'hit'))
    const review = attacked && settings.explain !== 'minimal' ? { afterId: lastId } : get().review
    const selectedUnitId = autoSelect(next, prev.state, settings.human, get().selectedUnitId)
    set({
      game: next,
      match: r.match,
      selectedUnitId,
      history: undoable ? [...history, prev].slice(-30) : [],
      draft: {},
      moveOptions: { fly: false, swift: false },
      message: null,
      aimTargetId: null,
      review,
      aiActionsThisTurn: turnChanged ? 0 : get().aiActionsThisTurn,
    })
    // single-player autosave, or (host only) the online match's own save; a guest saves nothing
    if (r.match.mode === 'shared') {
      if (get().shared?.role === 'host') saveMatch(MP_SAVE_KEY, r.match, settings.human)
    } else autosave(r.match)
  },

  startSharedHost: ({ scenarioId, hostSide, guestSide, hostArmy, guestArmy, assignments }) => {
    // each player's own list from the lobby (none = the training roster); own lists play on the Combat Patrol board
    const armies: Partial<Record<PlayerId, ArmyList>> = {}
    if (hostArmy) armies[hostSide] = hostArmy
    if (guestArmy) armies[guestSide] = guestArmy
    const settings = normalizeSettings({ ...get().settings, human: hostSide, opponent: guestSide, scenarioId, armies })
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
    const game = startGame(buildScenario(settings), seededRoller(seed))
    const match = createMatch(game, assignments, { gameId: newGameId(seed), mode: 'shared' })
    get().installShared(match, 'host')
    saveMatch(MP_SAVE_KEY, match, hostSide)
    return match
  },

  installShared: (match, role, send = null) => {
    const prev = get().shared?.prevSettings ?? get().settings
    const me = localPlayerOf(match)
    const human = (Object.keys(match.assignments) as PlayerId[]).find((s) => match.assignments[s].playerId === me?.playerId) ?? sidesOf(match.state)[0]
    const settings: Settings = { ...prev, human, opponent: other(match.state, human), scenarioId: match.state.scenarioId, tutorial: false }
    const same = get().match?.gameId === match.gameId
    set({
      game: match.state, match, shared: { role, send, prevSettings: prev }, settings,
      selectedUnitId: same ? get().selectedUnitId : autoSelect(match.state, null, human, null),
      draft: {}, history: [], aiNotes: [], message: null, deploying: null, deployHistory: [], review: null, aimTargetId: null,
      tutorialStart: tutorialStartOf(match.state), aiActionsThisTurn: 0,
      ...(same ? {} : { measure: { a: null, b: null, range: 12 } }),
    })
  },

  toggleReserve: (unitId) => {
    const { game, deploying, deployHistory, settings } = get()
    if (!game || !deploying) return
    const next = structuredClone(game)
    const inReserve = next.reserves?.some((u) => u.id === unitId)
    if (inReserve) {
      fromReserve(next, unitId)
      set({ game: next, deploying: { placed: deploying.placed.filter((id) => id !== unitId) }, deployHistory: [...deployHistory, { game, placed: deploying.placed }], selectedUnitId: unitId, message: { text: tr('The unit is back on the field — place it.'), kind: 'info' } })
      return
    }
    const u = next.units.find((x) => x.id === unitId)
    if (!u || u.owner !== settings.human) return
    const why = reserveProblem(next, u)
    if (why) return set({ message: { text: why, kind: 'error' } })
    toReserve(next, unitId)
    const nextUnit = next.units.find((x) => x.owner === settings.human && !deploying.placed.includes(x.id))?.id ?? next.units.find((x) => x.owner === settings.human)?.id ?? null
    set({ game: next, deploying: { placed: deploying.placed.filter((id) => id !== unitId) }, deployHistory: [...deployHistory, { game, placed: deploying.placed }], draft: {}, selectedUnitId: nextUnit, message: { text: tr('“{name}” is in Strategic Reserves: it arrives on the battlefield from round 2.', { name: u.name }), kind: 'info' } })
  },

  startArrival: (unitId, rapid = false) => set({ arriving: unitId ? { unitId, rapid } : null, measuring: false, message: unitId ? { text: rapid ? tr('Click the board where to set up the unit: Rapid Ingress places it at the edge (within 6″), more than 8″ from enemies.') : tr('Click the board where to set up the unit: at the edge (within 6″) or, with Deep Strike, anywhere — more than 8″ from enemies.'), kind: 'info' } : null }),

  startDisembark: (unitId) => set({ arriving: unitId ? { unitId, rapid: false, disembark: true } : null, measuring: false, message: unitId ? { text: tr('Click the board on the side of the transport where the unit should get out: it is set up wholly within 3″ of the transport.'), kind: 'info' } : null }),

  embarkBeforeBattle: (unitId, transportId) => {
    const { game, deploying, deployHistory } = get()
    if (!game || !deploying) return
    const next = structuredClone(game)
    const u = next.units.find((x) => x.id === unitId), t = next.units.find((x) => x.id === transportId)
    if (!u || !t) return
    const why = carryProblem(next, u, t)
    if (why) return set({ message: { text: why, kind: 'error' } })
    embark(next, unitId, transportId, true)
    const nextUnit = next.units.find((x) => x.owner === u.owner && !deploying.placed.includes(x.id))?.id ?? transportId
    set({ game: next, deploying: { placed: deploying.placed.filter((id) => id !== unitId) }, deployHistory: [...deployHistory, { game, placed: deploying.placed }], draft: {}, selectedUnitId: nextUnit, message: { text: tr('{name} starts the battle inside {transport}.', { name: quote(u.name), transport: quote(t.name) }), kind: 'info' } })
  },

  leaveTransport: (unitId) => {
    const { game, deploying, deployHistory } = get()
    if (!game || !deploying) return
    const next = structuredClone(game)
    leaveBeforeBattle(next, unitId)
    set({ game: next, deployHistory: [...deployHistory, { game, placed: deploying.placed }], selectedUnitId: unitId, message: { text: tr('The unit got out of the transport — set it up.'), kind: 'info' } })
  },

  arriveAt: (p) => {
    const { game, arriving } = get()
    if (!game || !arriving) return
    if (arriving.disembark) {
      const inside = game.embarked?.find((x) => x.id === arriving.unitId)
      if (!inside) return set({ arriving: null })
      const pos = disembarkSpot(game, inside, p)
      if (!pos) return set({ message: { text: tr('The unit cannot get out on that side: every model must be wholly within 3″ of the transport, not next to enemies.'), kind: 'error' } })
      set({ arriving: null, message: null })
      get().dispatch({ type: 'disembark', unitId: inside.id, positions: pos })
      return
    }
    const u = game.reserves?.find((x) => x.id === arriving.unitId)
    if (!u) return set({ arriving: null })
    const positions = arrivalSpot(game, u, p, arriving.rapid)
    if (!positions) return set({ message: { text: tr('The unit cannot be set up near this point: it must be at the board edge (within 6″) and more than 8″ from enemies.'), kind: 'error' } })
    set({ arriving: null, message: null })
    get().dispatch({ type: 'arrive', unitId: u.id, positions, rapid: arriving.rapid || undefined })
  },

  confirmCharge: (go) => {
    const c = get().chargeConfirm
    if (c?.kind === 'start' || c?.kind === 'exposed') {
      // “Back”: select the transport, so its panel (who can get in) is right there, or the unit most at risk
      set(go ? { chargeConfirm: null } : { chargeConfirm: null, selectedUnitId: c.unitId })
      if (go) get().finishDeployment(c.kind)
      return
    }
    if (c?.kind === 'disembark') {
      set({ chargeConfirm: null, chargeOk: go ? `disembark:${c.unitId}` : null })
      if (go && c.cmd) get().dispatch(c.cmd)
      // “Choose another side”: the next click on the board sets the unit up there
      else get().startDisembark(c.unitId)
      return
    }
    set({ chargeConfirm: null, chargeOk: go && c ? (c.kind === 'advance' ? `advance:${c.unitId}` : c.unitId) : null })
    if (go && c) get().dispatch(c.kind === 'advance' ? { type: 'declareAdvance', unitId: c.unitId } : { type: 'declareCharge', unitId: c.unitId })
  },

  dispatch: (cmd) => {
    const { game, settings } = get()
    if (!game) return false
    // the question of a situation is about this very position: nothing moves until its card is closed
    if (get().puzzle) {
      set({ message: { text: tr('First answer the question on the card, then choose “Play on from this position”.'), kind: 'info' } })
      return false
    }
    const table = !!settings.tabletop && !get().shared
    // tabletop mode: before an attack the player names the rolls (once; `resolveQuiz` sends it again with the pass)
    if (table && (cmd.type === 'shoot' || cmd.type === 'fight' || cmd.type === 'declareCharge') && validate(game, cmd).ok) {
      if (get().quizPass) set({ quizPass: false })
      else {
        const asked = cmd.type === 'declareCharge' ? chargeExam(game, cmd.unitId) : attackExam(game, cmd)
        // the eye test first: the target of a shot, or the nearest enemy of a charge
        const eyeOn = cmd.type === 'shoot' ? cmd.targetId : cmd.type === 'declareCharge' ? asked[0]?.key.split('|')[1] : undefined
        const eye = eyeOn ? distanceQuestion(game, cmd.unitId, eyeOn) : null
        const { due: questions, known } = splitKnown(get().examMemory, eye && asked.length ? [eye, ...asked] : asked)
        // everything is known: the card still opens, with the numbers and one click to roll
        if (questions.length || known.length) {
          set({ quiz: { cmd, questions, known, notes: katahNotes(game, cmd) }, teach: null })
          return false
        }
      }
    }
    // tabletop mode: no question before a risky charge or Advance; the teacher explains it afterwards
    const risk = table && validate(game, cmd).ok ? (() => {
      const unit = 'unitId' in cmd ? game.units.find((u) => u.id === cmd.unitId) : undefined
      return unit && (cmd.type === 'declareCharge' ? chargeWarning(game, unit) : cmd.type === 'declareAdvance' ? advanceWarning(game, unit) : null)
    })() : null
    // a charge the forecast advises against: ask first (not in the «minimal» explanation mode)
    if (cmd.type === 'declareCharge' && settings.explain !== 'minimal' && !table && validate(game, cmd).ok) {
      if (get().chargeOk === cmd.unitId) set({ chargeOk: null })
      else {
        const unit = game.units.find((u) => u.id === cmd.unitId)
        const warning = unit && chargeWarning(game, unit)
        if (warning) {
          set({ chargeConfirm: { unitId: cmd.unitId, why: warning.why } })
          return false
        }
      }
    }
    // an Advance that costs the unit its shooting: ask first too
    if (cmd.type === 'declareAdvance' && settings.explain !== 'minimal' && !table && validate(game, cmd).ok) {
      if (get().chargeOk === `advance:${cmd.unitId}`) set({ chargeOk: null })
      else {
        const unit = game.units.find((u) => u.id === cmd.unitId)
        const warning = unit && advanceWarning(game, unit)
        if (warning) {
          set({ chargeConfirm: { kind: 'advance', unitId: cmd.unitId, why: warning.why } })
          return false
        }
      }
    }
    // getting out of a transport where the unit is shot down or has nobody to shoot: ask first too
    if (cmd.type === 'disembark' && settings.explain !== 'minimal' && !(settings.tabletop && settings.hideHints) && validate(game, cmd).ok) {
      if (get().chargeOk === `disembark:${cmd.unitId}`) set({ chargeOk: null })
      else {
        const warning = disembarkWarning(game, cmd.unitId, cmd.positions)
        if (warning) {
          set({ chargeConfirm: { kind: 'disembark', unitId: cmd.unitId, why: warning.why, cmd } })
          return false
        }
      }
    }
    const m = matchOf(game, get().match, settings.human)
    const me = localPlayerOf(m)
    if (!me) return false
    const env = nextEnvelope(m, me.playerId, cmd)
    // split fire: the choice of weapons was for this volley only
    if (cmd.type === 'shoot' && get().shotOptions.weapons) set({ shotOptions: { ...get().shotOptions, weapons: undefined } })
    const shared = get().shared
    // a guest never applies anything: the host decides, the accepted action comes back
    if (shared?.role === 'guest') return !!shared.send && shared.send(env)
    // own dice: the first handful the player has to roll (none: nothing of theirs is rolled)
    const own = table ? ownDice(m, env, settings.human) : null
    if (own === 'asked') return false
    if (own !== null) return own
    const r = get().submit(env)
    if (table && !r.ok) {
      // the teacher: what is wrong, the rule, and how to check it at the table
      const { exam } = get()
      set({ message: null, teach: { kind: 'error', lines: [r.reason, PHASE_HELP[game.phase].long, TABLE_TIP[game.phase]] }, exam: { ...exam, slips: exam.slips + 1 } })
    } else if (r.ok && risk) set({ teach: { kind: 'tip', lines: risk.why } })
    return r.ok
  },

  resolveQuiz: (go, picks = {}) => {
    const q = get().quiz
    if (q?.known?.length && (go || q.ai)) keepExam(leftOut(get().examMemory, q.known))
    if (q?.ai) {
      // the opponent's attack is rolled whatever the answers were (a stale one is dropped: the AI decides again)
      set({ quiz: null })
      // own dice: the player rolls the saves of their unit
      const { settings } = get()
      if (ownDice(matchOf(get().game!, get().match, settings.human), q.ai.envelope, settings.opponent, q.ai.note) !== null) return
      if (get().submit(q.ai.envelope, { silent: true }).ok)
        set({ aiNotes: [...get().aiNotes, { id: Date.now() + Math.random(), text: q.ai.note }].slice(-30) })
      return
    }
    set({ quiz: null, quizPass: go && !!q })
    if (go && q) get().dispatch(q.questions.reduce((c, x) => (x.patch && x.key in picks ? x.patch(c, picks[x.key]) : c), q.cmd))
  },
  forgetExam: () => {
    keepExam({})
    const quiz = get().quiz
    if (quiz?.known?.length) set({ quiz: { ...quiz, questions: [...quiz.questions, ...quiz.known], known: [] } })
  },
  answerExam: (right, key) => {
    const e = get().exam
    if (key) keepExam(remember(get().examMemory, key, right))
    set({ exam: { ...e, asked: e.asked + 1, right: e.right + (right ? 1 : 0) } })
  },
  closeTeach: () => set({ teach: null }),
  closeChecklist: (key, right) => {
    get().answerExam(right)
    set({ checkSeen: [...get().checkSeen, key].slice(-40) })
  },
  toggleHints: () => get().setSettings({ hideHints: !get().settings.hideHints }),
  toggleOwnDice: () => get().setSettings({ ownDice: !get().settings.ownDice }),
  startPuzzle: (id) => {
    const p = puzzleById(id)
    if (!p || get().shared) return
    const game = p.build()
    const own = ownSettings()
    const settings = normalizeSettings({ ...own, ...p.sides, scenarioId: 'strike-force', tabletop: true })
    const match = createMatch(game, soloAssignments(settings.human, settings.opponent), { gameId: newGameId(game.rng) })
    set({ game, match, settings, puzzle: { id }, practice: { id, settings: own }, selectedUnitId: autoSelect(game, null, settings.human, null), draft: {}, history: [], aiNotes: [], message: null, deploying: null, deployHistory: [], review: null, aimTargetId: null, tutorialStart: tutorialStartOf(game), aiActionsThisTurn: 0, quiz: null, teach: null, diceAsk: null, diceCarry: null })
  },
  closePuzzle: () => set({ puzzle: null }),
  enterDice: (values) => {
    const d = get().diceAsk
    const { game, settings } = get()
    if (!d || !game) return
    const queues = { ...d.queues, [d.ask.key]: [...(d.queues[d.ask.key] ?? []), ...values] }
    const m = matchOf(game, get().match, settings.human)
    const ask = askDice(m, d.env, d.kinds, queues)
    if (ask) return set({ diceAsk: { ...d, queues, ask } })
    rollTyped(m, d.env, d.kinds, queues, d.ai)
  },
  dropDice: (appRolls) => {
    const d = get().diceAsk
    if (!d) return
    set({ diceAsk: null, diceCarry: null })
    if (!appRolls && !d.ai) return
    const r = get().submit(d.env, { silent: !!d.ai })
    if (r.ok && d.ai) noteAi(d.ai)
  },

  /** One AI decision; returns false when the deciding side is not AI-controlled. */
  aiStep: () => {
    const m = aiMatch()
    return m ? applyAiProposal(m, aiProposal(m, get().settings.aiLevel)) : false
  },

  aiStepAsync: async () => {
    if (get().aiThinking) return false
    const m = aiMatch()
    if (!m) return false
    const game = get().game
    set({ aiThinking: true })
    let decision: AiDecision | null
    try {
      decision = await decideAsync(m.state, get().settings.aiLevel)
    } finally {
      set({ aiThinking: false })
    }
    // the game moved on while the AI was thinking (undo, quit, a new battle): this answer is for an old state
    if (get().game !== game) return false
    const now = aiMatch()
    if (!now || now.state !== m.state) return false
    return applyAiProposal(now, decision && { envelope: nextEnvelope(now, controllerOf(now).playerId, decision.cmd), decision })
  },

  setPlayOut: (playOut) => set({ playOut }),

  playOutStep: async () => {
    const game = get().game
    const human = get().settings.human
    if (!game || game.winner || get().aiThinking || get().shared || actor(game) !== human) return false
    set({ aiThinking: true })
    let decision: AiDecision | null
    try {
      decision = await decideAsync(game, 'standard')
    } finally {
      set({ aiThinking: false })
    }
    // the game moved on meanwhile (undo, quit, a new battle)
    if (!decision || get().game !== game) return false
    const m = matchOf(game, get().match, human)
    const me = localPlayerOf(m)
    const cmd = legalCommand(m.state, decision.cmd)
    return !!me && !!cmd && get().submit(nextEnvelope(m, me.playerId, cmd)).ok
  },

  setAim: (aimTargetId) => set({ aimTargetId }),
  selectTerrain: (selectedTerrainId) => set({ selectedTerrainId }),
  toggleLayout: (key) => {
    const layout = { ...get().layout, [key]: !get().layout[key] }
    saveToStorage(LAYOUT_KEY, JSON.stringify(layout))
    set({ layout })
  },
  /** Setup only: replace the terrain layout (undoable) and remember it for this scenario. */
  editTerrain: (terrain) => {
    const { game, deploying, deployHistory } = get()
    if (!game || !deploying) return
    const next = { ...game, terrain }
    const ok = saveLayout(game.scenarioId, terrain)
    set({ game: next, deployHistory: [...deployHistory, { game, placed: deploying.placed }], message: ok ? null : { text: tr('Could not remember the layout: storage is unavailable.'), kind: 'error' } })
  },
  resetTerrain: () => {
    const g = get().game
    if (!g || !get().deploying) return
    saveLayout(g.scenarioId, null)
    get().editTerrain(scenarioById(g.scenarioId).build().terrain)
    saveLayout(g.scenarioId, null)
    set({ selectedTerrainId: null })
  },
  closeReview: () => set({ review: null }),
  select: (unitId) => set({ selectedUnitId: unitId, draft: {}, aimTargetId: null, shotOptions: { profiles: {}, usePistols: false, useAmmoRunts: false }, moveOptions: { fly: false, swift: false } }),
  setDraft: (positions) => set({ draft: { ...get().draft, ...positions } }),
  clearDraft: () => set({ draft: {} }),
  setGroupDrag: (v) => set({ groupDrag: v }),
  toggleMeasure: () => set({ measuring: !get().measuring, measure: { ...get().measure, a: null, b: null } }),
  setMeasurePoint: (p) => {
    const m = get().measure
    set({ measure: !m.a || m.b ? { ...m, a: p, b: null } : { ...m, b: p } })
  },
  setMeasureRange: (range) => set({ measure: { ...get().measure, range } }),
  clearMeasure: () => set({ measure: { ...get().measure, a: null, b: null } }),

  undo: () => {
    const dh = get().deployHistory
    if (get().deploying) {
      if (!dh.length) return
      const prev = dh[dh.length - 1]
      if (prev.game.terrain !== get().game?.terrain) saveLayout(prev.game.scenarioId, prev.game.terrain)
      set({ game: prev.game, deploying: { placed: prev.placed }, deployHistory: dh.slice(0, -1), draft: {}, message: { text: tr('Placement cancelled.'), kind: 'info' } })
      return
    }
    const h = get().history
    if (!h.length) return
    const prev = h[h.length - 1]
    const cur = get().match
    if (cur && !undoTo(cur, prev)) {
      set({ message: { text: tr('Accepted actions cannot be undone in a shared game.'), kind: 'error' } })
      return
    }
    set({ game: prev.state, match: prev, history: h.slice(0, -1), draft: {}, message: { text: tr('Action undone.'), kind: 'info' } })
    autosave(prev)
  },

  save: () => {
    const g = get().game
    if (!g) return
    if (get().deploying) {
      set({ message: { text: tr('Saving is available after the battle starts.'), kind: 'error' } })
      return
    }
    const shared = get().shared
    if (shared) {
      set({ message: shared.role === 'host' ? { text: tr('An online game is saved automatically after every action.'), kind: 'info' } : { text: tr('The game is saved by the room host.'), kind: 'info' } })
      return
    }
    const ok = saveMatch(MANUAL_KEY, matchOf(g, get().match, get().settings.human), get().settings.human)
    set({ message: ok ? { text: tr('Game saved.'), kind: 'info' } : { text: tr('Could not save (storage is unavailable).'), kind: 'error' } })
  },

  load: (key = MANUAL_KEY) => {
    if (get().shared) {
      set({ message: { text: tr('Loading is unavailable in an online game.'), kind: 'error' } })
      return false
    }
    const r = deserialize(readStorage(key))
    if (!r.ok) {
      set({ message: { text: r.reason, kind: 'error' } })
      return false
    }
    const s = r.file.state
    const own = ownSettings()
    const human = r.file.human && sidesOf(s).includes(r.file.human) ? r.file.human : own.human
    const settings = sidesOf(s).includes(human) ? { ...own, human, opponent: other(s, human) } : { ...own, human: sidesOf(s)[0], opponent: sidesOf(s)[1] }
    set({ game: s, match: { ...r.file.match, state: s }, settings, selectedUnitId: autoSelect(s, null, settings.human, null), draft: {}, history: [], deploying: null, deployHistory: [], review: null, aimTargetId: null, aiActionsThisTurn: 0, message: { text: tr('Game loaded.'), kind: 'info' }, ...NOTHING_OPEN })
    return true
  },

  setSettings: (patch) => {
    const shared = get().shared
    if (shared) {
      // in an online match the sides and scenario are fixed; only preferences change, and the stored single-player setup is kept
      const { human: _h, opponent: _o, scenarioId: _s, ...rest } = patch
      const base = { ...shared.prevSettings, ...rest }
      persistSettings(base)
      set({ settings: { ...get().settings, ...rest }, shared: { ...shared, prevSettings: base } })
      return
    }
    const practice = get().practice
    if (practice) {
      // a situation keeps its own armies; a preference changed in it (hints, own dice) also goes to the player's setup
      const own = normalizeSettings({ ...practice.settings, ...patch })
      persistSettings(own)
      set({ settings: { ...get().settings, ...patch }, practice: { ...practice, settings: own } })
      return
    }
    const settings = normalizeSettings({ ...get().settings, ...patch })
    persistSettings(settings)
    set({ settings })
  },
  setMessage: (text, kind = 'info') => set({ message: text ? { text, kind } : null }),
  completeLesson: (id) => {
    const g = get().game
    const done = [...new Set([...get().tutorialDone, id])]
    saveToStorage(TUTORIAL_KEY, JSON.stringify(done))
    set({ tutorialDone: done, tutorialStart: g ? tutorialStartOf(g) : get().tutorialStart })
  },
  resetTutorial: () => {
    const g = get().game
    saveToStorage(TUTORIAL_KEY, '[]')
    set({ tutorialDone: [], tutorialStart: g ? tutorialStartOf(g) : get().tutorialStart })
  },
  setShotOptions: (o) => set({ shotOptions: { ...get().shotOptions, ...o } }),
  setMoveOptions: (o) => set({ moveOptions: { ...get().moveOptions, ...o }, draft: {} }),
  setCustomToken: (profileId, dataUrl) => {
    const next = { ...get().customTokens }
    if (dataUrl) next[profileId] = dataUrl
    else delete next[profileId]
    const ok = saveToStorage(TOKENS_KEY, JSON.stringify(next))
    set({ customTokens: next, message: ok ? null : { text: tr('Could not save the photo: the browser storage is full.'), kind: 'error' } })
    return ok
  },
}
})
