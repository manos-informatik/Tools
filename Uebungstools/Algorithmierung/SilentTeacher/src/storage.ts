import { byId, catalog, concept } from './catalog'
import { defaults, limits, storageKey, type Policy } from './config'
import { advance, materialize, resumeCourse, start, type Progress, type Stats } from './learning'
import { check } from './check'
import { animals, durationMinutes, menu, minute } from './pet'
import { items, petProgress, slot, unlocked, movable, type Item } from './pet-items'
import { isMix } from './mix'
import { achievements } from './achievements'
import { pack, unpack, rememberBook } from './save-format'
import { readSkin } from './skin'
import { secrets } from './secrets'
import { wallet, reward } from './rewards'
import type { Animal } from './pet'

function insist(ok: unknown): asserts ok {
  if (!ok) throw Error('Ungültiger Java-Lernstand')
}
function number(n: unknown, max = Number.MAX_SAFE_INTEGER - 1_000_000_000) {
  insist(typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max)
  return n
}
function str(s: unknown, max = 1500) {
  insist(typeof s === 'string' && s.length <= max)
  return s
}
function flag(b: unknown) {
  insist(typeof b === 'boolean')
  return b
}
function stats(s: Stats): Stats {
  insist(Array.isArray(s.evidence) && s.evidence.length <= 10)
  insist(Array.isArray(s.recent) && s.recent.length <= 5)
  const patterns = Object.fromEntries(
    Object.entries(s.patterns).map(([k, v]) => {
      insist(/^[\p{L} ]{1,40}$/u.test(k) && !Object.hasOwn(Object.prototype, k))
      return [k, number(v)]
    }),
  )
  insist(s.streak <= s.right && s.misses <= s.wrong && (!s.streak || !s.misses))
  insist(Object.values(patterns).reduce((a, b) => a + b, 0) === s.wrong)
  return {
    right: number(s.right),
    wrong: number(s.wrong),
    streak: number(s.streak),
    misses: number(s.misses),
    mastered: flag(s.mastered),
    mixed: s.mixed === undefined ? false : flag(s.mixed),
    last: number(s.last),
    due: number(s.due),
    dueTurn: number(s.dueTurn),
    interval: number(s.interval, 32),
    pattern: str(s.pattern, 40),
    repeats: number(s.repeats),
    patterns,
    evidence: s.evidence.map((e) => ({
      key: str(e.key),
      variant: str(e.variant, 32),
      result: str(e.result, 80),
      level: number(e.level, 2) as 0 | 1 | 2,
    })),
    recent: s.recent.map((v) => str(v)),
  }
}

// Earlier files store the displayed option labels in drafts and mastery evidence.
const renamed = new Map([
  ['Ein- / Ausgabe', 'Ein-/Ausgabe'], ['Richtung', 'Ablaufpfeil'],
  ['Beginn oder Abschluss', 'Start oder Ende angeben'], ['Wert verändern', 'Variablenwert verändern'],
  ['Daten lesen oder zeigen', 'Daten ein- oder ausgeben'], ['Nächster Schritt', 'Ablaufrichtung anzeigen'],
  ['Wiederholung', ''], ['Zurück zur Prüfung', ''],
])
function updateSymbols(p: Progress, now: number) {
  for (const id of ['flowSymbols', 'flowRoles']) {
    const s = p.stats[id]
    s.evidence = s.evidence.filter(e => e.variant !== 'Wiederholung')
    for (const e of s.evidence) {
      e.variant = renamed.get(e.variant) ?? e.variant
      e.result = renamed.get(e.result) ?? e.result
    }
    const paused = p.paused[id]
    if (paused) paused.draft = renamed.get(paused.draft) ?? paused.draft
    if (p.current.id !== id) continue
    const replacement = renamed.get(p.draft)
    p.draft = replacement ?? p.draft
    // Keep an already graded result, even if the question or chosen option was retired.
    if (p.checked && (replacement === '' || s.recent[0]?.endsWith('nach oben zurückführender Pfeil'))) advance(p, now)
  }
}

