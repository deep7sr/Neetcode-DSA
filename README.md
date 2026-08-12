# DSA Dashboard

A personal spaced-repetition tracker for interview prep. It starts empty — nothing is
seeded. You add a problem only after you've actually solved it, and the app brings it
back on a schedule so it sticks.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
```

Optional, for the AI review features:

```bash
export ANTHROPIC_API_KEY=sk-ant-...
npm run dev
```

Without the key everything works except the two AI buttons.

```bash
npm test             # SRS scheduling tests
npm run build        # typecheck + production build
```

## How it's meant to be used

**A review is a recall exercise, not a re-solve.** You see the problem title, and before
revealing anything you say out loud:

1. What in the problem signals the pattern
2. The one key insight
3. Time and space complexity

Then you reveal your note and check yourself. That takes about 90 seconds, which is what
makes daily review survivable across hundreds of problems. You only write code again on
the ones you graded **Blank**.

Grading drives the schedule:

| Grade | Meaning | Next review |
|---|---|---|
| Blank | Couldn't recall it | 1 day — and re-solve from scratch today |
| Shaky | Got there, but slowly | same interval again |
| Solid | Came back immediately | next step up the ladder |

Intervals are `1 → 3 → 7 → 16 → 35 → 90` days. The daily queue is capped at 10 so a
backlog can't blow up your evening and make you quit.

## The note schema

The starred fields are the ones that matter:

- **★ Trigger** — *what in the problem should have told you the pattern?* Write it so it
  fires on a problem you haven't seen, not just this one. This is the field that trains
  pattern recognition, which is the actual interview skill.
- **★ Key insight** — one sentence, the "aha".
- **Approach** — 3–5 bullets in English, not code.
- **Complexity**, **where I got stuck**, **solved unaided**, **confidence**.
- **Code** — secondary, collapsed during review.

Not every problem deserves a full note. Easy ones get one line. Forcing yourself to write
a complete note on all 150 is how this becomes a chore you abandon in three weeks.

## AI integration

Two buttons on the add/edit form, both optional:

- **Autofill metadata** — given a problem title, fills in difficulty, canonical pattern
  tags, and a one-line restatement. Deliberately does *not* return the approach or the
  insight.
- **Check my note** — Claude reviews the note **you already wrote**: is the complexity
  right, is the trigger general enough to fire on an unseen problem, did you miss an edge
  case or a cheaper approach.

The system prompts are explicit that Claude must never draft the trigger, approach, or
insight fields. Articulating those yourself *is* the learning — outsourcing it produces
good-looking notes and zero retention.

Your API key stays server-side (`server/api.ts`, running in the Vite dev server) and never
reaches the browser.

Because notes are plain JSON in `data/problems.json`, you can also just run Claude Code in
this repo and say *"add the problem I just solved"* — no key handling, no UI.

## Layout

```
data/problems.json      your notes — commit this, it's the whole database
server/api.ts           dev-server API: file persistence + Claude proxy
src/lib/srs.ts          scheduling logic (tested)
src/lib/types.ts        the note schema
src/components/         ReviewQueue, ProblemForm, ProblemList, Stats
```

Git is the sync, backup, and history. Commit `data/problems.json` as you go.

## Not built yet

- Pattern cards — one card per pattern (template, when it applies, variants, traps).
  ~20 of these are what you reread the night before an onsite, not 250 problem notes.
- Pattern drill mode — given a problem statement, name the pattern. 20 in 5 minutes.
- Contribution heatmap and streak.
- Deployed version with a real database, so reviews can happen on a phone.
