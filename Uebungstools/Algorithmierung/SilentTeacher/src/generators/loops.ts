import { section, task, type Params } from '../model'

const loop = section('Schleifen')
const path = (n: number, start: number, step = 1) => Array.from({ length: n }, (_, i) => start + step * i)

function counter(p: Params, isFor: boolean) {
  const x = p.name,
    a = p.int(0, p.level + 1),
    n = p.int(2, 3 + p.level),
    end = a + n
  const head = isFor ? `for (int i = ${a}; i < ${end}; i++) {` : `int i = ${a};\nwhile (i < ${end}) {`
  const start = p.level === 2 ? p.int() : 0
  return task(
    x,
    start + n,
    `int ${x} = ${start};\n${head}\n  ${x}++;\n${isFor ? '' : '  i++;\n'}}`,
    `i ∈ {${path(n, a).join(', ')}}   ·   ${start} + ${n}`,
    { Grenze: start + n + 1, Startwert: end + start },
  )
}
export const loops = [
  loop('while', 'while-Schleife', 'lt inc', (p) => {
    const x = p.name,
      a = p.int(0),
      b = a + p.int(2, p.level + 4)
    return task(
      x,
      b,
      `int ${x} = ${a};\nwhile (${x} < ${b}) {\n  ${x}++;\n}`,
      path(b - a + 1, a).join(' → '),
      { Grenze: b - 1 },
    )
  }),
  loop('step', 'Schrittweite', 'while plusEq', (p) => {
    const x = p.name,
      a = p.int(0, 4),
      step = p.int(2, p.level + 2),
      n = p.int(2, 3 + p.level),
      end = a + step * n
    const limit = end - p.int(0, step - 1)
    return task(
      x,
      end,
      `int ${x} = ${a};\nwhile (${x} < ${limit}) {\n  ${x} += ${step};\n}`,
      path(n + 1, a, step).join(' → '),
      { Grenze: limit, Schritt: end - step },
    )
  }),
  loop('count', 'Durchläufe zählen', 'while pair', (p) => counter(p, false)),
  loop('for', 'for-Schleife', 'count', (p) => counter(p, true)),
  loop('back', 'Rückwärts zählen', 'for dec gt', (p) => {
    const x = p.name,
      a = p.int(0, 3),
      n = p.int(2, 5 + p.level),
      start = p.int(0, 3)
    return task(
      x,
      start + n,
      `int ${x} = ${start};\nfor (int i = ${a + n}; i > ${a}; i--) {\n  ${x}++;\n}`,
      `i ∈ {${path(n, a + n, -1).join(', ')}}   ·   ${start} + ${n}`,
      { Grenze: start + n + 1 },
    )
  }),
  loop('sum', 'Summen bilden', 'for plusEq le', (p) => {
    const x = p.name,
      a = p.int(1, 3),
      n = p.int(2, p.level + 3),
      nums = path(n, a)
    const result = nums.reduce((l, r) => l + r)
    return task(
      x,
      result,
      `int ${x} = 0;\nfor (int i = ${a}; i <= ${a + n - 1}; i++) {\n  ${x} += i;\n}`,
      nums.join(' + '),
      { Grenze: result - a - n + 1, Anzahl: n },
    )
  }),
  loop('forStep', 'Größere Schritte mit for', 'sum step', (p) => {
    const a = p.int(0, 3),
      step = p.int(2, 3),
      n = p.int(2, p.level + 3),
      nums = path(n, a, step)
    const result = nums.reduce((l, r) => l + r)
    return task(
      'summe',
      result,
      `int summe = 0;\nfor (int i = ${a}; i < ${a + n * step}; i += ${step}) {\n  summe += i;\n}`,
      nums.join(' + '),
      { Anzahl: n },
    )
  }),
  loop('filter', 'Schleife mit Bedingung', 'sum if mod eq', (p) => {
    const a = p.int(1, 4),
      n = p.int(4, 5 + p.level),
      rest = p.int(0, 1)
    const nums = path(n, a).filter((i) => i % 2 === rest)
    return task(
      'summe',
      nums.reduce((l, r) => l + r),
      `int summe = 0;\nfor (int i = ${a}; i < ${a + n}; i++) {\n  if (i % 2 == ${rest}) {\n    summe += i;\n  }\n}`,
      nums.join(' + '),
      { Anzahl: nums.length },
    )
  }),
  loop('nested', 'Verschachtelte Schleifen', 'for mul', (p) => {
    const a = p.int(2, 3 + p.level),
      b = p.int(2, 4),
      x = p.name,
      start = p.level === 2 ? p.int() : 0
    return task(
      x,
      start + a * b,
      `int ${x} = ${start};\nfor (int i = 0; i < ${a}; i++) {\n  for (int j = 0; j < ${b}; j++) {\n    ${x}++;\n  }\n}`,
      `${start} + ${a} × ${b}`,
      { Addition: start + a + b },
    )
  }),
]
