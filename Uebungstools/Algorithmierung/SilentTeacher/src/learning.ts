import { catalog, concept, course } from './catalog'
import type { Award } from './achievements'
import { check } from './check'
import { defaults, day, type Policy } from './config'
import { newPet, reward, rewardCorrect, type Pet } from './pet'
import { Params, signature, type Level, type Task } from './model'

export type Round = {
  id: string
  level: Level
  seed: number
  mode: 'learn' | 'review' | 'foundation'
  resume: string
}
export function blankStats() {
  return {
    right: 0,
    wrong: 0,
    streak: 0,
    misses: 0,
    mastered: false,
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
  displayed: Award[]
  legacyNumbersAward?: boolean
  stats: Record<string, Stats>
  current: Round
  draft: string
  checked: boolean
  turns: number
  sinceReview: number
  skipped: string[]
  paused: Record<string, { level: Level; seed: number; draft: string }>
}

// Save the generator inputs, never execute code supplied by a progress file.
export function materialize(round: Round): Task {
  let seed = round.seed
  return concept(round.id).generate(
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
): Round {
  const seed = Math.floor(Math.random() * 4294967296)
  // Prefer a new variant even for small sets of possible introductory questions.
  let fallback: Round | undefined, unused: Round | undefined
  for (let i = 0; i < 256; i++) {
    const r = { id, level, seed: (seed + Math.imul(i, 2654435761)) >>> 0, mode, resume }
    const candidate = materialize(r)
    const key = signature(candidate)
    if (!avoid.includes(key)) {
      if (!prefer || prefer(candidate)) return r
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
    displayed: [],
    stats: Object.fromEntries(catalog.map((c) => [c.id, blankStats()])),
    current: freshRound(catalog[0].id, 0, []),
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
export function requirements(policy: Policy, item: Task, s: Stats, id: string) {
  const binary = typeof item.answer === 'boolean'
  const recovering = s.interval > 0
  const streak = Math.max(binary ? 4 : 2, policy.streak)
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
  p.turns++
  p.sinceReview = r.mode === 'review' ? 0 : p.sinceReview + 1
  s.last = now
  const key = signature(item)
  s.recent = [key, ...s.recent.filter((k) => k !== key)].slice(0, 5)
  if (result.correct) {
    rewardCorrect(p.pet, r.level)
    s.right++
    s.streak++
    s.misses = 0
    s.repeats = 0
    s.pattern = ''
    s.evidence = [
      { key, result: String(item.answer), level: r.level, variant: item.variant },
      ...s.evidence.filter((e) => e.key !== key),
    ].slice(0, 10)
    if (r.mode !== 'foundation' && (s.mastered || requirements(p.policy, item, s, r.id).ready)) {
      // A missed review clears mastery but keeps the scheduling interval.
      if (!s.interval) p.pet.coins += reward.topic
      else if (!s.mastered) p.pet.life.gold++
      s.mastered = true
      schedule(p, s, now)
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
        s.evidence = []
      }
    }
  }
  return result
}

function level(s: Stats): Level {
  if (s.misses >= 2 || (!s.streak && !s.wrong && !s.right)) return 0
  if (s.streak >= 2 && s.right >= s.wrong * 3) return 2
  return 1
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
    Addition: 'add',
    Quotient: 'divide',
    Ganzzahldivision: 'divide',
  }
  if (needs.includes(preferred[s.pattern])) return preferred[s.pattern]
  const weakness = (x: Stats) => x.wrong / (x.wrong + x.right + 1) - Math.min(x.streak, 5) / 10
  return [...needs].sort(
    (a, b) => weakness(p.stats[b]) - weakness(p.stats[a]) || p.stats[a].last - p.stats[b].last,
  )[0]
}

function setRound(p: Progress, id: string, now: number, mode: Round['mode'] = 'learn', resume = '') {
  // A short prerequisite exercise must not consume a student's unfinished task.
  const paused = p.paused[id]
  if (paused && mode !== 'foundation') {
    p.current = { id, level: paused.level, seed: paused.seed, mode, resume }
    p.draft = paused.draft
    p.checked = false
    delete p.paused[id]
    return
  }
  const target = p.stats[id]
  const difficulty =
    mode === 'foundation'
      ? 0
      : mode === 'review' && target.mastered
        ? now - target.last > 7 * day
          ? 0
          : 1
        : level(target)
  const avoid = [...target.recent, ...target.evidence.map((e) => e.key)]
  // Sample from missing cases before accepting another example of a known case.
  const gaps = missing(id, target)
  const singleResult =
    target.evidence.length >= 1 && new Set(target.evidence.map((e) => e.result)).size === 1
  const prefer =
    mode === 'foundation' || target.mastered
      ? undefined
      : gaps.length
        ? (t: Task) => gaps.includes(t.variant)
        : singleResult
          ? (t: Task) => String(t.answer) !== target.evidence[0].result
          : undefined
  p.current = freshRound(id, difficulty, avoid, mode, resume, prefer)
  p.checked = false
  p.draft = ''
}

function moveTo(p: Progress, id: string) {
  const r = p.current
  if (r.id === id) return
  if (!p.checked && r.mode !== 'foundation') {
    p.paused[r.id] = { level: r.level, seed: r.seed, draft: p.draft }
  }
  setRound(p, id, Date.now(), p.stats[id].mastered ? 'review' : 'learn')
}

// Manual navigation changes the route, never the evidence of mastery.
export function jumpTo(p: Progress, id: string) {
  const target = concept(id)
  if (p.current.id === id) return
  const skipped = new Set(p.skipped)
  for (const c of course) {
    if (c === target) break
    if (!p.stats[c.id].mastered) skipped.add(c.id)
  }
  skipped.delete(id)
  p.skipped = [...skipped]
  moveTo(p, id)
}

export function nextTopic(p: Progress) {
  if (p.current.mode !== 'learn' || p.stats[p.current.id].mastered) return
  const index = course.indexOf(concept(p.current.id))
  return course.slice(index + 1).find((c) => !p.stats[c.id].mastered && !p.skipped.includes(c.id))
}

export function resumeSkipped(p: Progress) {
  if (!p.skipped.length) return
  p.skipped = []
  const first = eligible(p)[0]
  if (first) moveTo(p, first.id)
}

// Resume a saved course when the active topic or its foundation was retired.
export function resumeCourse(p: Progress, now: number) {
  const resume = p.current.resume
  const target = course.find(c => c.id === resume) ?? eligible(p)[0] ?? mastered(p)[0] ?? course[0]
  p.skipped = p.skipped.filter(id => id !== target.id)
  setRound(p, target.id, now, p.stats[target.id].mastered ? 'review' : 'learn')
}

export function advance(p: Progress, now = Date.now()) {
  if (!p.checked) return
  const r = p.current,
    s = p.stats[r.id]
  const next = (id: string, mode: Round['mode'] = 'learn', resume = '') =>
    setRound(p, id, now, mode, resume)
  if (r.mode === 'foundation') return next(r.resume)
  if (s.misses) {
    const base = foundation(p, r.id)
    if (base) return next(base, 'foundation', r.id)
    // Keep the first retry at the same difficulty.
    next(r.id, r.mode)
    if (s.misses === 1) p.current = freshRound(r.id, r.level, s.recent, r.mode)
    return
  }
  if (!s.mastered) return next(r.id, r.mode)
  const open = eligible(p)
  const review = due(p, now)[0]
  if (review && (!open.length || p.sinceReview >= p.policy.reviewGap)) return next(review.id, 'review')
  if (open.length) return next(open[0].id)
  const oldest = mastered(p).sort((a, b) => p.stats[a.id].last - p.stats[b.id].last)
  next(oldest[0].id, 'review')
}
