export type Difficulty = 'Easy' | 'Medium' | 'Hard'
export type Grade = 'again' | 'hard' | 'good'

export interface Review {
  date: string
  grade: Grade
}

export interface Problem {
  id: string
  title: string
  url: string
  difficulty: Difficulty
  /** Pattern tags, e.g. "two pointers", "monotonic stack". */
  patterns: string[]
  /** One-line restatement of the problem, so review works without opening LeetCode. */
  statement: string

  /** The single most valuable field: what in the problem should have told you the pattern? */
  trigger: string
  /** The approach in English, 3-5 bullets. Not code. */
  approach: string
  /** One sentence. The "aha". */
  insight: string
  timeComplexity: string
  spaceComplexity: string
  /** Where you got stuck, or the bug you hit. Builds your personal blind-spot list. */
  stuck: string

  solvedUnaided: boolean
  /** 1-5, your own read on how solid this feels. */
  confidence: number
  code: string
  language: string

  dateSolved: string
  /** Index into SRS_INTERVALS. */
  box: number
  dueDate: string
  reviews: Review[]
  lapses: number
}

export function emptyProblem(): Problem {
  return {
    id: crypto.randomUUID(),
    title: '',
    url: '',
    difficulty: 'Medium',
    patterns: [],
    statement: '',
    trigger: '',
    approach: '',
    insight: '',
    timeComplexity: '',
    spaceComplexity: '',
    stuck: '',
    solvedUnaided: true,
    confidence: 3,
    code: '',
    language: 'python',
    dateSolved: new Date().toISOString().slice(0, 10),
    box: 0,
    dueDate: '',
    reviews: [],
    lapses: 0,
  }
}
