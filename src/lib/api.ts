import type { Problem } from './types'

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(body.error ?? res.statusText)
  }
  return res.json()
}

export function loadProblems(): Promise<Problem[]> {
  return fetch('/api/problems').then((r) => json<Problem[]>(r))
}

export function saveProblems(problems: Problem[]): Promise<{ ok: boolean }> {
  return fetch('/api/problems', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(problems),
  }).then((r) => json<{ ok: boolean }>(r))
}

export function critiqueNote(note: Problem): Promise<{ text: string }> {
  return fetch('/api/ai/critique', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note }),
  }).then((r) => json<{ text: string }>(r))
}

export interface Autofill {
  title: string
  difficulty: Problem['difficulty']
  patterns: string[]
  statement: string
}

export function autofillMeta(title: string): Promise<Autofill> {
  return fetch('/api/ai/autofill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  }).then((r) => json<Autofill>(r))
}