// Preserve previous answers and earned XP without scheduling these topics again.
const retired = ['add', 'sub', 'order', 'brackets', 'negative', 'exact', 'signed', 'signedMod']

export function deserialize(raw: string, now = Date.now()): Progress {
  insist(raw.length < 2_000_000)
  const { state: data, book } = unpack(raw)
  insist(data.version === 1)
  const p = start()
  for (const k of Object.keys(limits) as (keyof Policy)[]) {
    const [min, max] = limits[k]
    p.policy[k] = number(data.policy[k], max)
    insist(p.policy[k] >= min)
  }
  // Version 1 saves created before the flowchart section have no entries for it.
  const legacy = catalog.every(c => c.group !== 'Flussdiagramme' || !(c.id in data.stats))
  const oldNumbers = !Object.hasOwn(data.stats, 'randomBounds')
  if (oldNumbers && p.policy.required === 3 && p.policy.streak === 2 && p.policy.reviewGap === 6) {
    p.policy.required = defaults.required
  }
  for (const c of catalog) {
    if (legacy && c.group === 'Flussdiagramme') continue
    if (oldNumbers && c.id === 'randomBounds') continue
    const s = stats(data.stats[c.id])
    p.stats[c.id] = s
  }
  for (const id of retired) {
    if (Object.hasOwn(data.stats, id)) p.stats[id] = stats(data.stats[id])
  }
  const sum = Object.values(p.stats).reduce((total, s) => total + s.right + s.wrong, 0)
  if ((oldNumbers || data.legacyNumbersAward === true) &&
      ['add', 'mul', 'divide', 'mod'].every(key => p.stats[key]?.interval > 0)) {
    p.legacyNumbersAward = true
  }
  if (data.displayed !== undefined) {
    const earned = achievements(p).filter(a => a.earned).map(a => a.key)
    insist(Array.isArray(data.displayed) && data.displayed.every(key => earned.includes(key)))
    insist(new Set(data.displayed).size === data.displayed.length)
    p.displayed = [...data.displayed]
  }
  if (data.pet === undefined) {
    // Older files earn the same coins for work already completed.
    for (const s of Object.values(p.stats)) {
      p.pet.coins += s.right + (s.interval ? 5 : 0)
    }
    number(p.pet.coins)
  } else {
    const { kind, name, hidden, coins, inventory, wallet } = data.pet
    insist(kind === null || (typeof kind === 'string' && Object.hasOwn(animals, kind)))
    const nickname = str(name, 20).trim()
    insist(kind ? nickname.length > 0 : !nickname)
    p.pet.kind = kind
    p.pet.name = nickname
    p.pet.hidden = flag(hidden)
    // Only the current menu is copied into the new save, so this refund happens once.
    const oldStock: Record<string, unknown> = inventory
    let balance = number(coins)
    for (const [food, price] of Object.entries({ apple: 5, carrot: 10, snack: 25, feast: 50 })) {
      if (Object.hasOwn(oldStock, food)) balance += number(oldStock[food]) * price
    }
    p.pet.coins = number(balance)
    if (wallet !== undefined) {
      p.pet.wallet = { pending: number(wallet.pending, 3), result: str(wallet.result, 80), run: number(wallet.run, 9) }
      insist(Boolean(wallet.pending) === Boolean(wallet.result))
    }
    const effect = data.pet.transformation
    for (const food of menu) {
      // These four foods did not exist in saves without a transformation field.
      if (effect === undefined && food !== 'star' && inventory[food] === undefined) continue
      p.pet.inventory[food] = number(inventory[food])
    }
    if (effect !== undefined && effect !== null) {
      insist(kind && menu.includes(effect.food))
      // Old saves counted ten answers. Keep the same fraction of the new five minutes.
      let expiresAt: number
      if ('left' in effect) {
        const left = number(effect.left, 10)
        insist(left > 0 && !Object.hasOwn(effect, 'expiresAt'))
        expiresAt = now + durationMinutes * minute * left / 10
      } else {
        expiresAt = number(effect.expiresAt)
        insist(expiresAt > 0)
      }
      if (expiresAt > now) {
        p.pet.transformation = { food: effect.food, expiresAt: Math.min(expiresAt, now + durationMinutes * minute) }
      }
    }
    // Older versions only saved the unfinished practice round.
    const oldHits = (data.pet as { practiceHits?: number }).practiceHits
    if (oldHits !== undefined) p.pet.life.practice = number(oldHits, 4)
    const life = data.pet.life
    if (life !== undefined) {
      const state = p.pet.life
      if (life.foodXp !== undefined) state.foodXp = number(life.foodXp)
      state.practice = number(life.practice)
      if (oldHits !== undefined) insist(state.practice % 5 === oldHits)
      const { learned, hits } = petProgress(p)
      if (life.discoveries !== undefined) {
        insist(life.discoveries && typeof life.discoveries === 'object' && !Array.isArray(life.discoveries))
        for (const [id, count] of Object.entries(life.discoveries)) {
          insist(Object.hasOwn(secrets, id))
          state.discoveries[id as keyof typeof secrets] = number(count, 3)
        }
      }
      if (life.quiet !== undefined) state.quiet = flag(life.quiet)
      if (life.styles !== undefined) {
        insist(life.styles && typeof life.styles === 'object' && !Array.isArray(life.styles))
        for (const [kind, style] of Object.entries(life.styles)) {
          insist(Object.hasOwn(animals, kind))
          state.styles[kind as Animal] = readSkin(style, learned)
        }
      }
      number(hits)
      state.gold = number(life.gold, sum)
      const list = (keys: Item[]) => {
        insist(Array.isArray(keys) && keys.every(k => typeof k === 'string' && Object.hasOwn(items, k)))
        insist(new Set(keys).size === keys.length)
        return [...keys]
      }
      state.owned = list(life.owned)
      insist(state.owned.every(k => items[k].price > 0))
      state.active = list(life.active)
      insist(state.active.every(k => state.owned.includes(k) || unlocked(k, learned)))
      insist(new Set(state.active.map(slot)).size === state.active.length)
      if (life.spots !== undefined) {
        insist(life.spots && typeof life.spots === 'object' && !Array.isArray(life.spots))
        for (const [key, x] of Object.entries(life.spots)) {
          const item = key as Item
          insist(movable(item) && state.owned.includes(item))
          state.spots[item] = number(x, 100)
        }
      }
    }
  }
  p.turns = number(data.turns)
  insist(sum === p.turns)
  p.sinceReview = number(data.sinceReview, p.turns)
  if (data.plan !== undefined) {
    const { level, focus, streak } = data.plan
    number(level, 2)
    insist(Array.isArray(focus) && focus.length <= Object.keys(p.stats).length &&
      focus.every(key => byId.has(key) || (retired.includes(key) && Object.hasOwn(p.stats, key))))
    p.plan = { level, focus: [...new Set(focus.filter(key => byId.has(key)))], streak: number(streak, p.turns) }
    const { shuffle } = data.plan
    if (shuffle !== undefined) {
      insist(!focus.length && Array.isArray(shuffle) && shuffle.length < catalog.length &&
        new Set(shuffle).size === shuffle.length && shuffle.every(id => byId.has(id) && id !== data.current.id))
      insist(data.current.level === level && data.current.mode !== 'foundation')
      p.plan.shuffle = [...shuffle]
    }
  }
  p.checked = flag(data.checked)
  p.draft = str(data.draft, 80)
  const { id, level, seed, mode, resume } = data.current
  const known = (key: string) => typeof key === 'string' && Object.hasOwn(p.stats, key)
  const obsolete = retired.includes(id) || retired.includes(resume)
  insist(known(id) && ['learn', 'review', 'foundation'].includes(mode))
  insist(mode === 'foundation' ? known(resume) && (obsolete || concept(resume).requires.includes(id)) : resume === '')
  number(level, 2)
  p.current = { id, level, seed: number(seed, 4294967295), mode, resume }
  function flags(key: string, round: Pick<Progress['current'], 'mix' | 'revealed'>) {
    if (round.mix !== undefined) insist(flag(round.mix) && isMix(key))
    if (round.revealed !== undefined) flag(round.revealed)
    return { ...(round.mix && { mix: true }), ...(round.revealed && { revealed: true }) }
  }
  Object.assign(p.current, flags(id, data.current))
  // Earlier version 1 files have no manually skipped or paused topics.
  if (data.skipped !== undefined) {
    insist(Array.isArray(data.skipped) && data.skipped.length <= Object.keys(p.stats).length)
    insist(data.skipped.every((key) => known(key) && !p.stats[key].mastered && key !== id && key !== resume))
    p.skipped = [...new Set(data.skipped.filter(key => byId.has(key)))]
  }
  if (data.paused !== undefined) {
    insist(data.paused && typeof data.paused === 'object' && !Array.isArray(data.paused))
    for (const [key, task] of Object.entries(data.paused)) {
      if (retired.includes(key)) continue
      insist(byId.has(key) && (key !== id || mode === 'foundation' || !!p.plan.shuffle))
      number(task.level, 2)
      p.paused[key] = { level: task.level, seed: number(task.seed, 4294967295), draft: str(task.draft, 80), ...flags(key, task) }
    }
  }
  updateSymbols(p, now)
  if (oldNumbers) {
    // Only the new exact divisions and int/int comparisons change a saved answer.
    const changed = (key: string, round: Pick<Progress['current'], 'seed' | 'level'>) => {
      if (key !== 'mod' && key !== 'fraction') return false
      const { variant } = materialize({ ...p.current, ...round, id: key })
      return variant === 'exact' || variant === 'integer'
    }
    for (const [key, round] of Object.entries(p.paused)) {
      if (changed(key, round)) round.draft = ''
    }
    if (changed(id, p.current)) {
      if (p.checked) advance(p, now)
      else p.draft = ''
    }
  }
  if (obsolete) resumeCourse(p, now)
  if (p.checked) {
    const result = check(materialize(p.current), p.draft)
    insist(result.valid && (p.current.revealed || result.correct === p.stats[p.current.id].streak > 0))
  }
  if (book) {
    insist(book.opening + book.earned <= maxIncome(p))
    rememberBook(p, book)
  }
  return p
}

