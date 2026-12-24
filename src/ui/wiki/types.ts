// The in-app wiki: articles made of cards, and a quiz per section. The texts are written in our own words from the
// sources named on each section; where the trainer plays a rule differently, the card says so in `trainer`.

export interface WikiCard {
  id: string
  /** translated name; the official English one is shown beside it */
  name: string
  nameEn: string
  /** price in CP, when the card has one ("1", "1 + 1") */
  cp?: string
  /** when it can be used */
  when: string
  /** what it does */
  effect: string
  /** how it comes back: how often it can be used and what makes it usable again */
  recharge?: string
  /** when it pays off at the table */
  tip?: string
  /** how the trainer differs from the tabletop rule (simplified or not implemented) */
  trainer?: string
}

export interface WikiQuestion {
  id: string
  ask: string
  options: string[]
  /** index of the right option as written here (the page shuffles them) */
  answer: number
  why: string
}

export interface WikiSection {
  id: string
  title: string
  intro: string[]
  cards: WikiCard[]
  quiz: WikiQuestion[]
  source: { label: string; url: string }
}
