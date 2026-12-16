import type { Task } from './model'
import { display, answerText } from './check'

const paths: Record<string, string> = {
  shuffle: 'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-3.5M14 9c1.5-2 2.5-3 4-3h3m-3-3 3 3-3 3',
  copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  paw: 'M6 17c0-2 4-7 6-7s6 5 6 7c0 5-4 2-6 2s-6 3-6-2ZM3 8a1.6 2.4 -25 1 0 2 4 1.6 2.4 -25 1 0-2-4Zm18 0a1.6 2.4 25 1 0-2 4 1.6 2.4 25 1 0 2-4ZM9 3a1.6 2.4 0 1 0 0 4.8A1.6 2.4 0 1 0 9 3Zm6 0a1.6 2.4 0 1 0 0 4.8A1.6 2.4 0 1 0 15 3Z',
  chart: 'M4 20v-6m6 6V9m6 11V4m5 16H2',
  topics: 'M9 5h12M9 12h12M9 19h12M2 5l1.5 1.5L6 3.5M2 12l1.5 1.5L6 10.5M2 19l1.5 1.5L6 17.5',
  cap: 'M2 9l10-5 10 5-10 5L2 9Zm4 2v6q6 5 12 0v-6m4-2v7',
  expand: 'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
  exit: 'M8 3v6H2m20 0h-6V3M8 21v-6H2m20 0h-6v6',
  close: 'm6 6 12 12M6 18 18 6',
  enter: 'M20 5v8H4m5-5-5 5 5 5',
  next: 'M4 12h16m-6-6 6 6-6 6',
  bulb: 'M9 18c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9H9Zm1 3h4',
  skip: 'M5 5v14l11-7zM20 5v14',
  eye: 'M2 12Q12-4 22 12 12 28 2 12Zm7 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  math: 'M3 6h6M6 3v6m9-3h6M4 16l5 5m-5 0 5-5m6 0h6m-6 4h6',
  code: 'M7 6l-5 6 5 6m10-12 5 6-5 6M14 4l-4 16',
  check: 'm4 12 5 5L20 6',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  up: 'M12 15V3m-5 5 5-5 5 5M4 16v4h16v-4',
}
export function icon(name: string) {
  return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
export function el<T extends HTMLElement = HTMLElement>(id: string) {
  return document.getElementById(id) as T
}
export function escape(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}
function highlight(code: string) {
  const words =
    /("[^"]*"|\b(?:boolean|float|int|String|void|if|else|for|while|return|new|true|false)\b|\b\d+(?:\.\d+)?f?\b|[a-zA-Z]+(?=\()|[!%+*=<>|&/-]+)/g
  return code
    .split(words)
    .map((token, i) => {
      if (i % 2 === 0) return escape(token)
      const type = token.startsWith('"')
        ? 'string'
        : /^\d/.test(token)
          ? 'number'
          : /^(if|else|for|while|return|new)$/.test(token)
            ? 'keyword'
            : /^(boolean|float|int|String|void|true|false)$/.test(token)
              ? 'type'
              : /^[a-z]/i.test(token)
                ? 'function'
                : 'op'
      return `<span class="tok-${type}">${escape(token)}</span>`
    })
    .join('')
}

export function problem(item: Task, solution = false) {
  const block = (s: string) =>
    `<pre tabindex="0"><code>${s
      .split('\n')
      .map(
        (line, i) =>
          `<span class="line"><span class="gutter" aria-hidden="true">${i + 1}</span>${highlight(line)}</span>`,
      )
      .join('')}</code></pre>`
  const listing = [item.members, item.code].filter(Boolean).join('\n\n')
  if (item.randomBound) {
    return block(listing) + `<div class="flow-question">${escape(item.query)}</div>` +
      (solution ? `<strong class="flow-answer">${escape(answerText(item))}</strong>` : '')
  }
  if (item.flow) {
    const { svg, alt, control } = item.flow
    const note = control ? `<p class="flow-control">${escape(control)}</p>` : ''
    const code = listing ? `<section><b>Java-Code</b>${block(listing)}${note}</section>` : ''
    return `<div class="flow-question">${escape(item.query)}</div>
      <div class="flow-grid ${listing ? 'compare' : ''}">
        <section>${listing ? '<b>Flussdiagramm</b>' : ''}
          <img alt="${escape(alt)}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">
        </section>${code}
      </div>${solution ? '<strong class="flow-answer">'+escape(answerText(item))+'</strong>' : ''}`
  }
  const compact = listing || item.query.length > 10
  const result = solution ? escape(display(item.answer)) : '?'
  const expr = `<div class="expression ${compact ? 'compact' : ''}"><code>${highlight(item.query)}</code><span class="outcome"><span class="link">${listing || typeof item.answer !== 'number' ? '→' : '='}</span><strong>${result}</strong></span></div>`
  return (listing ? block(listing) : '') + expr
}
export function steps(item: Task) {
  return `<code class="steps">${escape(item.trace)}</code>`
}
