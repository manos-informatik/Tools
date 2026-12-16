import { task, type Params } from './model'

// Only skills actually needed for the final value can receive credit from a pair.
export const mixes = {
  pair: {
    title: 'Variablen kombinieren',
    also: ['add', 'init', 'use', 'assign', 'overwrite', 'self'],
    generate(p: Params) {
      const [x, y] = p.names
      const a = p.int(), b = p.int(), c = p.int(1, 5)
      const code = [
        `int ${x} = ${a};`, `int ${y};`, `${y} = ${b};`,
        `${x} = ${x} + ${y};`, `${y} = ${x} + ${c};`,
      ]
      return task(y, a + b + c, code.join('\n'), `${x} → ${a + b}   ·   ${y} → ${a + b + c}`,
        { Startwert: b, Addition: a + b }, '', 'mix')
    },
  },
  inc: {
    title: 'Werte kopieren und ändern',
    also: ['copy', 'mul', 'plusEq'],
    generate(p: Params) {
      const [x, y] = p.names
      const a = p.int(2, 8), b = p.int(2, 4)
      const code = [
        `int ${x} = ${a};`, `int ${y} = ${x};`, `${x}++;`, `${y} += ${x} * ${b};`,
      ]
      return task(y, a + (a + 1) * b, code.join('\n'),
        `${x} → ${a + 1}   ·   ${y} → ${a} + ${a + 1} × ${b} = ${a + (a + 1) * b}`,
        { Mitgeändert: a + 1 + (a + 1) * b, Startwert: a }, '', 'mix')
    },
  },
}
export type Mix = keyof typeof mixes
export function isMix(id: string): id is Mix {
  return Object.hasOwn(mixes, id)
}
