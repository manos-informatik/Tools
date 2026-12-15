import type { Task } from './model'
import { saveTaskImage } from './task-image'
import { el } from './view'

export function taskPrompt(t: Task, title: string, answer: string) {
  const code = [t.members, t.code].filter(Boolean).join('\n\n')
  return [
    `Ich übe mit „Java – Silent Learning“ das Thema „${title}“.`,
    code && '```java\n' + code + '\n```',
    t.flow && 'Flussdiagramm: ' + t.flow.alt,
    t.flow ? t.query + '\nAuswahl: ' + t.flow.choices.join(' · ')
      : t.randomBound ? t.query
      : `Welchen Wert hat \`${t.query}\`${code ? ' nach Ausführung des Codes' : ' in Java'}?`,
    `Mein Versuch „${answer}“ wurde als falsch markiert.`,
  ].filter(Boolean).join('\n\n')
}

export function offerPrompt(t: Task, title: string, answer: string) {
  const field = el<HTMLTextAreaElement>('taskPrompt')
  const status = el('promptStatus')
  const text = taskPrompt(t, title, answer)
  el('promptActions').hidden = false
  field.value = text
  status.textContent = ''

  field.hidden = true
  el('saveImage').onclick = () => saveTaskImage(t, title, answer)
  el('copyPrompt').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text)
      if (field.value === text) status.textContent = 'Kopiert. Füge den Text in den Chat deiner KI-Hilfe ein.'
    } catch {
      if (field.value !== text) return
      field.hidden = false
      field.focus()
      field.select()
      status.textContent = 'Kopiere den markierten Text und füge ihn in den Chat deiner KI-Hilfe ein.'
    }
  }
}
