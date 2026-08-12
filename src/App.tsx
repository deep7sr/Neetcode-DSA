import { useCallback, useEffect, useState } from 'react'
import type { Problem } from './lib/types'
import { loadProblems, saveProblems } from './lib/api'
import { dueCount } from './lib/srs'
import { ReviewQueue } from './components/ReviewQueue'
import { ProblemForm } from './components/ProblemForm'
import { ProblemList } from './components/ProblemList'
import { Stats } from './components/Stats'

type Tab = 'review' | 'add' | 'all' | 'stats'

export default function App() {
  const [problems, setProblems] = useState<Problem[]>([])
  const [tab, setTab] = useState<Tab>('review')
  const [editing, setEditing] = useState<Problem | null>(null)
  const [status, setStatus] = useState('Loading…')

  useEffect(() => {
    loadProblems()
      .then((p) => {
        setProblems(p)
        setStatus('')
      })
      .catch((e) => setStatus(`Could not load data: ${e.message}`))
  }, [])

  const persist = useCallback(async (next: Problem[]) => {
    setProblems(next)
    try {
      await saveProblems(next)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 1500)
    } catch (e) {
      setStatus(`Save failed: ${e instanceof Error ? e.message : e}`)
    }
  }, [])

  const upsert = useCallback(
    (problem: Problem) => {
      const exists = problems.some((p) => p.id === problem.id)
      persist(exists ? problems.map((p) => (p.id === problem.id ? problem : p)) : [...problems, problem])
      setEditing(null)
      setTab('review')
    },
    [problems, persist],
  )

  const remove = useCallback(
    (id: string) => {
      if (!confirm('Delete this problem and its review history?')) return
      persist(problems.filter((p) => p.id !== id))
    },
    [problems, persist],
  )

  const due = dueCount(problems)

  return (
    <div className="app">
      <header>
        <h1>DSA Dashboard</h1>
        <nav>
          <button className={tab === 'review' ? 'active' : ''} onClick={() => setTab('review')}>
            Review {due > 0 && <span className="badge">{due}</span>}
          </button>
          <button
            className={tab === 'add' ? 'active' : ''}
            onClick={() => {
              setEditing(null)
              setTab('add')
            }}
          >
            Add
          </button>
          <button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>
            All ({problems.length})
          </button>
          <button className={tab === 'stats' ? 'active' : ''} onClick={() => setTab('stats')}>
            Stats
          </button>
        </nav>
        {status && <span className="status">{status}</span>}
      </header>

      <main>
        {tab === 'review' && <ReviewQueue problems={problems} onGrade={upsert} />}
        {tab === 'add' && (
          <ProblemForm
            key={editing?.id ?? 'new'}
            initial={editing ?? undefined}
            onSave={upsert}
            onCancel={editing ? () => { setEditing(null); setTab('all') } : undefined}
          />
        )}
        {tab === 'all' && (
          <ProblemList
            problems={problems}
            onEdit={(p) => {
              setEditing(p)
              setTab('add')
            }}
            onDelete={remove}
          />
        )}
        {tab === 'stats' && <Stats problems={problems} />}
      </main>
    </div>
  )
}
