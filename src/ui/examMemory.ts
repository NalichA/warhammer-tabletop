import type { ExamKind, ExamQuestion } from './examQuestions'

// What the player already knows in the tabletop exam. The same few numbers come up in every volley, so a question answered
// right several times in a row is no longer asked: its answer is shown instead. It comes back once in a while, and a
// mistake brings it back at once.

export interface KnownAnswer {
  /** right answers in a row */
  streak: number
  /** attacks it was left out of since it was asked last */
  skipped: number
}
/** by the question's key: the same numbers are the same question */
export type ExamMemory = Record<string, KnownAnswer>

/** Right answers in a row after which a question counts as known. */
export const KNOWN_STREAK = 3
/** A known question is asked again after being left out this many times. */
export const REFRESH_AFTER = 10

/** Rules with a fixed answer. A distance by eye and a charge are measured anew each time, the Mastery is a choice. */
const LEARNABLE: ExamKind[] = ['hit', 'wound', 'save', 'damage']

const isKnown = (m: ExamMemory, q: ExamQuestion) => {
  const k = m[q.key]
  return LEARNABLE.includes(q.kind) && !!k && k.streak >= KNOWN_STREAK && k.skipped < REFRESH_AFTER
}

/** The questions to ask now, and those the player knows. */
export function splitKnown(m: ExamMemory, questions: ExamQuestion[]): { due: ExamQuestion[]; known: ExamQuestion[] } {
  return { due: questions.filter((q) => !isKnown(m, q)), known: questions.filter((q) => isKnown(m, q)) }
}

/** After an answer. */
export const remember = (m: ExamMemory, key: string, right: boolean): ExamMemory =>
  ({ ...m, [key]: { streak: right ? (m[key]?.streak ?? 0) + 1 : 0, skipped: 0 } })

/** After an attack rolled without asking these. */
export const leftOut = (m: ExamMemory, known: ExamQuestion[]): ExamMemory =>
  ({ ...m, ...Object.fromEntries(known.map((q) => [q.key, { ...m[q.key], skipped: m[q.key].skipped + 1 }])) })

/** The memory as it was saved: anything else in the storage is ignored. */
export function parseMemory(raw: string | null): ExamMemory {
  try {
    const v: unknown = JSON.parse(raw ?? '{}')
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {}
    return Object.fromEntries(Object.entries(v).filter(([, k]) => Number.isInteger(k?.streak) && Number.isInteger(k?.skipped)))
  } catch {
    return {}
  }
}
