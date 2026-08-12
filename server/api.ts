import fs from 'node:fs/promises'
import path from 'node:path'
import type { Connect, Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

const DATA_FILE = path.resolve(process.cwd(), 'data/problems.json')

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = []
  for await (const chunk of req) chunks.push(chunk as Buffer)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

/**
 * Ask Claude to critique a note the user already wrote.
 *
 * Deliberately never drafts the pattern/trigger/insight fields — articulating
 * those is the learning. This only checks the work after the fact.
 */
async function critique(note: unknown) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic()

  const system = `You review a student's notes on a data-structures-and-algorithms problem they just solved. They are preparing for interviews at Google, Meta, and similar companies.

Your job is to CHECK their understanding, never to supply it. Do not rewrite their note or hand them a better version of their insight — that would rob them of the retrieval practice the note exists for.

Report only on what is actually wrong or missing:
1. Is the stated complexity correct? If not, say what it actually is and why.
2. Is the "trigger" general enough to fire on a problem they have not seen? A trigger tied to this problem's specific story is a bad trigger — say so, and ask a question that pushes them toward the general form.
3. Did they miss an edge case, a common bug, or a cheaper alternative approach?
4. Is the pattern label right?

Be concise and concrete. Use short prose or a few bullets, no headers. If the note is solid, say so in one line and stop — do not manufacture feedback. Where they are wrong, prefer a pointed question over the answer.`

  const response = await client.messages.create({
    model: 'claude-opus-5',
    max_tokens: 1500,
    system,
    messages: [{ role: 'user', content: JSON.stringify(note, null, 2) }],
  })

  if (response.stop_reason === 'refusal') {
    return { text: 'The request was declined. Try rephrasing the note.' }
  }
  const text = response.content
    .filter((b): b is { type: 'text'; text: string; citations: null } => b.type === 'text')
    .map((b) => b.text)
    .join('\n')
  return { text }
}

/** Fill in boilerplate metadata only — difficulty, canonical pattern tags, a one-line restatement. */
async function autofill(title: string) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  const client = new Anthropic()

  const response = await client.messages.create({
    model: 'claude-opus-5',
    max_tokens: 1000,
    system: `Given the name of a well-known LeetCode/NeetCode problem, return its metadata. Return the canonical difficulty, the standard pattern tags used to categorise it, and a one-sentence restatement of what the problem asks. Do NOT explain the solution, the approach, or the key insight — the student is writing those themselves and seeing them here would defeat the exercise.`,
    output_config: {
      format: {
        type: 'json_schema',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
            patterns: { type: 'array', items: { type: 'string' } },
            statement: { type: 'string' },
          },
          required: ['title', 'difficulty', 'patterns', 'statement'],
          additionalProperties: false,
        },
      },
    },
    messages: [{ role: 'user', content: title }],
  })

  const text = response.content.find((b) => b.type === 'text')
  return JSON.parse(text && text.type === 'text' ? text.text : '{}')
}

const handler: Connect.NextHandleFunction = async (req, res, next) => {
  const url = req.url ?? ''
  if (!url.startsWith('/api/')) return next()

  try {
    if (url === '/api/problems' && req.method === 'GET') {
      const raw = await fs.readFile(DATA_FILE, 'utf8').catch(() => '[]')
      return send(res, 200, JSON.parse(raw || '[]'))
    }

    if (url === '/api/problems' && req.method === 'PUT') {
      const body = await readBody(req)
      if (!Array.isArray(body)) return send(res, 400, { error: 'expected an array' })
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })
      await fs.writeFile(DATA_FILE, JSON.stringify(body, null, 2) + '\n')
      return send(res, 200, { ok: true, count: body.length })
    }

    if (url.startsWith('/api/ai/') && req.method === 'POST') {
      if (!process.env.ANTHROPIC_API_KEY) {
        return send(res, 400, {
          error: 'ANTHROPIC_API_KEY is not set. Export it and restart `npm run dev` to use AI review.',
        })
      }
      const body = await readBody(req)
      if (url === '/api/ai/critique') return send(res, 200, await critique(body.note))
      if (url === '/api/ai/autofill') return send(res, 200, await autofill(body.title))
    }

    return send(res, 404, { error: 'not found' })
  } catch (err) {
    return send(res, 500, { error: err instanceof Error ? err.message : String(err) })
  }
}

export function apiPlugin(): Plugin {
  return {
    name: 'dsa-dashboard-api',
    configureServer(server) {
      server.middlewares.use(handler)
    },
  }
}
