import type { Task } from './model'
import { el } from './view'

export function taskPrompt(t: Task, title: string, answer: string) {
  const code = [t.members, t.code].filter(Boolean).join('\n\n')
  return [
    `Ich übe mit „Java – Silent Learning“ das Thema „${title}“.`,
    code && '```java\n' + code + '\n```',
    `Welchen Wert hat \`${t.query}\`${code ? ' nach Ausführung des Codes' : ' in Java'}?`,
    `Mein Versuch „${answer}“ wurde als falsch markiert.`,
    'Hilf mir, meinen Denkfehler selbst zu finden. Gib mir bitte nur einen kurzen Hinweis und stelle mir eine Frage zum nächsten Schritt. Verrate mir die Lösung nicht.',
  ].filter(Boolean).join('\n\n')
}

export function offerPrompt(t: Task, title: string, answer: string) {
  const field = el<HTMLTextAreaElement>('taskPrompt')
  const toggle = el('togglePrompt')
  const status = el('promptStatus')
  const text = taskPrompt(t, title, answer)
  el('promptActions').hidden = false
  field.value = text
  status.textContent = ''

  function preview(show: boolean) {
    field.hidden = !show
    toggle.setAttribute('aria-expanded', String(show))
    toggle.textContent = show ? 'Ausblenden' : 'Anzeigen'
  }
  preview(false)
  toggle.onclick = () => preview(field.hidden)
  el('copyPrompt').onclick = async () => {
    try {
      await navigator.clipboard.writeText(text)
      if (field.value === text) status.textContent = 'Kopiert. Füge den Text in den fobizz-Chat ein.'
    } catch {
      if (field.value !== text) return
      preview(true)
      field.focus()
      field.select()
      status.textContent = 'Kopiere den markierten Text und füge ihn in den fobizz-Chat ein.'
    }
  }
}
