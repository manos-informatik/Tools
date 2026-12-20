import { catalog, concept } from './catalog'
import { check, answerText } from './check'
import { landscape } from './landscape'
import { musicButton } from './music'
import { discover, secrets } from './secrets'
import { offerPrompt } from './task-prompt'
import {
  advance,
  freshRound,
  jumpTo,
  mastered,
  materialize,
  requirements,
  resumeSkipped,
  start,
  submit,
  type Round,
} from './learning'
import { signature } from './model'
import { coinUnit } from './pet'
import { recordAnswer, different } from './rewards'
import { planControls } from './plan'
import { isMix, mixes } from './mix'
import type { Level } from './model'
import { petPanel } from './pet-panel'
import { petProgress, stages, tricks } from './pet-items'
import { achievements } from './achievements'
import { mainAwards } from './award-view'
import { loadPanel, progressPanel, saveFile, solution, teacherPanel, type Practice } from './panels'
import { restore, save } from './storage'
import { el, escape, icon, problem, steps } from './view'

const setScenery = landscape(el<HTMLCanvasElement>('scene'))
const setMusic = musicButton()
for (const b of document.querySelectorAll<HTMLElement>('[data-icon]'))
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon!))
const loaded = restore()
let p = loaded.state
type Session = Practice & {
  index: number
  streak: number
  current: Round
  checked: boolean
  draft: string
  recent: Map<string, string[]>
}
let practice: Session | undefined
const state = () => practice ?? p
const item = () => materialize(state().current)
const input = el<HTMLInputElement>('answer')
const form = el<HTMLFormElement>('form')
const binary = el('binary')
let options: HTMLButtonElement[] = []
const feedback = el('feedback')
const button = el<HTMLButtonElement>('submit')
const exercise = el('exercise')
el('warning').textContent = loaded.warning
// The exercise remains usable even on devices without a 2D canvas.
const graphics = el<HTMLCanvasElement>('kitten').getContext('2d')
el('petBar').hidden = !graphics
const friend = graphics ? petPanel(() => p, persist, (effect, sky) => {
  setScenery(effect, sky, p.pet.life.quiet)
  setMusic(sky)
}) : { sync() {}, react() {} }
const syncPlan = planControls(() => p, () => replaceProgress(p))
const practiceMisses = new Map<string, number>()

