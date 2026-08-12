import type { Grade, Problem } from './types'

/**
 * Expanding intervals, in days. Deliberately coarse — the point is that a
 * review takes ~90 seconds (recall the pattern, check yourself), so the
 * schedule only has to be roughly right to beat forgetting.
 */
export const SRS_INTERVALS = [1, 3, 7, 16, 35, 90]

/** Keep the daily queue survivable. A backlog you dread is a backlog you abandon. */
export const DAILY_REVIEW_CAP = 10

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  const a = new Date(from + 'T00:00:00Z').getTime()
  const b = new Date(to + 'T00:00:00Z').getTime()
  return Math.round((b - a) / 86_400_000)
}

/**
 * Apply a grade. `again` resets to the shortest interval, `hard` repeats the
 * current one, `good` advances. Returns a new problem — never mutates.
 */
export function applyGrade(problem: Problem, grade: Grade): Problem {
  const last = SRS_INTERVALS.length - 1
  let box = problem.box
  let lapses = problem.lapses

  if (grade === 'again') {
    box = 0
    lapses += 1
  } else if (grade === 'good') {
    box = Math.min(box + 1, last)
  }

  return {
    ...problem,
    box,
    lapses,
    dueDate: addDays(today(), SRS_INTERVALS[box]),
    reviews: [...problem.reviews, { date: today(), grade }],
  }
}

/** Everything due today or overdue, oldest-due first, capped. */
export function dueToday(problems: Problem[]): Problem[] {
  const now = today()
  return problems
    .filter((p) => p.dueDate && p.dueDate <= now)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, DAILY_REVIEW_CAP)
}

export function dueCount(problems: Problem[]): number {
  const now = today()
  return problems.filter((p) => p.dueDate && p.dueDate <= now).length
}

/** How well is this one sticking? Drives the "shaky" list. */
export function retention(problem: Problem): number | null {
  if (problem.reviews.length === 0) return null
  const good = problem.reviews.filter((r) => r.grade === 'good').length
  return good / problem.reviews.length
}
