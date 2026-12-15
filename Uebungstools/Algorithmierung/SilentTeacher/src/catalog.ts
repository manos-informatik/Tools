import { numbers } from './generators/numbers'
import { types, variables } from './generators/values'
import { branches, comparisons, operators } from './generators/logic'
import { arrays, functions } from './generators/structures'
import { loops } from './generators/loops'
import { flowcharts } from './generators/flowcharts'
import type { Concept } from './model'

export const catalog = [
  ...numbers,
  ...variables,
  ...types,
  ...comparisons,
  ...operators,
  ...branches,
  ...loops,
  ...functions,
  ...arrays,
  ...flowcharts,
]
export const groups = [...new Set(catalog.map((c) => c.group))]
export const byId = new Map(catalog.map((c) => [c.id, c]))
export function concept(id: string): Concept {
  const item = byId.get(id)
  if (!item) throw new Error('Unbekannte Kompetenz')
  return item
}

// Introduce Java early, before the more demanding integer arithmetic.
const opening = [
  'add',
  'init',
  'use',
  'pair',
  'assign',
  'overwrite',
  'self',
  'sub',
  'inc',
  'dec',
  'copy',
  'swap',
  'mul',
  'order',
  'brackets',
  'plusEq',
  'mulEq',
  'negative',
  'minusEq',
]
export const course = [...opening.map(concept), ...catalog.filter((c) => !opening.includes(c.id))]
