import { catalog, concept, course } from './catalog'
import type { Award } from './achievements'
import { check } from './check'
import { defaults, day, type Policy } from './config'
import { newPet, type Pet } from './pet'
import { different, recordAnswer, reward } from './rewards'
import { isMix, mixes } from './mix'
import { Params, signature, type Level, type Task } from './model'

export type Round = {
  id: string
  level: Level
  seed: number
  mode: 'learn' | 'review' | 'foundation'
  resume: string
  mix?: boolean
  revealed?: boolean
}
export function blankStats() {
  return {
    right: 0,
    wrong: 0,
    streak: 0,
    misses: 0,
    mastered: false,
    mixed: false,
    evidence: [] as { key: string; result: string; level: Level; variant: string }[],
    recent: [] as string[],
    patterns: {} as Record<string, number>,
    pattern: '',
    repeats: 0,
    last: 0,
    due: 0,
    dueTurn: 0,
    interval: 0,
  }
}
export type Stats = ReturnType<typeof blankStats>
export type Progress = {
  version: 1
  policy: Policy
  pet: Pet
  plan: { level: Level; focus: string[]; streak: number; shuffle?: string[] }
  displayed: Award[]
  legacyNumbersAward?: boolean
  stats: Record<string, Stats>
  current: Round
  draft: string
  checked: boolean
  turns: number
  sinceReview: number
  skipped: string[]
  paused: Record<string, Pick<Round, 'level' | 'seed' | 'mix' | 'revealed'> & { draft: string }>
}

// Save the generator inputs, never execute code supplied by a progress file.
export function materialize(round: Round): Task {
  let seed = round.seed
  const generate = round.mix && isMix(round.id) ? mixes[round.id].generate : concept(round.id).generate
  return generate(
    new Params(round.level, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }),
  )
}

export function freshRound(
  id: string,
  level: Level,
  avoid: string[],
  mode: Round['mode'] = 'learn',
  resume = '',
  prefer?: (t: Task) => boolean,
  mix = false,
): Round {
  const seed = Math.floor(Math.random() * 4294967296)
  // A new name or a swapped truth value alone does not make a new exercise format.
  const structure = (key: string) => key.replace(/[a-zA-Z]+/g, '_')
  const previous = (id === 'bool' || id === 'not') && avoid[0] ? structure(avoid[0]) : ''
  // Prefer a new variant even for small sets of possible introductory questions.
  let fallback: Round | undefined, unused: Round | undefined
  for (let i = 0; i < 256; i++) {
    const r = { id, level, seed: (seed + Math.imul(i, 2654435761)) >>> 0, mode, resume, ...(mix && { mix }) }
    const candidate = materialize(r)
    const key = signature(candidate)
    if (!avoid.includes(key)) {
      if ((!previous || structure(key) !== previous) && (!prefer || prefer(candidate))) return r
      unused ??= r
    }
    if (key !== avoid[0]) fallback ??= r
  }
  if (unused) return unused
  if (!fallback) throw Error('Zu wenige Varianten')
  return fallback
}

export function start(): Progress {
  return {
    version: 1,
    policy: { ...defaults },
    pet: newPet(),
    plan: { level: 0, focus: [], streak: 0 },
    displayed: [],
    stats: Object.fromEntries(catalog.map((c) => [c.id, blankStats()])),
    current: freshRound(course[0].id, 0, []),
    draft: '',
    checked: false,
    turns: 0,
    sinceReview: 0,
    skipped: [],
    paused: {},
  }
}
export const mastered = (p: Progress) => catalog.filter((c) => p.stats[c.id].mastered)
export function eligible(p: Progress) {
  const skipped = new Set(p.skipped)
  return course.filter(
    (c) =>
      !p.stats[c.id].mastered &&
      !skipped.has(c.id) &&
      c.requires.every((id) => p.stats[id].mastered || skipped.has(id)),
  )
}
export function due(p: Progress, now: number) {
  return mastered(p)
    .filter((c) => {
      const s = p.stats[c.id]
      return s.due <= now || s.dueTurn <= p.turns
    })
    .sort((a, b) => p.stats[a.id].due - p.stats[b.id].due || p.stats[a.id].dueTurn - p.stats[b.id].dueTurn)
}