// The open series cannot have already earned its tenth-answer bonus.
// Pending coins are credited with the next different answer.
function maxIncome(p: Progress) {
  const { hits, learned } = petProgress(p)
  const { run, pending } = p.pet.wallet
  const completed = hits - run
  insist(completed >= 0)
  const bonus = Math.floor(completed / 10) * 15 + (completed % 10 >= 5 ? 5 : 0) + (run >= 5 ? 5 : 0)
  return hits * Math.max(...reward.correct) - pending + bonus + learned * reward.topic
}

export function readProgress(raw: string) {
  const state = deserialize(raw)
  let warning = ''
  if (raw.trimStart().startsWith('{')) {
    // Older versions only recorded a partial count of practice answers.
    const { hits } = petProgress(state)
    if (hits < state.pet.wallet.run || !hits) state.pet.wallet = wallet()
    const limit = maxIncome(state)
    if (state.pet.coins > limit) {
      state.pet.coins = limit
      warning = 'Der alte Münzstand passt nicht zum Lernfortschritt. Übernommen werden höchstens ' + limit + ' Münzen. Deine Lernerfolge bleiben erhalten.'
    }
    rememberBook(state)
  }
  return { state, warning }
}

export function restore() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) return readProgress(raw)
    return { state: start(), warning: '' }
  } catch {
    return { state: start(), warning: 'Lernstand nicht lesbar. Über „Fortschritt laden“ kannst du deine Datei öffnen.' }
  }
}
export function save(p: Progress) {
  try {
    localStorage.setItem(storageKey, pack(p))
    return true
  } catch {
    return false
  }
}

export function download(p: Progress) {
  const blob = new Blob([pack(p)], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join('-')
  link.download = `Java-Lernstand-${date}_${time}.slprogress`
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return link.download
}
