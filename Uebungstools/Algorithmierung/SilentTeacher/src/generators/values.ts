import { section, task, type Params } from '../model'

const v = section('Variablen')
function change(p: Params, sign: 1 | -1, short: boolean) {
  const x = p.name,
    a = p.int(2),
    b = short ? 1 : p.int(1, 4)
  const op = sign === 1 ? '+' : '-'
  const expr = short ? `${x}${op}${op}` : `${x} ${op}= ${b}`
  return task(x, a + sign * b, `int ${x} = ${a};\n${expr};`, `${a} ${op} ${b}`, {
    Startwert: a,
    Richtung: a - sign * b,
  })
}

export const variables = [
  v('init', 'Initialisierung', 'add', (p) => {
    const x = p.name,
      a = p.int(0)
    return task(x, a, `int ${x} = ${a};`, `${x} → ${a}`)
  }),
  v('assign', 'Deklaration und Zuweisung', 'init', (p) => {
    const x = p.name,
      a = p.int(0)
    return task(x, a, `int ${x};\n${x} = ${a};`, `${x} → ${a}`)
  }),
  v('use', 'Rechnen mit Variablen', 'init add', (p) => {
    const x = p.name,
      a = p.int(),
      b = p.int()
    return task(p.flip ? `${x} + ${b}` : `${b} + ${x}`, a + b, `int ${x} = ${a};`, `${a} + ${b}`, {
      Startwert: a,
    })
  }),
  v('pair', 'Zwei Variablen', 'use', (p) => {
    const [x, y] = p.names,
      a = p.int(),
      b = p.int()
    const lines = [`int ${x} = ${a};`, `int ${y} = ${b};`]
    return task(`${x} + ${y}`, a + b, (p.flip ? lines : lines.reverse()).join('\n'), `${a} + ${b}`)
  }),
  v('overwrite', 'Überschreiben', 'assign', (p) => {
    const x = p.name,
      a = p.int(0),
      b = a + p.int(),
      c = p.int()
    const extra = p.level === 2 ? `${x} = ${c};\n` : ''
    return task(x, b, `int ${x} = ${a};\n${extra}${x} = ${b};`, `${a} → ${extra ? c + ' → ' : ''}${b}`, {
      Startwert: a,
      Addition: a + b,
    })
  }),
  v('self', 'Eigenen Wert ändern', 'overwrite use', (p) => {
    const x = p.name,
      a = p.int(),
      b = p.int()
    return task(x, a + b, `int ${x} = ${a};\n${x} = ${x} + ${b};`, `${a} + ${b}`, {
      Startwert: a,
      Zuwachs: b,
    })
  }),
  v('copy', 'Werte kopieren', 'pair overwrite', (p) => {
    const [x, y] = p.names,
      a = p.int(),
      b = a + p.int()
    return task(y, a, `int ${x} = ${a};\nint ${y} = ${x};\n${x} = ${b};`, `${x} → ${b}   ·   ${y} → ${a}`, {
      Mitgeändert: b,
    })
  }),
  v('swap', 'Werte tauschen', 'copy', (p) => {
    const [x, y] = p.names,
      a = p.int(),
      b = a + p.int(),
      ask = p.flip
    return task(
      ask ? x : y,
      ask ? b : a,
      `int ${x} = ${a};\nint ${y} = ${b};\nint alt = ${x};\n${x} = ${y};\n${y} = alt;`,
      `(${a}, ${b}) → (${b}, ${a})`,
      { Startwert: ask ? a : b },
    )
  }),
  v('inc', 'Inkrement', 'self', (p) => change(p, 1, true)),
  v('dec', 'Dekrement', 'inc sub', (p) => change(p, -1, true)),
  v('plusEq', 'Addieren mit +=', 'self', (p) => change(p, 1, false)),
  v('minusEq', 'Subtrahieren mit -=', 'plusEq negative', (p) => change(p, -1, false)),
  v('mulEq', 'Multiplizieren mit *=', 'plusEq mul', (p) => {
    const x = p.name,
      a = p.int(2),
      b = p.int(2, 4)
    return task(x, a * b, `int ${x} = ${a};\n${x} *= ${b};`, `${a} * ${b}`, { Addition: a + b })
  }),
]

const t = section('Datentypen')
const part = (p: Params) => p.pick('So', 'Si', 'La', 'Ro', 'Mi', 'Di', 'Bo', 'Wo', 'Ha', 'Ju')
export const types = [
  t('float', 'Kommazahlen mit float', 'init', (p) => {
    const x = p.name,
      a = p.int() + (p.level ? p.pick(0.25, 0.5, 0.75) : 0.5)
    return task(x, a, `float ${x} = ${a}f;`, `${x} → ${a}`)
  }),
  t('fraction', 'Division mit float', 'float divide', (p) => {
    const b = p.level ? p.pick(2, 4) : 2,
      a = p.int() * b + p.pick(1, b - 1)
    return task(`${a}.0f / ${b}`, a / b, '', `${a} ÷ ${b} = ${a / b}`, {
      Ganzzahldivision: Math.trunc(a / b),
    })
  }),
  t(
    'cast',
    'Umwandlung in int',
    'fraction signed',
    (p) => {
      const x = p.name,
        a = (p.level && p.flip ? -1 : 1) * (p.int() + p.pick(0.25, 0.5, 0.75))
      return task(
        `(int) ${x}`,
        Math.trunc(a),
        `float ${x} = ${a}f;`,
        `${a} → ${Math.trunc(a)}`,
        { Runden: Math.round(a), Kommazahl: a },
        '',
        a < 0 ? 'negative' : 'positive',
      )
    },
    ['negative', 'positive'],
  ),
  t('string', 'Text mit String', 'init', (p) => {
    const x = p.pick('wort', 'name', 'text'),
      s = part(p) + part(p).toLowerCase()
    return task(x, s, `String ${x} = "${s}";`, `${x} → "${s}"`)
  }),
  t('concat', 'Texte verbinden', 'string pair', (p) => {
    const a = part(p),
      b = part(p).toLowerCase()
    return task(
      'links + rechts',
      a + b,
      `String links = "${a}";\nString rechts = "${b}";`,
      `"${a}" + "${b}"`,
      { Reihenfolge: b + a },
    )
  }),
  t('digits', 'Ziffern als Text', 'concat add', (p) => {
    const a = p.int(),
      b = p.int(0, 9)
    return task(`"${a}" + "${b}"`, `${a}${b}`, '', `"${a}${b}"`, { Addition: String(a + b) })
  }),
  t(
    'mixed',
    'Zahl und Text',
    'digits brackets',
    (p) => {
      const a = p.int(),
        b = p.int(1, 6),
        c = p.int(0, 9),
        sum = p.level && p.flip
      return sum
        ? task(
            `${a} + ${b} + "${c}"`,
            `${a + b}${c}`,
            '',
            `${a + b} + "${c}"`,
            { Reihenfolge: `${a}${b}${c}` },
            '',
            'number',
          )
        : task(
            `"${a}" + ${b} + ${c}`,
            `${a}${b}${c}`,
            '',
            `"${a}${b}" + ${c}`,
            { Addition: String(a + b + c) },
            '',
            'string',
          )
    },
    ['string', 'number'],
  ),
  t('bool', 'Wahrheitswerte', 'init', (p) => {
    const x = p.pick('aktiv', 'hell', 'fertig', 'sichtbar', 'offen', 'bereit', 'leer', 'laut'),
      a = p.flip
    return task(x, a, `boolean ${x} = ${a};`, `${x} → ${a}`)
  }),
]
