import { useMemo } from 'react'
import type { Problem } from '../lib/types'
import { retention } from '../lib/srs'

interface Props {
  problems: Problem[]
}

export function Stats({ problems }: Props) {
  const byPattern = useMemo(() => {
    const map = new Map<string, { count: number; lapses: number }>()
    for (const p of problems) {
      for (const tag of p.patterns) {
        const entry = map.get(tag) ?? { count: 0, lapses: 0 }
        entry.count += 1
        entry.lapses += p.lapses
        map.set(tag, entry)
      }
    }
    return [...map.entries()].sort((a, b) => b[1].lapses - a[1].lapses || b[1].count - a[1].count)
  }, [problems])

  const shaky = useMemo(
    () =>
      problems
        .filter((p) => {
          const r = retention(p)
          return r !== null && r < 0.6
        })
        .sort((a, b) => b.lapses - a.lapses)
        .slice(0, 10),
    [problems],
  )

  const totalReviews = problems.reduce((n, p) => n + p.reviews.length, 0)
  const unaided = problems.filter((p) => p.solvedUnaided).length

  if (problems.length === 0) {
    return (
      <div className="card empty">
        <h2>Nothing to measure yet.</h2>
        <p>Stats appear once you&rsquo;ve logged a few problems and done some reviews.</p>
      </div>
    )
  }

  return (
    <div className="stats">
      <div className="tiles">
        <div className="card tile">
          <span className="tile-num">{problems.length}</span>
          <span className="tile-label">problems logged</span>
        </div>
        <div className="card tile">
          <span className="tile-num">{totalReviews}</span>
          <span className="tile-label">reviews done</span>
        </div>
        <div className="card tile">
          <span className="tile-num">
            {problems.length ? Math.round((unaided / problems.length) * 100) : 0}%
          </span>
          <span className="tile-label">solved unaided</span>
        </div>
        <div className="card tile">
          <span className="tile-num">{byPattern.length}</span>
          <span className="tile-label">patterns seen</span>
        </div>
      </div>

      <div className="card">
        <h2>Patterns by trouble</h2>
        <p className="hint">Sorted by lapses. The top of this list is what to drill next.</p>
        <table>
          <thead>
            <tr>
              <th>Pattern</th>
              <th>Problems</th>
              <th>Lapses</th>
            </tr>
          </thead>
          <tbody>
            {byPattern.map(([tag, s]) => (
              <tr key={tag}>
                <td>{tag}</td>
                <td>{s.count}</td>
                <td>{s.lapses}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {shaky.length > 0 && (
        <div className="card">
          <h2>Not sticking</h2>
          <p className="hint">Recalled correctly less than 60% of the time. Consider re-solving these from scratch.</p>
          <ul className="plain">
            {shaky.map((p) => (
              <li key={p.id}>
                {p.title} <span className="row-meta">&mdash; {p.lapses} lapses</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
