import { section, task, type Params } from '../model'

const op = section('Zahlen & Rechnen')

function division(p: Params, rest: boolean) {
  const b = p.int(2, p.level ? 6 : 3)
  const q = p.int(1, p.level ? 5 : 3)
  let r = p.int(1, b - 1)
  if (rest && p.level && p.flip) r = 0
  const a = b * q + r
  const operator = rest ? '%' : '/'
  const code = `int anzahl = ${a};` + (p.level === 2 ? `\nint gruppengroesse = ${b};` : '')
  return task(
    `anzahl ${operator} ${p.level === 2 ? 'gruppengroesse' : b}`,
    rest ? r : q,
    code,
    `${a} = ${q} × ${b} + ${r}\n` + (rest
      ? `${a} / ${b} ergibt ${q}. ${a} % ${b} liefert den Rest ${r}.`
      : `Bei int / int entfallen die Nachkommastellen.\nDer Quotient ist ${q}, der Rest ist ${r}.`),
    rest ? { Quotient: q } : { Rest: r, Kommazahl: a / b, Aufrunden: q + 1 },
    '',
    rest ? (r ? 'remainder' : 'exact') : '',
  )
}

function compareDivision(p: Params) {
  // Divisors 2 and 4 keep both results exact and easy to type.
  const b = p.level ? p.pick(2, 4) : 2
  const a = p.int() * b + p.pick(1, b - 1)
  const q = Math.trunc(a / b)
  const withFloat = !p.level || p.flip
  const floatExpr = p.level === 2 ? `(float) a / ${b}` : `a / ${b}.0f`
  const [whole, decimal] = p.flip ? ['x', 'y'] : ['y', 'x']
  const lines = [`float ${whole} = a / ${b};`, `float ${decimal} = ${floatExpr};`]
  if (whole === 'y') lines.reverse()
  return task(
    withFloat ? decimal : whole,
    withFloat ? a / b : q,
    [`int a = ${a};`, ...lines].join('\n'),
    `${whole} → ${q}.0   Bei int / int entfallen die Nachkommastellen schon vor der Zuweisung an float.\n` +
      `${decimal} → ${a / b}   Ein Operand ist float. Die Division behält den Bruchteil.`,
    withFloat ? { Ganzzahldivision: q } : { Kommazahl: a / b },
    '',
    withFloat ? 'float' : 'integer',
  )
}

function randomBounds(p: Params) {
  // The two introductory questions should never have the same answer.
  const low = p.level ? p.int(1, 4) : 0
  const high = low + p.int(p.level ? 3 : 6, 10)
  const bound = p.pick<'min' | 'max'>('min', 'max')
  const min = bound === 'min'
  const args = low ? `${low}, ${high}` : String(high)
  const code = p.level === 2
    ? `float z = random(${args});\nint x = (int) z;`
    : `int x = (int) random(${args});`
  return {
    ...task(
      `Was ist der ${min ? 'kleinste' : 'größte'} mögliche Wert von x?`,
      min ? low : high - 1,
      code,
      `random(${args}) liefert einen float ab ${low} und kleiner als ${high}.\n` +
        `(int) schneidet die Nachkommastellen ab. Möglich sind die ganzen Zahlen von ${low} bis ${high - 1}.`,
      { Grenze: min ? low + 1 : high },
      '',
      bound,
    ),
    randomBound: bound,
  }
}

export const numbers = [
  op('add', 'Addition', '', (p) => {
    const a = p.int(),
      b = p.int()
    return task(`${a} + ${b}`, a + b, '', `${a} + ${b} = ${a + b}`)
  }),
  op('mul', 'Multiplikation mit *', 'add pair', (p) => {
    const a = p.int(2, p.level + 3),
      b = p.int()
    const code = `int reihen = ${a};` + (p.level === 2 ? `\nint spalten = ${b};` : '')
    return task(`reihen * ${p.level === 2 ? 'spalten' : b}`, a * b, code,
      `* multipliziert die Operanden.\n${a} * ${b} = ${a * b}`, { Addition: a + b })
  }),
  op('divide', 'Ganzzahlige Division mit /', 'mul', (p) => division(p, false)),
  op('fraction', 'Division mit int und float', 'float divide', compareDivision, ['float', 'integer']),
  op('mod', 'Modulo mit %', 'divide', (p) => division(p, true), ['remainder', 'exact']),
  op('randomBounds', 'Grenzen von random() in Processing', 'cast', randomBounds, ['min', 'max']),
]
