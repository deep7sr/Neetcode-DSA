import { applyGrade, addDays, dueToday, SRS_INTERVALS, daysBetween } from './srs'
import type { Problem } from './types'

const base = (over: Partial<Problem> = {}): Problem => ({
  id: 'x', title: 't', url: '', difficulty: 'Medium', patterns: [], statement: '',
  trigger: '', approach: '', insight: '', timeComplexity: '', spaceComplexity: '',
  stuck: '', solvedUnaided: true, confidence: 3, code: '', language: 'py',
  dateSolved: '2026-01-01', box: 0, dueDate: '2026-01-01', reviews: [], lapses: 0, ...over,
})
const today = new Date().toISOString().slice(0,10)
let fails = 0
const check = (name: string, cond: boolean) => {
  console.log(`${cond ? 'ok  ' : 'FAIL'}  ${name}`); if (!cond) fails++
}

// ladder advances on "good"
let p = base()
const path: number[] = []
for (let i = 0; i < 8; i++) { p = applyGrade(p, 'good'); path.push(SRS_INTERVALS[p.box]) }
check('good climbs 3,7,16,35,90 then caps', JSON.stringify(path) === JSON.stringify([3,7,16,35,90,90,90,90]))

// "again" resets and counts a lapse
p = base({ box: 4 })
p = applyGrade(p, 'again')
check('again resets to box 0', p.box === 0)
check('again due tomorrow', daysBetween(today, p.dueDate) === 1)
check('again increments lapses', p.lapses === 1)

// "hard" holds
p = applyGrade(base({ box: 3 }), 'hard')
check('hard holds box', p.box === 3)
check('hard reschedules at same interval', daysBetween(today, p.dueDate) === SRS_INTERVALS[3])

// immutability + history
const orig = base()
const graded = applyGrade(orig, 'good')
check('does not mutate input', orig.box === 0 && orig.reviews.length === 0)
check('appends review history', graded.reviews.length === 1 && graded.reviews[0].grade === 'good')

// queue: overdue first, cap respected, unscheduled excluded
const many = Array.from({ length: 15 }, (_, i) => base({ id: `p${i}`, dueDate: addDays(today, -i) }))
const q = dueToday([...many, base({ id: 'future', dueDate: addDays(today, 5) }), base({ id: 'none', dueDate: '' })])
check('queue capped at 10', q.length === 10)
check('most overdue first', q[0].id === 'p14')
check('excludes future and unscheduled', !q.some(x => x.id === 'future' || x.id === 'none'))

// date math across a month boundary
check('addDays crosses months', addDays('2026-01-30', 3) === '2026-02-02')
check('addDays crosses years', addDays('2026-12-30', 3) === '2027-01-02')

console.log(fails === 0 ? '\nALL PASS' : `\n${fails} FAILED`)
process.exit(fails === 0 ? 0 : 1)
