import { section, task, type Params } from '../model'

const op = section('Zahlen & Rechnen')
function division(p: Params, rest: boolean) {
  const b = p.int(2, p.level ? 6 : 3)
  const q = p.int(1, p.level ? 5 : 3)
  const r = p.int(1, b - 1)
  const a = b * q + r
  return task(
    `${a} ${rest ? '%' : '/'} ${b}`,
    rest ? r : q,
    '',
    `${a} = ${q} × ${b} + ${r}   ·   Rest ${r}`,
    rest ? { Quotient: q } : { Rest: r, Kommazahl: a / b, Aufrunden: q + 1 },
  )
}

export const numbers = [
  op('add', 'Addition', '', (p) => {
    const a = p.int(),
      b = p.int()
    return task(`${a} + ${b}`, a + b, '', `${a} + ${b} = ${a + b}`)
  }),
  op('sub', 'Subtraktion', 'add', (p) => {
    const b = p.int(),
      d = p.int(0)
    return task(`${b + d} - ${b}`, d, '', `${d} + ${b} = ${b + d}`, { Addition: d + b + b })
  }),
  op('mul', 'Multiplikation', 'add', (p) => {
    const a = p.int(2, p.level + 3),
      b = p.int()
    return task(`${a} * ${b}`, a * b, '', Array(a).fill(b).join(' + '), { Addition: a + b })
  }),
  op('order', 'Punkt vor Strich', 'mul add', (p) => {
    const a = p.int(),
      b = p.int(2, 5),
      c = p.int(2, 5)
    return task(`${a} + ${b} * ${c}`, a + b * c, '', `${a} + ${b * c}`, { Reihenfolge: (a + b) * c })
  }),
  op('brackets', 'Klammern', 'order', (p) => {
    const a = p.int(),
      b = p.int(1, 5),
      c = p.int(2, 4)
    return task(`(${a} + ${b}) * ${c}`, (a + b) * c, '', `${a + b} * ${c}`, { Klammer: a + b * c })
  }),
  op('negative', 'Negative Zahlen', 'sub', (p) => {
    const a = p.int(),
      b = p.int()
    return task(
      p.level === 2 ? `-${a} - ${b}` : `${a} - ${a + b}`,
      p.level === 2 ? -a - b : -b,
      '',
      p.level === 2 ? `−(${a} + ${b})` : `0 − ${b}`,
      { Vorzeichen: p.level === 2 ? a + b : b },
    )
  }),
  op('exact', 'Division', 'mul', (p) => {
    const a = p.int(),
      b = p.int(2, 5)
    return task(`${a * b} / ${b}`, a, '', `${a} × ${b} = ${a * b}`)
  }),
  op('divide', 'Ganzzahlige Division', 'exact', (p) => division(p, false)),
  op('mod', 'Modulo', 'divide', (p) => division(p, true)),
  op('signed', 'Division mit Vorzeichen', 'divide negative brackets', (p) => {
    const b = p.int(2, 5),
      d = p.int(1, 5),
      a = b * d + p.int(1, b - 1)
    return task(`-${a} / ${b}`, -d, '', `−${a} = −${d} × ${b} − ${a % b}`, { Abrunden: -d - 1 })
  }),
  op('signedMod', 'Rest mit Vorzeichen', 'mod signed', (p) => {
    const b = p.int(2, 6),
      q = p.int(1, 5),
      r = p.int(1, b - 1),
      a = q * b + r
    return task(`-${a} % ${b}`, -r, '', `−${a} = −${q} × ${b} − ${r}`, { Vorzeichen: r, Abrunden: b - r })
  }),
]
