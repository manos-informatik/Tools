import { catalog, concept, groups } from './catalog'
import { defaults, limits, type Policy } from './config'
import { due, mastered, type Progress } from './learning'
import { download, deserialize } from './storage'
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
  content.scrollTop = 0
  if (!modal.open) modal.showModal()
  el('close').focus()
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
function topics(p: Progress, select = false, checked: string[] = []) {
  const active = concept(p.current.id)
  return groups
    .map((group, i) => {
      const rows = catalog.filter((c) => c.group === group)
      const learned = rows.filter((c) => p.stats[c.id].mastered).length
      return `<details ${group === active.group ? 'open' : ''}>
      <summary>${group}<small>${learned} / ${rows.length}</small></summary>
      ${select ? `<button class="toggle" data-group="${i}">Gruppe umschalten</button>` : ''}
      ${rows
        .map((c) => {
          const s = p.stats[c.id]
          const status = s.mastered
            ? 'Sicher'
            : active === c
              ? 'Aktuell'
              : s.right + s.wrong
                ? 'In Arbeit'
                : 'Offen'
          const stats = `${s.right} richtig · ${s.wrong} falsch · Serie ${s.streak}`
          const tag = select ? 'label' : 'div'
          const errors = Object.entries(s.patterns)
            .map(([k, v]) => escape(k) + ' × ' + v)
            .join(', ')
          return `<${tag} class="row">
          ${select ? `<input type="checkbox" name="topics" value="${c.id}" ${checked.includes(c.id) ? 'checked' : ''}>` : ''}
          <span>${c.title}<small>${stats}${select && errors ? '<br>' + errors : ''}</small></span>
          <small class="${s.mastered ? 'ok' : active === c ? 'active' : ''}">${status}</small>
          ${select ? `<button type="button" class="jump" data-id="${c.id}" title="Direkt üben" aria-label="${c.title} direkt üben">${icon('next')}</button>` : ''}
        </${tag}>`
        })
        .join('')}
    </details>`
    })
    .join('')
}

export function progressPanel(p: Progress, load: (data: Progress | null) => void) {
  panel(
    'Lernfortschritt',
    summary(p) +
      `
    <div class="actions">
      <button id="export" class="secondary">${icon('down')} JSON exportieren</button>
      <button id="import" class="secondary">${icon('up')} JSON importieren</button>
      <input type="file" id="file" accept=".json,application/json" hidden>
      <button id="reset" class="danger">Zurücksetzen</button>
    </div>
    <div id="confirm" role="status"></div>
    ${topics(p)}`,
  )
  el('export').onclick = () => download(p)
  const file = el<HTMLInputElement>('file')
  el('import').onclick = () => file.click()
  function confirm(next: Progress | null) {
    el('confirm').innerHTML =
      `<div class="notice">${next ? `Stand mit ${next.turns} Antworten übernehmen?` : 'Lernstand und Einstellungen zurücksetzen?'} Der lokale Stand wird ersetzt.
      <div class="actions"><button id="cancel">Abbrechen</button><button class="secondary" id="apply">${next ? 'Übernehmen' : 'Zurücksetzen'}</button></div></div>`
    el('cancel').onclick = () => {
      el('confirm').replaceChildren()
      el(next ? 'import' : 'reset').focus()
    }
    el('apply').onclick = () => {
      close()
      load(next)
    }
    el('cancel').focus()
  }
  file.onchange = async () => {
    const f = file.files?.[0]
    if (!f) return
    file.value = ''
    try {
      if (f.size > 2_000_000) throw Error()
      const next = deserialize(await f.text())
      if (modal.open && file.isConnected) confirm(next)
    } catch {
      if (file.isConnected) el('confirm').textContent = 'Ungültige Datei. Dein Stand bleibt erhalten.'
    }
  }
  el('reset').onclick = () => confirm(null)
}

export type Practice = { ids: string[]; level: Level }
export function teacherPanel(
  p: Progress,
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
    'Lehrkraftmodus',
    `
    <p>Freies Üben verändert den Lernstand nicht. Dieser Bereich ist frei zugänglich.</p>
    <details><summary>Aktuelle Musterlösung</summary><div class="example">${problem(t, true)}${steps(t)}</div></details>
    <details><summary>Lernkriterien</summary>
      <form id="criteria">
      ${Object.entries(fields)
        .map(([id, label]) => {
          const key = id as keyof Policy
          return `<label>${label}<input id="${key}" type="number" value="${p.policy[key]}" min="${limits[key][0]}" max="${limits[key][1]}" required></label>`
        })
        .join('')}
      <p>Für true/false gelten mindestens vier Treffer in Folge und beide Wahrheitswerte. Bereits sichere Kompetenzen bleiben erhalten.</p>
      <div class="actions"><button class="secondary">Übernehmen</button><button type="button" id="default">Standardwerte</button><span role="status" id="saved"></span></div>
      </form>
    </details>
    ${summary(p)}
    <div class="selection">
      <select aria-label="Schwierigkeit" id="level">
        ${['Leicht', 'Mittel', 'Schwer'].map((l, i) => `<option value="${i}" ${i === (practice?.level ?? 1) ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <button id="clear">Leeren</button>
      <button id="begin" class="primary"></button>
    </div>
    <p>Mit dem Pfeil direkt üben oder mehrere Konzepte auswählen.</p>
    ${topics(p, true, practice?.ids)}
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
