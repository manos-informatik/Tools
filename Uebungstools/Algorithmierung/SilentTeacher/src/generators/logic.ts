import { section, task, type Params } from '../model'

const cmp = section('Vergleiche')
function comparison(p: Params, sign: string, test: (a: number, b: number) => boolean) {
  const a = p.int(1, p.level ? 12 : 6)
  const d = p.int(1, 4)
  const b = sign === '==' || sign === '!=' ? (p.flip ? a : a + d) : p.pick(a, a + d, Math.max(0, a - d))
  const x = p.name
  return task(
    `${p.level === 2 ? x : a} ${sign} ${b}`,
    test(a, b),
    p.level === 2 ? `int ${x} = ${a};` : '',
    `${a} ${a === b ? '=' : a > b ? '>' : '<'} ${b}`,
    {},
    '',
    a === b ? 'equal' : a < b ? 'less' : 'more',
  )
}

export const comparisons = [
  cmp('eq', 'Gleichheit', 'bool', (p) => comparison(p, '==', (a, b) => a === b)),
  cmp('ne', 'Ungleichheit', 'eq', (p) => comparison(p, '!=', (a, b) => a !== b)),
  cmp('lt', 'Kleiner als', 'eq', (p) => comparison(p, '<', (a, b) => a < b), ['less', 'equal', 'more']),
  cmp('gt', 'Größer als', 'lt', (p) => comparison(p, '>', (a, b) => a > b), ['less', 'equal', 'more']),
  cmp('le', 'Kleiner oder gleich', 'lt eq', (p) => comparison(p, '<=', (a, b) => a <= b), [
    'less',
    'equal',
    'more',
  ]),
  cmp('ge', 'Größer oder gleich', 'gt le', (p) => comparison(p, '>=', (a, b) => a >= b), [
    'less',
    'equal',
    'more',
  ]),
]

const logic = section('Logik')
function binary(p: Params, and: boolean) {
  const a = p.flip,
    b = p.flip,
    [x, y] = p.names
  const op = and ? '&&' : '||'
  const second = p.level === 0 ? b : y
  return task(
    `${x} ${op} ${second}`,
    and ? a && b : a || b,
    `boolean ${x} = ${a};` + (p.level ? `\nboolean ${y} = ${b};` : ''),
    `${a} ${op} ${b}`,
    and ? { Oder: a || b } : { Und: a && b },
    '',
    String(Number(a) * 2 + Number(b)),
  )
}
export const operators = [
  logic('not', 'Negation', 'bool', (p) => {
    const x = p.pick('aktiv', 'hell', 'fertig', 'sichtbar', 'offen', 'bereit', 'leer', 'laut'),
      a = p.flip
    return task(`!${x}`, !a, `boolean ${x} = ${a};`, `!${a} → ${!a}`, { Unverändert: a })
  }),
  logic('and', 'Logisches Und', 'bool pair', (p) => binary(p, true), ['0', '1', '2', '3']),
  logic('or', 'Logisches Oder', 'and', (p) => binary(p, false), ['0', '1', '2', '3']),
  logic('range', 'Bereich prüfen', 'and le gt', (p) => {
    const min = p.int(1, 4),
      max = min + p.int(2, 5),
      a = p.int(0, max + 1),
      x = p.name
    return task(
      `${x} > ${min} && ${x} <= ${max}`,
      a > min && a <= max,
      `int ${x} = ${a};`,
      `${a > min} && ${a <= max}`,
      { Oder: a > min || a <= max },
    )
  }),
  logic('combine', 'Bedingungen kombinieren', 'range not or brackets', (p) => {
    const x = p.name,
      a = p.int(0),
      b = p.int(),
      c = p.flip,
      left = a < b || c
    return task(
      `!(${x} < ${b} || aktiv)`,
      !left,
      `int ${x} = ${a};\nboolean aktiv = ${c};`,
      `!(${a < b} || ${c}) → !${left}`,
      { Negation: left },
    )
  }),
]

const branch = section('Verzweigungen')
export const branches = [
  branch(
    'if',
    'Einfaches if',
    'lt overwrite',
    (p) => {
      const a = p.int(),
        b = p.int(),
        x = p.name,
        start = p.int(0, 3),
        end = start + p.int()
      return task(
        x,
        a < b ? end : start,
        `int ${x} = ${start};\nif (${a} < ${b}) {\n  ${x} = ${end};\n}`,
        `${a} < ${b} → ${a < b}   ·   ${x} → ${a < b ? end : start}`,
        { Bedingung: a < b ? start : end },
        '',
        String(a < b),
      )
    },
    ['true', 'false'],
  ),
  branch(
    'else',
    'if und else',
    'if gt',
    (p) => {
      const a = p.int(),
        b = p.int(),
        x = p.name,
        left = p.int(),
        right = left + p.int()
      return task(
        'zielwert',
        a > b ? left : right,
        `int ${x} = ${a};\nint zielwert;\nif (${x} > ${b}) {\n  zielwert = ${left};\n} else {\n  zielwert = ${right};\n}`,
        `${a} > ${b} → ${a > b} → ${a > b ? 'if' : 'else'}`,
        { Zweig: a > b ? right : left },
        '',
        String(a > b),
      )
    },
    ['true', 'false'],
  ),
  branch(
    'chain',
    'Mehrere Fälle',
    'else lt',
    (p) => {
      const a = p.int(1, 4),
        b = a + p.int(1, 4),
        x = p.int(0, b + 2),
        base = p.int()
      const result = x < a ? base : x < b ? base + 1 : base + 2
      return task(
        'stufe',
        result,
        `int zahl = ${x};\nint stufe;\nif (zahl < ${a}) {\n  stufe = ${base};\n} else if (zahl < ${b}) {\n  stufe = ${base + 1};\n} else {\n  stufe = ${base + 2};\n}`,
        x < a ? `${x} < ${a} → true → if` : `false → ${x} < ${b} → ${x < b} → ${x < b ? 'else if' : 'else'}`,
        {},
        '',
        String(result - base),
      )
    },
    ['0', '1', '2'],
  ),
  branch(
    'nestedIf',
    'Verschachteltes if',
    'else ge',
    (p) => {
      const a = p.int(),
        b = p.int(),
        c = p.flip,
        v = p.int()
      return task(
        'wert',
        c ? (a >= b ? v + 2 : v + 1) : v,
        `boolean offen = ${c};\nint wert = ${v};\nif (offen) {\n  wert = ${v + 1};\n  if (${a} >= ${b}) {\n    wert = ${v + 2};\n  }\n}`,
        c ? `true → ${a} >= ${b} → ${a >= b}` : 'offen → false',
        {},
        '',
        c ? (a >= b ? '2' : '1') : '0',
      )
    },
    ['0', '1', '2'],
  ),
]