function missing(id: string, s: Stats) {
  return concept(id).cases.filter((tag) => !s.evidence.some((e) => e.variant === tag))
}
export function requirements(policy: Policy, s: Stats, id: string) {
  const recovering = s.interval > 0
  const streak = policy.streak
  const distinct = Math.max(recovering ? 2 : policy.required, streak, concept(id).cases.length)
  const proof = new Set(s.evidence.map((e) => e.result)).size >= 2 && s.evidence.some((e) => e.level > 0)
  return {
    distinct,
    streak,
    ready: s.evidence.length >= distinct && s.streak >= streak && proof && missing(id, s).length === 0,
  }
}

function schedule(p: Progress, s: Stats, now: number) {
  const strong = s.streak >= 3 && s.right >= 4 * s.wrong && s.evidence.some((e) => e.level === 2)
  s.interval = Math.min(32, s.interval ? s.interval * 2 : strong ? 2 : 1)
  s.due = now + s.interval * day
  s.dueTurn = p.turns + 12 * s.interval
}

export function submit(p: Progress, input: string, now = Date.now()) {
  const r = p.current,
    item = materialize(r),
    s = p.stats[r.id]
  const result = check(item, input)
  if (p.checked || !result.valid) return result
  p.draft = input
  p.checked = true
  if (r.revealed) {
    p.plan.streak = p.pet.wallet.run = 0
    return result
  }
  p.turns++
  p.sinceReview = r.mode === 'review' ? 0 : p.sinceReview + 1
  s.last = now
  const key = signature(item)
  s.recent = [key, ...s.recent.filter((k) => k !== key)].slice(0, 5)
  recordAnswer(p.pet, r.level, item, result.correct)
  p.plan.streak = result.correct && r.mode !== 'foundation' ? p.plan.streak + 1 : 0
  if (result.correct) {
    s.right++
    s.streak++
    s.misses = 0
    s.repeats = 0
    s.pattern = ''
    s.evidence = [
      { key, result: String(item.answer), level: r.level, variant: item.variant },
      ...s.evidence.filter((e) => e.key !== key),
    ].slice(0, 10)
    const criteria = requirements(p.policy, s, r.id)
    if (r.mode !== 'foundation' && (s.mastered || criteria.ready)) {
      // A missed review clears mastery but keeps the scheduling interval.
      if (!s.interval) p.pet.coins += reward.topic
      else if (!s.mastered) p.pet.life.gold++
      s.mastered = true
      s.mixed = false
      schedule(p, s, now)
      // One answer is counted once. Related skills are checked individually at review.
      if (r.mix && isMix(r.id)) {
        const proof = s.evidence.slice(0, criteria.distinct)
        if (proof.every(e => e.variant === 'mix') && new Set(proof.map(e => e.result)).size >= 2) {
          for (const id of mixes[r.id].also) {
            const related = p.stats[id]
            if (related.interval || related.wrong || p.skipped.includes(id) || p.paused[id]) continue
            related.mixed = related.mastered = true
            related.last = now
            schedule(p, related, now)
          }
        }
      }
    }
  } else {
    s.wrong++
    s.streak = 0
    s.misses++
    s.patterns[result.pattern] = (s.patterns[result.pattern] ?? 0) + 1
    s.repeats = s.pattern === result.pattern ? s.repeats + 1 : 1
    s.pattern = result.pattern
    if (s.mastered) {
      s.interval = 1
      s.due = now
      s.dueTurn = p.turns
      // A single short detour is diagnostic. The full review will check it again.
      if (r.mode !== 'foundation') {
        s.mastered = false
        s.mixed = false
        s.evidence = []
      }
    }
  }
  return result
}

function level(p: Progress, s: Stats): Level {
  if (s.misses >= 2) return 0
  if (s.misses) return Math.max(0, p.plan.level - 1) as Level
  if (s.streak >= 2 || p.plan.streak >= 10) return 2
  return Math.max(p.plan.level, s.streak || p.plan.streak >= 3 ? 1 : 0) as Level
}
function foundation(p: Progress, id: string): string | undefined {
  const s = p.stats[id]
  const repeated = s.repeats >= 2 && s.pattern !== 'Sonstiges'
  if (!(s.misses % 3 === 0 || (s.misses === 2 && repeated))) return
  const needs = concept(id).requires.filter((base) => !p.skipped.includes(base))
  const preferred: Record<string, string> = {
    Grenze: 'lt',
    Schritt: 'step',
    Anzahl: 'count',
    Startwert: 'overwrite',
    Index: 'index',
    Addition: 'pair',
    Quotient: 'divide',
    Ganzzahldivision: 'divide',
  }
  if (needs.includes(preferred[s.pattern])) return preferred[s.pattern]
  const weakness = (x: Stats) => x.wrong / (x.wrong + x.right + 1) - Math.min(x.streak, 5) / 10
  return [...needs].sort(
    (a, b) => weakness(p.stats[b]) - weakness(p.stats[a]) || p.stats[a].last - p.stats[b].last,
  )[0]
}

