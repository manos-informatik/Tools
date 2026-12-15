export type Level = 0 | 1 | 2
export type Value = string | number | boolean
export type Diagram = { svg: string, alt: string, width: number, height: number, choices: string[], output?: number[], control?: string }
export type Task = {
  flow?: Diagram
  randomBound?: 'min' | 'max'
  code: string
  query: string
  answer: Value
  trace: string
  traps: Record<string, Value>
  variant: string
  members: string
}

export function task(
  query: string,
  answer: Value,
  code = '',
  trace = '',
  traps: Task['traps'] = {},
  members = '',
  variant = '',
): Task {
  return { query, answer, code, trace, traps, members, variant }
}

export class Params {
  constructor(
    public level: Level,
    private random: () => number,
  ) {}
  int(min = 1, max = [4, 8, 12][this.level]) {
    return min + Math.floor(this.random() * (max - min + 1))
  }
  pick<T>(...items: T[]) {
    return items[this.int(0, items.length - 1)]
  }
  get flip() {
    return this.random() < 0.5
  }
  get names() {
    return this.pick(
      ['a', 'b', 'c'],
      ['x', 'y', 'z'],
      ['rot', 'blau', 'gruen'],
      ['start', 'ziel', 'weg'],
      ['tom', 'lea', 'jan'],
      ['eis', 'tee', 'saft'],
    )
  }
  get name() {
    return this.pick('zahl', 'punkte', 'stand', 'wert', 'vorrat', 'hoehe', 'tempo')
  }
}

export type Concept = {
  id: string
  title: string
  group: string
  requires: string[]
  cases: string[]
  generate: (p: Params) => Task
}
export function section(group: string) {
  return (
    id: string,
    title: string,
    requires: string,
    generate: Concept['generate'],
    cases: string[] = [],
  ): Concept => ({ id, title, group, cases, requires: requires ? requires.split(' ') : [], generate })
}
export function signature(t: Task) {
  return [t.members, t.code, t.query].join('\n') + (t.flow ? '\n' + t.flow.alt : '')
}
