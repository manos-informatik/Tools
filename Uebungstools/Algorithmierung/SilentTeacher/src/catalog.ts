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
  ...flowcharts,
  ...functions,
  ...arrays,
]
export const groups = [...new Set(catalog.map((c) => c.group))]
export const byId = new Map(catalog.map((c) => [c.id, c]))
export function concept(id: string): Concept {
  const item = byId.get(id)
  if (!item) throw new Error('Unbekannte Kompetenz')
  return item
}

// Introduce variables after one short warm-up, then use them with Java operators.
const opening = [
  'add',
  'init',
  'use',
  'pair',
  'assign',
  'overwrite',
  'self',
  'inc',
  'copy',
  'swap',
  'dec',
  'mul',
  'plusEq',
  'mulEq',
  'minusEq',
  'float',
  'divide',
  'fraction',
  'mod',
  'cast',
  'randomBounds',
]
export const course = [...opening.map(concept), ...catalog.filter((c) => !opening.includes(c.id))]