function setRound(p: Progress, id: string, now: number, mode: Round['mode'] = 'learn', resume = '', mix = false) {
  if (mode !== 'foundation') p.skipped = p.skipped.filter(key => key !== id)
  // A short prerequisite exercise must not consume a student's unfinished task.
  const paused = p.paused[id]
  if (paused && !p.plan.shuffle && mode !== 'foundation') {
    const { draft, ...saved } = paused
    p.current = { id, ...saved, mode, resume }
    p.draft = draft
    p.checked = false
    delete p.paused[id]
    return
  }
  const target = p.stats[id]
  let difficulty = level(p, target)
  if (mode === 'foundation') difficulty = 0
  else if (mode === 'review' && target.mastered) {
    difficulty = now - target.last > 7 * day ? 0 : Math.max(1, difficulty) as Level
  } else if (target.misses === 1 && p.current.id === id) {
    difficulty = Math.max(0, p.current.level - 1) as Level
  }
  const avoid = [...target.recent, ...target.evidence.map((e) => e.key)]
  // Sample from missing cases before accepting another example of a known case.
  const gaps = missing(id, target)
  const singleResult =
    target.evidence.length >= 1 && new Set(target.evidence.map((e) => e.result)).size === 1
  const prefer = (t: Task) => {
    if (mode !== 'foundation' && !target.mastered && gaps.length) return gaps.includes(t.variant)
    if (singleResult && !target.mastered) return String(t.answer) !== target.evidence[0].result
    return !p.pet.wallet.pending || different(p.pet, t)
  }
  p.current = freshRound(id, p.plan.shuffle ? p.plan.level : difficulty, avoid, mode, resume, prefer, mix)
  p.checked = false
  p.draft = ''
}

function pause(p: Progress) {
  const r = p.current
  if (!p.plan.shuffle && !p.checked && r.mode !== 'foundation') {
    const { level, seed } = r
    p.paused[r.id] = { level, seed, draft: p.draft, ...(r.mix && { mix: true }), ...(r.revealed && { revealed: true }) }
  }
}
function moveTo(p: Progress, id: string) {
  if (p.plan.shuffle) delete p.plan.shuffle
  else {
    if (p.current.id === id) return
    pause(p)
  }
  setRound(p, id, Date.now(), p.stats[id].mastered ? 'review' : 'learn')
}

// An explicit focus can include subjects whose prerequisites the student already knows.
const fastPath = ['pair', 'inc', 'bool', 'eq', 'lt', 'if', 'while', 'count', 'for', 'else', 'step', 'sum']
const proPath = ['if', 'while', 'for', 'sum', 'filter', 'nestedIf', 'nested', 'flowLoop', 'params', 'walk', 'select', ...fastPath]

function chooseTopic(p: Progress, now: number) {
  const { focus, level, streak, shuffle } = p.plan
  if (shuffle) {
    // Deal every topic once, including topics outside the current learning path.
    if (!shuffle.length) {
      shuffle.push(...catalog.map(c => c.id))
      for (let i = shuffle.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        const swap = shuffle[i]
        shuffle[i] = shuffle[j]
        shuffle[j] = swap
      }
      if (shuffle.at(-1) === p.current.id) shuffle.unshift(shuffle.pop()!)
    }
    const id = shuffle.pop()!
    return setRound(p, id, now, p.stats[id].mastered ? 'review' : 'learn')
  }
  const open = eligible(p)
  const candidates = focus.filter(id => !p.skipped.includes(id)).map(concept)
  const review = due(p, now).find(c => !focus.length || focus.includes(c.id))
  const pending = focus.length ? candidates.filter(c => !p.stats[c.id].mastered) : open
  if (review && (!pending.length || p.sinceReview >= p.policy.reviewGap))
    return setRound(p, review.id, now, 'review')
  if (candidates.length) {
    const oldest = (a: typeof course[number], b: typeof course[number]) => p.stats[a.id].last - p.stats[b.id].last
    const target = pending.sort(oldest)[0] ?? candidates.sort(oldest)[0]
    return setRound(p, target.id, now, p.stats[target.id].mastered ? 'review' : 'learn')
  }
  if (level || streak >= 4) {
    const path = level === 2 ? proPath : fastPath
    const id = path.find(key => !p.stats[key].mastered && !p.skipped.includes(key) &&
      (level || open.some(c => c.id === key)))
    if (id) return setRound(p, id, now, 'learn', '', isMix(id) && !p.stats[id].wrong)
  }
  if (open.length) return setRound(p, open[0].id, now)
  const oldest = mastered(p).sort((a, b) => p.stats[a.id].last - p.stats[b.id].last)
  if (oldest.length) return setRound(p, oldest[0].id, now, 'review')
  resumeSkipped(p)
}

