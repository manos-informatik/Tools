import type { Task, Value } from './model'

export function display(value: Value) {
  return typeof value === 'string' ? JSON.stringify(value) : String(value)
}

export function answerText(item: Task, value: Value = item.answer) {
  if (!item.flow) return display(value)
  if (typeof item.answer === 'boolean') return String(value) === 'true' ? 'Ja' : 'Nein'
  return String(value)
}

export function check(item: Task, input: string) {
  const raw = input.trim()
  const invalid = (message: string) => ({ valid: false, correct: false, message, pattern: '' })
  if (!raw) return invalid(item.flow ? 'Wähle eine Antwort.' : 'Gib deine Antwort ein.')
  let parsed: Value
  if (typeof item.answer === 'boolean') {
    if (!['true', 'false'].includes(raw)) return invalid('Wähle true oder false.')
    parsed = raw === 'true'
  } else if (typeof item.answer === 'string') {
    parsed = raw.replace(/^"(.*)"$/, '$1')
  } else {
    const s = raw.replace(',', '.').replace('−', '-')
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s) || !Number.isFinite(Number(s)))
      return invalid('Gib eine Zahl ein.')
    parsed = Number(s)
  }
  const correct = parsed === item.answer
  const trap = Object.entries(item.traps).find(([, v]) => v === parsed)
  const near =
    typeof parsed === 'number' && typeof item.answer === 'number' && Math.abs(parsed - item.answer) === 1
  const pattern = correct ? '' : (trap?.[0] ?? (near ? 'Um eins versetzt' : 'Sonstiges'))
  return { valid: true, correct, message: '', pattern }
}
