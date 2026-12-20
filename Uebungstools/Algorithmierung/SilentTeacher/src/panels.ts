import { catalog, concept, groups } from './catalog'
import { achievements } from './achievements'
import { awardList, showcase } from './award-view'
import { defaults, limits, type Policy } from './config'
import { due, mastered, nextTopic, type Progress } from './learning'
import { coinUnit } from './pet'
import { download, readProgress } from './storage'
import { el, escape, icon, problem, steps } from './view'
import type { Level, Task } from './model'

const modal = el<HTMLDialogElement>('modal')
const content = el('content')
export const close = () => modal.close()
el('close').onclick = close
modal.onclick = (e) => {
  const r = modal.getBoundingClientRect()
  if (
    e.target === modal &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    close()
}

export function panel(heading: string, html: string) {
  el('heading').textContent = heading
  content.innerHTML = html
  if (!modal.open) modal.showModal()
  el('close').focus()
  content.scrollTop = 0
}
export function solution(t: Task, heading: string) {
  panel(heading, `<div class="example">${problem(t, true)}${steps(t)}</div>`)
}

function summary(p: Progress) {
  const learned = mastered(p).length,
    misses = Object.values(p.stats).reduce((a, s) => a + s.wrong, 0)
  return `<div class="stats">
    <div><b>${learned} / ${catalog.length}</b>Sicher</div>
    <div><b>${p.turns - misses}</b>Richtig</div>
    <div><b>${misses}</b>Fehler</div>
    <div><b>${due(p, Date.now()).length}</b>Fällig</div>
  </div>`
}
function topics(p: Progress, activeId: string, select = false, checked: string[] = []) {
  const active = concept(activeId)
  return groups
    .map((group, i) => {
      const rows = catalog.filter((c) => c.group === group)
      const learned = rows.filter((c) => p.stats[c.id].mastered).length
      const current = group === active.group ? ' <span class="current-group">Aktuell</span>' : ''
      return `<details>
      <summary>${group}${current}<small>${learned} / ${rows.length}</small></summary>
      ${select ? `<button class="toggle" data-group="${i}">Gruppe umschalten</button>` : ''}
      ${rows
        .map((c) => {
          const s = p.stats[c.id]
          const stats = `${s.right} richtig · ${s.wrong} falsch · Serie ${s.streak}`
          let status = s.right + s.wrong ? 'In Arbeit' : 'Offen'
          if (p.skipped.includes(c.id)) status = 'Übersprungen'
          if (active === c) status = 'Aktuell'
          if (s.mastered) status = s.mixed ? 'Im Mix gelöst' : 'Sicher'
          const badge = `<small class="${s.mastered ? 'ok' : active === c ? 'active' : ''}">${status}</small>`
          if (!select) {
            return `<button class="row topic-link" data-id="${c.id}" ${active === c ? 'aria-current="step"' : ''}>
              <span>${c.title}<small>${stats}</small></span>
              ${badge}${icon('next')}
            </button>`
          }
          const errors = Object.entries(s.patterns)
            .map(([k, v]) => escape(k) + ' × ' + v)
            .join(', ')
          return `<label class="row">
          <input type="checkbox" name="topics" value="${c.id}" ${checked.includes(c.id) ? 'checked' : ''}>
          <span>${c.title}<small>${stats}${errors ? '<br>' + errors : ''}</small></span>
          ${badge}
          <button type="button" class="jump" data-id="${c.id}" title="Direkt üben" aria-label="${c.title} direkt üben">${icon('next')}</button>
        </label>`
        })
        .join('')}
    </details>`
    })
    .join('')
}

export function saveFile(p: Progress, status: HTMLElement) {
  const name = download(p)
  status.textContent = `Download gestartet · ${name}
Nimm die Datei mit und öffne sie am anderen Gerät über „Fortschritt laden“ unter der Aufgabe.`
}

export async function loadPanel(p: Progress, file: File, load: (state: Progress) => void) {
  panel('Lernstand laden', '<div id="confirm" role="status">Datei wird geprüft …</div>')
  const preview = el('confirm')
  let next: Progress
  let warning = ''
  try {
    if (file.size > 2_000_000) throw Error()
    const raw = await file.text()
    if (/\.slprogress$/i.test(file.name) && !raw.startsWith('SLP2.')) throw Error()
    const imported = readProgress(raw)
    next = imported.state
    warning = imported.warning
  } catch {
    if (!modal.open || !preview.isConnected) return
    preview.innerHTML = `<p>Ungültige Datei. Wähle einen unveränderten Lernstand (.slprogress oder ältere .json). Dein Stand bleibt erhalten.</p>
      <div class="actions"><button id="retry" class="secondary">Andere Datei wählen</button></div>`
    el('retry').onclick = () => el('file').click()
    el('retry').focus()
    return
  }
  if (!modal.open || !preview.isConnected) return
  const older = next.turns < p.turns
  preview.innerHTML = `
    <small>${escape(file.name)}</small>
    ${warning ? '<p class="caution">' + escape(warning) + '</p>' : ''}
    <h3>${concept(next.current.id).title} · Aufgabe ${next.turns + Number(!next.checked)}</h3>
    <div class="stats">
      <div><b>${p.turns}</b>Hier bearbeitet</div>
      <div><b>${next.turns}</b>In der Datei bearbeitet</div>
    </div>
    ${older ? '<p class="caution">In der Datei sind weniger Aufgaben bearbeitet als auf diesem Gerät.</p>' : ''}
    <p>${next.pet.kind ? escape(next.pet.name) : 'Kein Haustier'} · ${next.pet.coins} ${coinUnit(next.pet.coins)}</p>
    <p>Beim Laden ersetzt du deinen Lernstand samt Haustier und Vorräten auf diesem Gerät.</p>
    <div class="actions">
      <button id="cancel">Abbrechen</button>
      <button id="apply" class="primary">Lernstand übernehmen</button>
    </div>`
  el('cancel').onclick = close
  el('apply').onclick = () => {
    close()
    load(next)
  }
  el('cancel').focus()
}

export function progressPanel(p: Progress, activeId: string, reset: () => void, navigate: (id: string | null) => void, save: () => void) {
  const next = nextTopic(p)
  const all = achievements(p)
  panel(
    'Lernfortschritt',
    summary(p) +
      `
    <div class="actions progress-files">
      <button id="export" class="secondary" title="Lernstand speichern">${icon('down')} Speichern</button>
      <button id="import" class="secondary" title="Lernstand laden">${icon('up')} Laden</button>
      <button id="reset" class="danger">Zurücksetzen</button>
    </div>
    <div id="progressStatus" role="status"></div>
    <label class="quiet"><input id="quiet" type="checkbox" ${p.pet.life.quiet ? 'checked' : ''}> Hintergrundanimationen ausschalten</label>
    <details id="achievements">
      <summary>Erfolge <small>${all.filter(a => a.earned).length} / ${all.length}</small>
        <span class="showcase" id="progressAwards">${showcase(p)}</span>
      </summary>
      <p>${all.every(a => a.earned) ? 'Du hast alle Abschnitte geschafft!' : 'Sichere jedes Thema eines Abschnitts einmal, um sein Abzeichen zu erhalten.'}
        Wähle aus, welche Abzeichen hier und bei deinem Haustier zu sehen sind.</p>
      <div id="awardList"></div>
    </details>
    <p>Wähle ein Thema, um dort weiterzulernen.</p>
    <div class="topic-actions">
      ${next ? `<button class="secondary" data-id="${next.id}" id="skipTopic" title="Weiter zu ${next.title}">${icon('skip')} Thema überspringen</button>` : ''}
      ${p.skipped.length ? `<button class="secondary" id="resumeTopics">Übersprungene nachholen (${p.skipped.length})</button>` : ''}
    </div>
    ${topics(p, activeId)}`,
  )
  awardList(p, el('awardList'), el('progressAwards'), save)
  el<HTMLInputElement>('quiet').onchange = () => {
    p.pet.life.quiet = el<HTMLInputElement>('quiet').checked
    save()
  }
  for (const button of content.querySelectorAll<HTMLButtonElement>('button[data-id], #resumeTopics')) {
    button.onclick = () => {
      close()
      navigate(button.dataset.id ?? null)
    }
  }
  const status = el('progressStatus')
  el('export').onclick = () => saveFile(p, status)
  el('import').onclick = () => el('file').click()
  el('reset').onclick = () => {
    status.innerHTML = `<div class="notice">Lernstand, Haustier, Münzen, Vorräte und Einstellungen auf diesem Gerät zurücksetzen?
      <div class="actions"><button id="cancel">Abbrechen</button><button class="secondary" id="apply">Zurücksetzen</button></div></div>`
    el('cancel').onclick = () => {
      status.replaceChildren()
      el('reset').focus()
    }
    el('apply').onclick = () => {
      close()
      reset()
    }
    el('cancel').focus()
  }
}

export type Practice = { ids: string[]; level: Level }
export function teacherPanel(
  p: Progress,
  activeId: string,
  t: Task,
  practice: Practice | undefined,
  activate: (s: Practice) => void,
  savePolicy: () => void,
) {
  const fields: Record<keyof Policy, string> = {
    required: 'Verschiedene Treffer',
    streak: 'Richtige in Folge',
    reviewGap: 'Pause vor Wiederholung (Aufgaben)',
  }
  panel(
    'Lernmodus',
    `
    <p>Freies Üben zählt für Münzen. Der Themenfortschritt bleibt gleich. Die Schwierigkeit passt sich nach dem Start an.</p>
    <details id="reveal"><summary>Aktuelle Musterlösung · ohne Wertung</summary><div class="example">${problem(t, true)}${steps(t)}</div></details>
    <details><summary>Lernkriterien</summary>
      <form id="criteria">
      ${Object.entries(fields)
        .map(([id, label]) => {
          const key = id as keyof Policy
          return `<label>${label}<input id="${key}" type="number" value="${p.policy[key]}" min="${limits[key][0]}" max="${limits[key][1]}" required></label>`
        })
        .join('')}
      <p>Standardmäßig reichen zwei richtige Aufgaben in Folge mit verschiedenen Ergebnissen, davon eine mindestens auf Stufe Mittel. Bei true/false und Ja/Nein müssen beide Antworten vorkommen. Bei <code>&amp;&amp;</code> und <code>||</code> zählen alle vier Kombinationen.</p>
      <div class="actions"><button class="secondary">Übernehmen</button><button type="button" id="default">Standardwerte</button><span role="status" id="saved"></span></div>
      </form>
    </details>
    ${summary(p)}
    <div class="selection">
      <select aria-label="Schwierigkeit" id="level">
        ${['Leicht', 'Mittel', 'Schwer'].map((l, i) => `<option value="${i}" ${i === (practice?.level ?? p.plan.level) ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <button id="clear">Leeren</button>
      <button id="begin" class="primary"></button>
    </div>
    <p>Mit dem Pfeil direkt üben oder mehrere Konzepte auswählen.</p>
    ${topics(p, activeId, true, practice?.ids)}
  `,
  )
  el('criteria').onsubmit = (e) => {
    e.preventDefault()
    for (const k of Object.keys(defaults) as (keyof Policy)[])
      p.policy[k] = el<HTMLInputElement>(k).valueAsNumber
    savePolicy()
    el('saved').textContent = 'Übernommen'
  }
  el('default').onclick = () => {
    for (const [k, v] of Object.entries(defaults)) el<HTMLInputElement>(k).value = String(v)
    el('saved').textContent = ''
  }
  const boxes = [...content.querySelectorAll<HTMLInputElement>('[name=topics]')]
  const begin = el<HTMLButtonElement>('begin')
  const chosen = () => boxes.filter((b) => b.checked).map((b) => b.value)
  function count() {
    begin.textContent = `Üben (${chosen().length})`
    begin.disabled = !chosen().length
  }
  function launch(ids: string[]) {
    const level = Number(el<HTMLSelectElement>('level').value) as Level
    close()
    activate({ ids, level })
  }
  for (const box of boxes) box.onchange = count
  for (const b of content.querySelectorAll<HTMLButtonElement>('.jump'))
    b.onclick = (e) => {
      e.preventDefault()
      launch([b.dataset.id!])
    }
  for (const b of content.querySelectorAll<HTMLButtonElement>('.toggle'))
    b.onclick = () => {
      const group = boxes.filter((v) => concept(v.value).group === groups[Number(b.dataset.group)])
      const enable = group.some((v) => !v.checked)
      for (const input of group) input.checked = enable
      count()
    }
  begin.onclick = () => launch(chosen())
  el('clear').onclick = () => {
    for (const b of boxes) b.checked = false
    count()
  }
  count()
}
