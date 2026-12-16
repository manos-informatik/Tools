import { achievements, sections, toggleAward } from './achievements'
import type { Progress } from './learning'
import { pixels } from './pet-art'
import { escape } from './view'

export function showcase(p: Progress) {
  return p.displayed.map(key => {
    const title = escape(sections[key])
    return `<span role="img" aria-label="${title}" title="${title}">${pixels(key)}</span>`
  }).join('')
}

// Show every earned medal on the main screen. Pinned medals come first.
export function mainAwards(p: Progress, button: HTMLElement) {
  const all = achievements(p)
  const keys = [...new Set([...p.displayed, ...all.filter(a => a.earned).map(a => a.key)])]
  const signature = keys.join() + '/' + p.displayed.length
  if (button.dataset.awards === signature) return
  button.dataset.awards = signature
  button.hidden = !keys.length
  button.style.setProperty('--medals', String(Math.max(1, Math.min(5, keys.length))))
  button.setAttribute('aria-label', `Erfolge · ${keys.length} von ${all.length} Abzeichen. Erfolge öffnen`)
  button.innerHTML = `<span class="award-heading">Erfolge <b>${keys.length} / ${all.length}</b></span>
    <span class="medals">${keys.map(key =>
      `<span class="${p.displayed.includes(key) ? 'pinned' : ''}" title="${escape(sections[key])}">${pixels(key)}</span>`
    ).join('')}</span>`
}

export function awardList(p: Progress, list: HTMLElement, display: HTMLElement, save: () => void) {
  const all = achievements(p)
  list.innerHTML = `<div class="award-list">
    ${all.map(({ key, section, secured, total, earned }) => `
      <button type="button" class="award" data-award="${key}" ${earned ? '' : 'disabled'}>
        ${pixels(key)}
        <span><strong>${escape(section)}</strong>
          <small>${secured} / ${total} Themen</small>
          ${earned ? '' : `<progress value="${secured}" max="${total}" aria-label="${escape(section)}"></progress>`}
        </span>
        ${earned ? '<span class="award-action"></span>' : ''}
      </button>`).join('')}
  </div>`
  for (const { key, earned } of all) {
    if (!earned) continue
    const button = list.querySelector<HTMLButtonElement>(`[data-award="${key}"]`)!
    function update() {
      const shown = p.displayed.includes(key)
      button.setAttribute('aria-pressed', String(shown))
      button.querySelector('.award-action')!.textContent = shown ? 'Abnehmen' : 'Ausstellen'
    }
    update()
    button.onclick = () => {
      toggleAward(p, key)
      save()
      update()
      display.innerHTML = showcase(p)
    }
  }
}
