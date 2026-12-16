import { catalog, concept, groups } from './catalog'
import { changePlan, type Progress } from './learning'
import { panel, close } from './panels'
import { el, icon } from './view'
import type { Level } from './model'

const levels = ['Anfänger', 'Fortgeschritten', 'Profi']
const notes = ['Start mit einer Java-Variablen', 'Einstieg mit mehreren Variablen', 'Direkt zu Verzweigungen und Schleifen']
const sections = groups.map(group => ({ group, rows: catalog.filter(c => c.group === group) }))

export function planControls(get: () => Progress, apply: () => void) {
  const selector = el('levels')
  const topics = el('focusTopics')
  const info = el('focusSummary')
  selector.innerHTML = levels.map((label, i) =>
    `<button title="${notes[i]}">${label}</button>`).join('')
  const choices = [...selector.querySelectorAll('button')]
  const shuffle = el('shuffle')
  shuffle.innerHTML = icon('shuffle') + '<span>Zufall</span>'
  function change(level: Level, focus: string[], random = false) {
    changePlan(get(), level, focus, Date.now(), random)
    apply()
  }
  shuffle.onclick = () => change(get().plan.level, [], !get().plan.shuffle)
  choices.forEach((b, i) => b.onclick = () => change(i as Level, get().plan.focus, !!get().plan.shuffle))
  topics.onclick = () => {
    const { plan } = get()
    const focus = new Set(plan.focus)
    panel('Schwerpunkte wählen', `
      <p>Wähle ganze Bereiche oder einzelne Themen. Deine Antworten zählen für den Kurs. Mit „Ganzer Kurs“ beendest du die Auswahl.</p>
      <div id="focusList">${sections.map(({group, rows}, i) => `
        <div class="focus-group">
          <label><input type="checkbox" data-section-index="${i}">${group}</label>
          <details>
            <summary aria-label="Einzelne Themen aus ${group}"><span></span>${icon('next')}</summary>
            ${rows.map(c => `<label><input type="checkbox" value="${c.id}" ${focus.has(c.id) ? 'checked' : ''}>${c.title}</label>`).join('')}
          </details>
        </div>`).join('')}</div>
      <div class="actions focus-actions">
        <button id="wholeCourse" class="secondary">Ganzer Kurs</button>
        <button id="applyFocus" class="primary"></button>
      </div>`)
    const submit = el<HTMLButtonElement>('applyFocus')
    function count() {
      submit.disabled = !focus.size
      submit.textContent = `Üben (${focus.size})`
    }
    for (const section of el('focusList').querySelectorAll<HTMLElement>('.focus-group')) {
      const group = section.querySelector('input')!
      const inputs = [...section.querySelectorAll<HTMLInputElement>('details input')]
      function update() {
        const n = inputs.filter(b => b.checked).length
        group.checked = n === inputs.length
        group.indeterminate = n > 0 && !group.checked
        section.querySelector('summary span')!.textContent = n + ' / ' + inputs.length
        for (const b of inputs) b.checked ? focus.add(b.value) : focus.delete(b.value)
        count()
      }
      group.onchange = () => {
        for (const b of inputs) b.checked = group.checked
        update()
      }
      for (const b of inputs) b.onchange = update
      update()
    }
    function finish(ids: string[]) {
      close()
      change(plan.level, ids)
    }
    el('wholeCourse').onclick = () => finish([])
    submit.onclick = () => finish([...focus])
  }

  return () => {
    const { level, focus, shuffle: queue } = get().plan
    shuffle.setAttribute('aria-pressed', String(!!queue))
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(level === i)))
    topics.innerHTML = icon('topics') + '<span>Themen<span>' + (focus.length ? ' (' + focus.length + ')' : ' wählen') + '</span></span>'
    const names = sections.flatMap(({ group, rows }) => {
      const chosen = rows.filter(c => focus.includes(c.id))
      return chosen.length === rows.length ? [group] : chosen.map(c => concept(c.id).title)
    })
    info.hidden = !focus.length
    info.textContent = names.length > 2 ? names.slice(0, 2).join(' · ') + ' +' + (names.length - 2) : names.join(' · ')
    info.title = names.join(', ')
  }
}
