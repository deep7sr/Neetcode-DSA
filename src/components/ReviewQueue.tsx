import { useMemo, useState } from 'react'
import type { Grade, Problem } from '../lib/types'
import { SRS_INTERVALS, applyGrade, dueToday } from '../lib/srs'

interface Props {
  problems: Problem[]
  onGrade: (problem: Problem) => void
}

/**
 * The home screen, on purpose. Progress bars are dopamine; the queue is the job.
 *
 * A review is a *recall* exercise, not a re-solve: you say the pattern, the
 * trigger and the complexity out loud, then reveal and check. ~90 seconds.
 * Re-solving only happens when you graded yourself "Blank".
 */
export function ReviewQueue({ problems, onGrade }: Props) {
  const queue = useMemo(() => dueToday(problems), [problems])
  const [revealed, setRevealed] = useState(false)

  const current = queue[0]

  if (!current) {
    return (
      <div className="card empty">
        <h2>Nothing due today.</h2>
        <p>
          {problems.length === 0
            ? 'Add the first problem you solve and it will come back tomorrow.'
            : 'Queue is clear. Go solve today’s new problem.'}
        </p>
      </div>
    )
  }

  function grade(g: Grade) {
    onGrade(applyGrade(current!, g))
    setRevealed(false)
  }

  const nextIntervals = {
    again: SRS_INTERVALS[0],
    hard: SRS_INTERVALS[current.box],
    good: SRS_INTERVALS[Math.min(current.box + 1, SRS_INTERVALS.length - 1)],
  }

  return (
    <div className="review">
      <div className="review-progress">
        {queue.length} due &middot; reviewing {problems.length} tracked problems
      </div>

      <div className="card">
        <div className="review-head">
          <h2>{current.title}</h2>
          <span className={`pill diff-${current.difficulty.toLowerCase()}`}>{current.difficulty}</span>
        </div>
        {current.statement && <p className="statement">{current.statement}</p>}

        {!revealed ? (
          <>
            <ol className="recall-prompt">
              <li>What in this problem signals the pattern?</li>
              <li>What is the one key insight that makes it work?</li>
              <li>Time and space complexity &mdash; and why?</li>
            </ol>
            <p className="hint">Say it out loud before you reveal. Guessing silently doesn&rsquo;t count.</p>
            <button className="primary" onClick={() => setRevealed(true)}>
              Reveal my note
            </button>
          </>
        ) : (
          <>
            <dl className="note">
              <dt>Pattern</dt>
              <dd>
                {current.patterns.length ? (
                  current.patterns.map((p) => (
                    <span key={p} className="pill">
                      {p}
                    </span>
                  ))
                ) : (
                  <em>none recorded</em>
                )}
              </dd>
              <dt>Trigger</dt>
              <dd>{current.trigger || <em>&mdash;</em>}</dd>
              <dt>Key insight</dt>
              <dd>{current.insight || <em>&mdash;</em>}</dd>
              <dt>Approach</dt>
              <dd className="pre">{current.approach || <em>&mdash;</em>}</dd>
              <dt>Complexity</dt>
              <dd>
                {current.timeComplexity || '?'} time &middot; {current.spaceComplexity || '?'} space
              </dd>
              {current.stuck && (
                <>
                  <dt>Got stuck on</dt>
                  <dd>{current.stuck}</dd>
                </>
              )}
            </dl>

            {current.code && (
              <details className="code-fold">
                <summary>Code</summary>
                <pre>{current.code}</pre>
              </details>
            )}

            <div className="grade-row">
              <button className="grade again" onClick={() => grade('again')}>
                Blank
                <small>re-solve today &middot; {nextIntervals.again}d</small>
              </button>
              <button className="grade hard" onClick={() => grade('hard')}>
                Shaky
                <small>{nextIntervals.hard}d</small>
              </button>
              <button className="grade good" onClick={() => grade('good')}>
                Solid
                <small>{nextIntervals.good}d</small>
              </button>
            </div>
          </>
        )}
      </div>

      {queue.length > 1 && (
        <ul className="up-next">
          <li className="up-next-label">Up next</li>
          {queue.slice(1, 6).map((p) => (
            <li key={p.id}>{p.title}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
