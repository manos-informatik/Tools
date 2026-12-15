import { catalog } from './catalog'
import type { Progress } from './learning'

// Keep the saved display independent of the order of the sections in the course.
export const sections = {
  numbers: 'Zahlen & Rechnen',
  variables: 'Variablen',
  types: 'Datentypen',
  comparisons: 'Vergleiche',
  logic: 'Logik',
  branches: 'Verzweigungen',
  loops: 'Schleifen',
  flow: 'Flussdiagramme',
  functions: 'Funktionen',
  arrays: 'Arrays',
}
export type Award = keyof typeof sections
export const awards = (Object.keys(sections) as Award[]).map(key => ({
  key,
  section: sections[key],
  topics: catalog.filter(c => c.group === sections[key]),
}))

// A missed review can reopen a topic. Its positive interval records the first success.
export function achievements(p: Progress) {
  return awards.map(({ key, section, topics }) => {
    const secured = topics.filter(c => p.stats[c.id].interval > 0).length
    const earned = (key === 'numbers' && !!p.legacyNumbersAward) || (secured > 0 && secured === topics.length)
    return { key, section, secured, total: topics.length, earned }
  })
}

export function toggleAward(p: Progress, key: Award) {
  if (!achievements(p).some(a => a.key === key && a.earned)) return
  const i = p.displayed.indexOf(key)
  if (i === -1) p.displayed.push(key)
  else p.displayed.splice(i, 1)
}
