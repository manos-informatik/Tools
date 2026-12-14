import { section, task, type Params } from '../model'

const fn = section('Funktionen')
export const functions = [
  fn('call', 'Aufruf und Rückgabe', 'init', (p) => {
    const f = p.pick('startwert', 'punkte', 'anzahl', 'bonus'),
      a = p.int(0)
    return task(`${f}()`, a, '', `return ${a};`, {}, `int ${f}() {\n  return ${a};\n}`)
  }),
  fn('param', 'Ein Parameter', 'call use', (p) => {
    const a = p.int(),
      b = p.int(),
      x = p.name
    return task(
      `erhoehe(${a})`,
      a + b,
      '',
      `${x} → ${a}   ·   ${a} + ${b}`,
      { Parameter: a },
      `int erhoehe(int ${x}) {\n  return ${x} + ${b};\n}`,
    )
  }),
  fn('params', 'Zwei Parameter', 'param pair negative', (p) => {
    const a = p.int(),
      b = p.int(),
      [x, y] = p.names,
      minus = p.level && p.flip
    const f = minus ? 'differenz' : 'summe',
      op = minus ? '-' : '+'
    return task(
      `${f}(${a}, ${b})`,
      minus ? a - b : a + b,
      '',
      `${a} ${op} ${b}`,
      { Reihenfolge: b - a },
      `int ${f}(int ${x}, int ${y}) {\n  return ${x} ${op} ${y};\n}`,
    )
  }),
  fn('local', 'Lokale Variable', 'param copy mul', (p) => {
    const a = p.int(),
      b = p.int(2, 4),
      x = p.name
    return task(
      `rechne(${a})`,
      a * b,
      '',
      `${x} = ${a} * ${b}`,
      { Parameter: a },
      `int rechne(int n) {\n  int ${x} = n * ${b};\n  return ${x};\n}`,
    )
  }),
  fn('global', 'Globale Variable', 'local pair', (p) => {
    const a = p.int(),
      b = p.int(),
      x = p.name
    return task(
      `gesamt(${a})`,
      a + b,
      '',
      `${b} + ${a}`,
      { Parameter: a, Global: b },
      `int ${x} = ${b};\n\nint gesamt(int extra) {\n  return ${x} + extra;\n}`,
    )
  }),
  fn('void', 'Aufruf ohne Rückgabewert', 'global plusEq', (p) => {
    const a = p.int(),
      b = p.int(),
      x = p.name
    const n = p.level === 2 ? 2 : 1
    return task(
      x,
      a + b * n,
      Array(n).fill('weiter();').join('\n'),
      [a, ...Array(n).fill(b)].join(' + '),
      { Startwert: a },
      `int ${x} = ${a};\n\nvoid weiter() {\n  ${x} += ${b};\n}`,
    )
  }),
  fn('scope', 'Lokaler und globaler Name', 'void local', (p) => {
    const a = p.int(),
      b = a + p.int(),
      x = p.name
    return task(
      x,
      a,
      'wechsel();',
      `lokal → ${b}   ·   global → ${a}`,
      { Lokal: b },
      `int ${x} = ${a};\n\nvoid wechsel() {\n  int ${x} = ${b};\n}`,
    )
  }),
  fn('nestedCall', 'Verschachtelte Aufrufe', 'param', (p) => {
    const a = p.int(),
      b = p.int()
    return task(
      `mehr(mehr(${a}))`,
      a + 2 * b,
      '',
      `mehr(${a + b}) → ${a + b} + ${b}`,
      { Einmal: a + b },
      `int mehr(int n) {\n  return n + ${b};\n}`,
    )
  }),
  fn('together', 'Funktionen kombinieren', 'nestedCall local', (p) => {
    const a = p.int(),
      b = p.int(1, 4)
    return task(
      `rechne(${a})`,
      a * 2 + b,
      '',
      `doppelt(${a}) → ${a * 2}   ·   ${a * 2} + ${b}`,
      { Reihenfolge: 2 * (a + b) },
      `int doppelt(int n) {\n  return n * 2;\n}\n\nint rechne(int n) {\n  return doppelt(n) + ${b};\n}`,
    )
  }),
]

const arr = section('Arrays')
function list(p: Params) {
  const x = p.pick('werte', 'zahlen', 'liste', 'noten'),
    size = p.int(3, 4 + p.level)
  const data = Array.from({ length: size }, () => p.int(1, 6))
  const index = p.int(0, size - 1)
  const code = `int[] ${x} = {${data.join(', ')}};`
  return { x, data, size, index, code }
}
export const arrays = [
  arr('first', 'Array und erstes Element', 'init', (p) => {
    const { x, data, code } = list(p)
    return task(`${x}[0]`, data[0], code, `[0] → ${data[0]}`, { Index: data[1] })
  }),
  arr('index', 'Indexzugriff', 'first', (p) => {
    const { x, data, code, index } = list(p)
    return task(`${x}[${index}]`, data[index], code, data.map((a, i) => `[${i}] → ${a}`).join('   '), {
      Index: data[Math.max(0, index - 1)],
    })
  }),
  arr('length', 'Arraylänge', 'index', (p) => {
    const { x, code, size } = list(p)
    return task(`${x}.length`, size, code, `[0] … [${size - 1}] → ${size}`, { Index: size - 1 })
  }),
  arr('write', 'Element ändern', 'index overwrite', (p) => {
    const { x, data, code, index } = list(p),
      value = data[index] + p.int()
    return task(
      `${x}[${index}]`,
      value,
      `${code}\n${x}[${index}] = ${value};`,
      `[${index}]   ·   ${data[index]} → ${value}`,
      { Startwert: data[index] },
    )
  }),
  arr(
    'allocate',
    'Neues int-Array',
    'length write',
    (p) => {
      const { x, index, size } = list(p),
        a = p.int(),
        ask = p.flip ? index : (index + 1) % size
      const items = Array(size).fill(0)
      items[index] = a
      return task(
        `${x}[${ask}]`,
        items[ask],
        `int[] ${x} = new int[${size}];\n${x}[${index}] = ${a};`,
        `{${items.join(', ')}}`,
        { Länge: size },
        '',
        ask === index ? 'changed' : 'default',
      )
    },
    ['changed', 'default'],
  ),
  arr('walk', 'Array durchlaufen', 'length sum', (p) => {
    const { x, data, code } = list(p),
      result = data.reduce((l, r) => l + r)
    return task(
      'summe',
      result,
      `${code}\nint summe = 0;\nfor (int i = 0; i < ${x}.length; i++) {\n  summe += ${x}[i];\n}`,
      data.join(' + '),
      { Anzahl: data.length, Index: result - data[0] },
    )
  }),
  arr('select', 'Elemente zählen', 'walk filter gt', (p) => {
    const { x, data, code } = list(p),
      a = p.int(1, 5),
      hits = data.filter((v) => v > a)
    return task(
      'anzahl',
      hits.length,
      `${code}\nint anzahl = 0;\nfor (int i = 0; i < ${x}.length; i++) {\n  if (${x}[i] > ${a}) {\n    anzahl++;\n  }\n}`,
      `> ${a} → {${hits.join(', ')}}`,
      { Summe: hits.reduce((l, r) => l + r, 0) },
    )
  }),
]
