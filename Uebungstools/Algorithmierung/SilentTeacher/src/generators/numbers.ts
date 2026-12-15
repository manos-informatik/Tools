import { section, task, type Params } from '../model'

const op = section('Zahlen & Rechnen')

// Keep the operands and answers of saved rounds while introducing Java expressions.
function division(p: Params, rest: boolean) {
  const b = p.int(2, p.level ? 6 : 3)
  const q = p.int(1, p.level ? 5 : 3)
  const r = p.int(1, b - 1)
  const a = b * q + r
  const operator = rest ? '%' : '/'
  const code = `int anzahl = ${a};` + (p.level === 2 ? `\nint gruppengroesse = ${b};` : '')
  return task(
    `anzahl ${operator} ${p.level === 2 ? 'gruppengroesse' : b}`,
    rest ? r : q,
    code,
    `${a} = ${q} × ${b} + ${r}\n` + (rest ? `% liefert den Rest ${r}.` : `Bei int liefert / den ganzzahligen Quotienten ${q}.`),
    rest ? { Quotient: q } : { Rest: r, Kommazahl: a / b, Aufrunden: q + 1 },
  )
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
  op('mod', 'Modulo mit %', 'divide', (p) => division(p, true)),
]
