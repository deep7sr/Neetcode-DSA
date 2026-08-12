import { useState } from 'react'
import type { Difficulty, Problem } from '../lib/types'
import { emptyProblem } from '../lib/types'
import { addDays, today } from '../lib/srs'
import { autofillMeta, critiqueNote } from '../lib/api'

interface Props {
  initial?: Problem
  onSave: (problem: Problem) => void
  onCancel?: () => void
}

const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard']

export function ProblemForm({ initial, onSave, onCancel }: Props) {
  const [p, setP] = useState<Problem>(initial ?? emptyProblem())
  const [patternText, setPatternText] = useState((initial?.patterns ?? []).join(', '))
  const [busy, setBusy] = useState<'autofill' | 'critique' | null>(null)
  const [feedback, setFeedback] = useState('')
  const [error, setError] = useState('')

  function set<K extends keyof Problem>(key: K, value: Problem[K]) {
    setP((prev) => ({ ...prev, [key]: value }))
  }

  function build(): Problem {
    const patterns = patternText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    return { ...p, patterns }
  }

  async function runAutofill() {
    if (!p.title.trim()) return
    setBusy('autofill')
    setError('')
    try {
      const meta = await autofillMeta(p.title.trim())
      setP((prev) => ({
        ...prev,
        title: meta.title || prev.title,
        difficulty: meta.difficulty ?? prev.difficulty,
        statement: meta.statement || prev.statement,
      }))
      if (meta.patterns?.length) setPatternText(meta.patterns.join(', '))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  async function runCritique() {
    setBusy('critique')
    setError('')
    setFeedback('')
    try {
      const { text } = await critiqueNote(build())
      setFeedback(text)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(null)
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const built = build()
    if (!built.title.trim()) {
      setError('Give it a title at least.')
      return
    }
    // New problems come back tomorrow. So do ones you had to look up — those
    // get re-solved from scratch rather than reread.
    onSave({ ...built, dueDate: built.dueDate || addDays(today(), 1) })
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="row">
        <label className="grow">
          <span>Problem</span>
          <input
            value={p.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Longest Substring Without Repeating Characters"
            autoFocus
          />
        </label>
        <button type="button" className="ghost" onClick={runAutofill} disabled={busy !== null || !p.title.trim()}>
          {busy === 'autofill' ? 'Looking up…' : 'Autofill metadata'}
        </button>
      </div>

      <div className="row">
        <label className="grow">
          <span>Link</span>
          <input value={p.url} onChange={(e) => set('url', e.target.value)} placeholder="https://leetcode.com/problems/…" />
        </label>
        <label>
          <span>Difficulty</span>
          <select value={p.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty)}>
            {DIFFICULTIES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Date</span>
          <input type="date" value={p.dateSolved} onChange={(e) => set('dateSolved', e.target.value)} />
        </label>
      </div>

      <label>
        <span>One-line restatement</span>
        <input
          value={p.statement}
          onChange={(e) => set('statement', e.target.value)}
          placeholder="Find the longest window with no repeated characters."
        />
        <small>So review works without opening LeetCode.</small>
      </label>

      <label>
        <span>Pattern tags</span>
        <input
          value={patternText}
          onChange={(e) => setPatternText(e.target.value)}
          placeholder="sliding window, hash set"
        />
        <small>Comma separated.</small>
      </label>

      <label className="starred">
        <span>Trigger &mdash; what should have told you the pattern?</span>
        <textarea
          rows={2}
          value={p.trigger}
          onChange={(e) => set('trigger', e.target.value)}
          placeholder="&ldquo;longest/shortest contiguous subarray satisfying a condition&rdquo; → sliding window"
        />
        <small>
          The single most valuable field. Write it so it fires on a problem you haven&rsquo;t seen &mdash; not just this one.
        </small>
      </label>

      <label>
        <span>Approach</span>
        <textarea
          rows={5}
          value={p.approach}
          onChange={(e) => set('approach', e.target.value)}
          placeholder={'- expand right, track chars in a set\n- on duplicate, shrink from left until valid\n- record max width each step'}
        />
        <small>English, 3&ndash;5 bullets. Not code.</small>
      </label>

      <label className="starred">
        <span>Key insight</span>
        <input
          value={p.insight}
          onChange={(e) => set('insight', e.target.value)}
          placeholder="The window never needs to shrink past the last occurrence of the duplicate."
        />
        <small>One sentence. The &ldquo;aha&rdquo;.</small>
      </label>

      <div className="row">
        <label className="grow">
          <span>Time</span>
          <input value={p.timeComplexity} onChange={(e) => set('timeComplexity', e.target.value)} placeholder="O(n)" />
        </label>
        <label className="grow">
          <span>Space</span>
          <input value={p.spaceComplexity} onChange={(e) => set('spaceComplexity', e.target.value)} placeholder="O(k)" />
        </label>
      </div>

      <label>
        <span>Where I got stuck</span>
        <textarea
          rows={2}
          value={p.stuck}
          onChange={(e) => set('stuck', e.target.value)}
          placeholder="Kept shrinking the window one step at a time instead of jumping."
        />
        <small>Over time this becomes your personal blind-spot list.</small>
      </label>

      <div className="row">
        <label className="check">
          <input
            type="checkbox"
            checked={p.solvedUnaided}
            onChange={(e) => set('solvedUnaided', e.target.checked)}
          />
          <span>Solved without looking anything up</span>
        </label>
        <label>
          <span>Confidence</span>
          <select value={p.confidence} onChange={(e) => set('confidence', Number(e.target.value))}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Language</span>
          <input value={p.language} onChange={(e) => set('language', e.target.value)} />
        </label>
      </div>

      <label>
        <span>Code</span>
        <textarea rows={8} className="mono" value={p.code} onChange={(e) => set('code', e.target.value)} />
        <small>Secondary. Collapsed during review.</small>
      </label>

      {error && <p className="error">{error}</p>}
      {feedback && (
        <div className="feedback">
          <strong>Claude&rsquo;s review of your note</strong>
          <p>{feedback}</p>
        </div>
      )}

      <div className="row actions">
        <button type="submit" className="primary">
          Save
        </button>
        <button type="button" className="ghost" onClick={runCritique} disabled={busy !== null}>
          {busy === 'critique' ? 'Reviewing…' : 'Check my note'}
        </button>
        {onCancel && (
          <button type="button" className="ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
