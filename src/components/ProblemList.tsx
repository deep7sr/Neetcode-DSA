import { useMemo, useState } from 'react'
import type { Problem } from '../lib/types'
import { SRS_INTERVALS, daysBetween, today } from '../lib/srs'

interface Props {
  problems: Problem[]
  onEdit: (problem: Problem) => void
  onDelete: (id: string) => void
}

export function ProblemList({ problems, onEdit, onDelete }: Props) {
  const [query, setQuery] = useState('')
  const [pattern, setPattern] = useState('')

  const patterns = useMemo(
    () => [...new Set(problems.flatMap((p) => p.patterns))].sort(),
    [problems],
  )

  const shown = useMemo(() => {
    const q = query.toLowerCase()
    return problems
      .filter((p) => !pattern || p.patterns.includes(pattern))
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.trigger.toLowerCase().includes(q) ||
          p.insight.toLowerCase().includes(q),
      )
      .sort((a, b) => b.dateSolved.localeCompare(a.dateSolved))
  }, [problems, query, pattern])

  if (problems.length === 0) {
    return (
      <div className="card empty">
        <h2>No problems logged yet.</h2>
        <p>Solve one, then add it. The list only ever contains what you&rsquo;ve actually done.</p>
      </div>
    )
  }

  return (
    <div className="list">
      <div className="row filters">
        <input
          className="grow"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search titles, triggers, insights…"
        />
        <select value={pattern} onChange={(e) => setPattern(e.target.value)}>
          <option value="">All patterns</option>
          {patterns.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </div>

      {shown.map((p) => {
        const overdue = p.dueDate && p.dueDate <= today()
        const until = p.dueDate ? daysBetween(today(), p.dueDate) : null
        return (
          <div className="card row-item" key={p.id}>
            <div className="row-main">
              <div className="row-head">
                <h3>
                  {p.url ? (
                    <a href={p.url} target="_blank" rel="noreferrer">
                      {p.title}
                    </a>
                  ) : (
                    p.title
                  )}
                </h3>
                <span className={`pill diff-${p.difficulty.toLowerCase()}`}>{p.difficulty}</span>
                {p.patterns.map((t) => (
                  <span key={t} className="pill">
                    {t}
                  </span>
                ))}
                {!p.solvedUnaided && <span className="pill warn">looked it up</span>}
              </div>
              {p.trigger && (
                <p className="row-trigger">
                  <span className="label">Trigger</span> {p.trigger}
                </p>
              )}
              <p className="row-meta">
                solved {p.dateSolved} &middot; interval {SRS_INTERVALS[p.box]}d &middot;{' '}
                {overdue ? (
                  <strong className="due">due now</strong>
                ) : (
                  `due in ${until}d`
                )}
                {p.lapses > 0 && ` · ${p.lapses} lapse${p.lapses > 1 ? 's' : ''}`}
              </p>
            </div>
            <div className="row-actions">
              <button className="ghost" onClick={() => onEdit(p)}>
                Edit
              </button>
              <button className="ghost danger" onClick={() => onDelete(p.id)}>
                Delete
              </button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