export function changePlan(p: Progress, level: Level, focus: string[], now = Date.now(), random = false) {
  if (p.plan.level === level && p.plan.focus.join() === focus.join() && !!p.plan.shuffle === random) return
  if (p.draft || p.current.revealed) pause(p)
  p.plan = { level, focus: random ? [] : focus, streak: 0, ...(random && { shuffle: p.plan.shuffle ?? [] }) }
  p.skipped = p.skipped.filter(id => !focus.includes(id))
  p.sinceReview = 0
  chooseTopic(p, now)
}

// Manual navigation changes the route, never the evidence of mastery.
function route(p: Progress) {
  return p.plan.focus.length ? p.plan.focus.map(concept) : course
}

export function jumpTo(p: Progress, id: string) {
  const target = concept(id)
  if (p.current.id === id && !p.plan.shuffle) return
  p.plan.streak = 0
  if (!p.plan.focus.includes(id)) p.plan.focus = []
  const skipped = new Set(p.skipped)
  for (const c of route(p)) {
    if (c === target) break
    if (!p.stats[c.id].mastered) skipped.add(c.id)
  }
  skipped.delete(id)
  p.skipped = [...skipped]
  moveTo(p, id)
}

export function nextTopic(p: Progress) {
  if (p.plan.shuffle) return
  if (p.current.mode !== 'learn' || p.stats[p.current.id].mastered) return
  const path = route(p)
  const index = path.indexOf(concept(p.current.id))
  return path.slice(index + 1).find((c) => !p.stats[c.id].mastered && !p.skipped.includes(c.id))
}

export function resumeSkipped(p: Progress) {
  if (!p.skipped.length) return
  p.skipped = []
  p.plan.focus = []
  const first = eligible(p)[0]
  if (first) moveTo(p, first.id)
}

// Resume a saved course when the active topic or its foundation was retired.
export function resumeCourse(p: Progress, now: number) {
  const resume = course.find(c => c.id === p.current.resume)
  if (!resume && p.plan.focus.length) return chooseTopic(p, now)
  const target = resume ?? eligible(p)[0] ?? mastered(p)[0] ?? course[0]
  setRound(p, target.id, now, p.stats[target.id].mastered ? 'review' : 'learn')
}

export function advance(p: Progress, now = Date.now()) {
  if (!p.checked) return
  if (p.plan.shuffle) return chooseTopic(p, now)
  const r = p.current,
    s = p.stats[r.id]
  const next = (id: string, mode: Round['mode'] = 'learn', resume = '') =>
    setRound(p, id, now, mode, resume)
  if (r.revealed) {
    p.current = freshRound(r.id, r.level, [signature(materialize(r)), ...s.recent], r.mode, r.resume, undefined, r.mix)
    p.checked = false
    p.draft = ''
    return
  }
  if (r.mode === 'foundation') return next(r.resume)
  if (s.misses) {
    const base = foundation(p, r.id)
    if (base) return next(base, 'foundation', r.id)
    // Break a failed combined challenge down into its individual steps.
    if (r.mix && isMix(r.id)) {
      const base = mixes[r.id].also.find(key => !p.stats[key].mastered && !p.skipped.includes(key) && concept(r.id).requires.includes(key))
      if (base) return next(base, 'foundation', r.id)
    }
    return next(r.id, r.mode)
  }
  if (!s.mastered) return setRound(p, r.id, now, r.mode, '', r.mix)
  chooseTopic(p, now)
}