function persist() {
  el('warning').textContent = save(p) ? '' : 'Automatisches Speichern nicht möglich. Nutze „Fortschritt speichern“ für eine Datei.'
}
function write(raw: string) {
  el('transferStatus').textContent = ''
  state().draft = raw
  if (!practice) persist()
  feedback.replaceChildren()
  feedback.className = ''
}
function choose(v: string) {
  for (const opt of options) opt.setAttribute('aria-pressed', String(opt.value === v))
}
function setOptions(labels: string[], truth: boolean) {
  binary.setAttribute('aria-label', labels[0] === 'true' ? 'Wahrheitswert' : 'Antwort auswählen')
  binary.classList.toggle('symbols', labels.length > 2)
  options = labels.map((label, index) => {
    const opt = document.createElement('button')
    opt.type = 'button'
    opt.textContent = label
    opt.value = truth ? String(index === 0) : label
    opt.onclick = () => {
      if (state().checked) return
      state().draft = opt.value
      form.requestSubmit()
    }
    return opt
  })
  binary.replaceChildren(...options)
}
binary.onkeydown = (e) => {
  if (['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
    const opt = options[(options.indexOf(e.target as HTMLButtonElement) + delta + options.length) % options.length]
    opt.focus()
    write(opt.value)
    choose(opt.value)
  }
}
input.oninput = () => write(input.value)
function render(focus = true, earned = 0) {
  mainAwards(p, el('mainAwards'))
  el('courseSettings').hidden = !!practice
  if (!practice) syncPlan()
  friend.sync(state().current.level === 2)
  const r = state().current,
    t = item(),
    checked = state().checked
  const c = concept(r.id),
    stats = p.stats[c.id]
  const truth = typeof t.answer === 'boolean'
  el('symbol').innerHTML = icon(c.group === catalog[0].group ? 'math' : 'code')
  el('topicGroup').textContent =
    r.mode === 'review' ? 'Wiederholung' : r.mode === 'foundation' ? 'Grundlagen' : c.group
  el('topic').textContent = r.mix && isMix(r.id) ? mixes[r.id].title : c.title
  if (r.mix) el('topicGroup').textContent = 'Kombiaufgabe'
  el('number').textContent = `Aufgabe ${practice ? practice.index + 1 : p.turns + Number(!checked || !!r.revealed)}`
  if (!practice) {
    const ids = p.plan.focus.length ? p.plan.focus : catalog.map(c => c.id)
    el('number').innerHTML += `<small>${ids.filter(id => p.stats[id].mastered).length} / ${ids.length} sicher</small>`
  }
  el('banner').hidden = el('practiceTools').hidden = !practice
  el('transfer').hidden = !!practice
  el('transferStatus').textContent = ''
  exercise.innerHTML = problem(t)
  const choices = t.flow?.choices ?? (truth ? ['true', 'false'] : [])
  setOptions(choices, truth)
  input.hidden = choices.length > 0
  input.value = input.hidden ? '' : state().draft
  input.inputMode =
    typeof t.answer === 'string'
      ? 'text'
      : ['minusEq', 'float', 'fraction', 'cast', 'params'].includes(c.id)
        ? 'text'
        : 'numeric'
  input.placeholder = typeof t.answer === 'string' ? 'Dein Text' : 'Deine Antwort'
  input.readOnly = checked
  binary.hidden = !input.hidden
  choose(state().draft)
  for (const opt of options) {
    opt.disabled = checked
    if (checked && opt.value === String(t.answer)) opt.classList.add('correct')
    else if (checked && opt.value === state().draft) opt.classList.add('incorrect')
  }
  button.hidden = input.hidden && !checked
  button.innerHTML = button.hidden ? '' : checked ? 'Weiter' + icon('next') : 'Prüfen' + icon('enter')
  el('promptActions').hidden = true
  feedback.replaceChildren()
  feedback.className = ''
  if (checked) {
    const ok = check(t, state().draft).correct
    const attempt = t.flow ? answerText(t, state().draft) : state().draft
    if (!ok) offerPrompt(t, c.title, attempt)
    feedback.className = ok ? 'success' : 'error'
    const remaining = catalog.length - mastered(p).length
    let success = 'Richtig!'
    if (!practice && remaining === 0) success = 'Alle Kompetenzen sicher · Weiter üben'
    else if (!practice && remaining === p.skipped.length) {
      success = 'Richtig! Unter „Fortschritt“ kannst du übersprungene Themen nachholen.'
    }
    if (r.revealed) success = 'Richtig! Mit Musterlösung · ohne Wertung'
    else if (p.pet.kind && !p.pet.hidden) {
      if (earned) success += ` · +${earned} ${coinUnit(earned)}`
      if (p.pet.wallet.pending) {
        success += ` · ${p.pet.wallet.pending} ${coinUnit(p.pet.wallet.pending)} vorgemerkt`
        if (!p.pet.coins) success += ' · Löse noch eine Aufgabe mit anderem Ergebnis.'
      }
    }
    feedback.innerHTML = ok
      ? icon('check') + success
      : `<div><span class="correction"><span class="sr-only">Deine Antwort </span><s>${escape(attempt)}</s> → <span class="sr-only">Richtig ist </span><b>${escape(answerText(t))}</b></span>${steps(t)}</div>`
  }
  const { distinct } = requirements(p.policy, stats, c.id)
  const n = stats.mastered ? distinct : Math.min(stats.evidence.length, distinct)
  const meter = el('meter')
  meter.title = `${c.title} · ${n} von ${distinct} verschiedenen Treffern · Serie ${stats.streak}`
  meter.setAttribute('aria-label', meter.title)
  meter.innerHTML = practice
    ? ['Leicht', 'Mittel', 'Schwer'][r.level]
    : Array.from({ length: distinct }, (_, i) => `<i class="${i < n ? 'filled' : ''}"></i>`).join('')
  el('hint').classList.toggle('emphasis', stats.misses >= 2 && !practice)
  el('hint').innerHTML =
    icon('bulb') + (stats.misses >= 3 && !practice ? 'Gelöstes Beispiel' : 'Beispiel anzeigen')
  if (focus) {
    if (checked) button.focus()
    else if (input.hidden) (options.find((b) => b.value === state().draft) ?? options[0]).focus()
    else input.focus()
  }
}

function practiceNext() {
  if (!practice) return
  const { ids, level, streak, current, recent } = practice
  recent.set(current.id, [signature(item()), ...(recent.get(current.id) ?? [])].slice(0, 5))
  const id = ids[++practice.index % ids.length]
  const difficulty = Math.max(0, Math.min(2, level + Math.floor(streak / 3) - (practiceMisses.get(id) ?? 0))) as Level
  practice.current = freshRound(id, difficulty, recent.get(id) ?? [], 'learn', '',
    t => !p.pet.wallet.pending || different(p.pet, t))
  practice.checked = false
  practice.draft = ''
  render()
}

form.onsubmit = (e) => {
  e.preventDefault()
  const before = p.pet.coins
  if (state().checked) {
    if (practice) return practiceNext()
    advance(p)
  } else {
    const raw = state().draft
    const result = check(item(), raw)
    if (!result.valid) {
      feedback.className = 'error'
      if (feedback.textContent !== result.message) feedback.textContent = result.message
      if (input.hidden) options[0].focus()
      else input.focus()
      return
    }
    const round = state().current
    const stats = p.stats[round.id]
    const misses = practice ? practiceMisses.get(round.id) ?? 0 : stats.misses
    const wasMastered = stats.mastered
    const section = concept(round.id).group
    const earnedBefore = achievements(p).some(a => a.section === section && a.earned)
    const gold = p.pet.life.gold
    const previous = petProgress(p)
    if (practice) {
      practice.checked = true
      if (!round.revealed) {
        practiceMisses.set(round.id, result.correct ? 0 : misses + 1)
        practice.streak = result.correct ? practice.streak + 1 : 0
        recordAnswer(p.pet, round.level, item(), result.correct, true)
      }
    } else submit(p, raw)
    const found = result.correct && !round.revealed ? discover(p.pet) : []
    persist()
    render(true, p.pet.coins - before)
    if (found.length) feedback.append(' · Entdeckerbuch +', String(found.length), ' · ', found.map(id => secrets[id].name).join(', '))
    if (round.revealed) return
    const award = !earnedBefore && stats.interval > 0
      ? achievements(p).find(a => a.earned && a.section === section)
      : undefined
    if (award) feedback.append(' · Abzeichen für „' + award.section + '“')
    if (!p.pet.kind || p.pet.hidden) return
    if (!result.correct) {
      friend.react(misses ? 'courage' : 'hard')
      return
    }
    const now = petProgress(p)
    const learned = now.known.find(key => !previous.known.includes(key))
    const cheer = misses > 0 || (!practice && !wasMastered && stats.mastered)
    const recovered = p.pet.life.gold > gold
    friend.react(award ? 'award' : recovered ? 'gold' : learned ? 'trick' : cheer ? 'cheer' : 'good',
      !award && now.hits % 3 === 0)
    const news = [
      now.xp > previous.xp && '+' + (now.xp - previous.xp) + ' XP',
      recovered && 'Goldenes Herz',
      now.stage > previous.stage && stages[now.stage].name,
      learned && 'Neuer Trick · ' + tricks[learned].name,
    ].filter(Boolean)
    if (news.length) feedback.append(' · ' + news.join(' · '))
    return
  }
  persist()
  render()
}
el('hint').onclick = () => {
  const r = state().current
  const variant = item().variant
  const alternative = freshRound(
    r.id,
    r.level,
    [signature(item())],
    'learn',
    '',
    variant ? (ex) => ex.variant === variant : undefined,
    r.mix,
  )
  solution(materialize(alternative), 'Beispiel · ' + concept(r.id).title)
}
function replaceProgress(next = start()) {
  practice = undefined
  p = next
  persist()
  render()
}
el('progress').onclick = () =>
  progressPanel(p, state().current.id, replaceProgress, (id) => {
    if (id === null) resumeSkipped(p)
    else jumpTo(p, id)
    replaceProgress(p)
  }, () => { persist(); friend.sync() })
el('saveFile').onclick = () => saveFile(p, el('transferStatus'))
el('mainAwards').onclick = () => {
  el('progress').click()
  el<HTMLDetailsElement>('achievements').open = true
  el('achievements').querySelector('summary')!.focus()
}
el('modal').addEventListener('close', () => mainAwards(p, el('mainAwards')))
const picker = el<HTMLInputElement>('file')
el('loadFile').onclick = () => picker.click()
picker.onchange = () => {
  const file = picker.files?.[0]
  picker.value = ''
  if (file) void loadPanel(p, file, (next) => {
    replaceProgress(next)
    el('transferStatus').textContent = 'Lernstand geladen. Du kannst direkt weiterarbeiten.'
  })
}
function reveal() {
  if (state().checked) return
  state().current.revealed = true
  p.pet.wallet.run = 0
  if (practice) practice.streak = 0
  else p.plan.streak = 0
  persist()
}
el('teacher').onclick = () => {
  teacherPanel(
    p,
    state().current.id,
    item(),
    practice,
    (settings) => {
      practiceMisses.clear()
      const current = freshRound(settings.ids[0], settings.level, [signature(item())], 'learn', '',
        t => !p.pet.wallet.pending || different(p.pet, t))
      practice = { ...settings, current, streak: 0, index: 0, checked: false, draft: '', recent: new Map() }
      render()
    },
    () => {
      persist()
      render(false)
    },
  )
  const details = el<HTMLDetailsElement>('reveal')
  details.ontoggle = () => {
    if (details.open && details.isConnected) reveal()
  }
}
el('end').onclick = () => {
  practice = undefined
  render()
}
el('skip').onclick = practiceNext
el('solution').onclick = () => {
  reveal()
  solution(item(), 'Musterlösung · ohne Wertung')
}
const screenButton = el('fullscreen')
screenButton.hidden = !document.fullscreenEnabled
screenButton.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    el('warning').textContent = 'Der Browser erlaubt hier kein Vollbild.'
  }
}
document.onfullscreenchange = () => {
  screenButton.title = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild'
  screenButton.setAttribute('aria-label', screenButton.title)
  screenButton.innerHTML = icon(document.fullscreenElement ? 'exit' : 'expand')
}
if (!loaded.warning) persist()
render()
