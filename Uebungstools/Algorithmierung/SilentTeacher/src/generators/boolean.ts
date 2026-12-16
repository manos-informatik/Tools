import { task, type Params } from '../model'

export function truthValue(p: Params, negate: boolean) {
  // Use the original first two draws so a saved answer remains valid for its seed.
  const x = p.pick('aktiv', 'hell', 'fertig', 'sichtbar', 'offen', 'bereit', 'leer', 'laut')
  const a = p.flip
  const answer = negate ? !a : a
  const query = negate ? '!' + x : x
  const trace = negate ? `!${a} → ${answer}` : `${x} → ${answer}`
  const traps: Record<string, boolean> = negate ? { Unverändert: a } : {}
  const y = p.pick('start', 'wert', 'status')
  const form = p.int(0, p.level + 1)
  if (form === 0) return task(query, answer, `boolean ${x} = ${a};`, trace, traps)
  if (form === 1) {
    if (negate) return task(x, answer, `boolean ${x} = !${a};`, trace, traps)
    return task(x, answer, `boolean ${x};\n${x} = ${a};`, trace)
  }
  if (form === 2) {
    return task(query, answer, `boolean ${y} = ${a};\nboolean ${x} = ${y};`,
      `${y} → ${a}   ·   ${x} → ${a}` + (negate ? '   ·   ' + trace : ''), traps)
  }
  const code = `boolean ${x} = ${!a};\n${x} = ${negate ? '!' + x : a};`
  return task(query, answer, code, `${x} → ${!a} → ${a}` + (negate ? '   ·   ' + trace : ''), traps)
}
