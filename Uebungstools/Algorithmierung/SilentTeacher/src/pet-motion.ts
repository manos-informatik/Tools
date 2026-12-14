import type { Animal, Food } from './pet'

// Coordinates on the sprite grid. A still frame defaults to a happy standing pose.
export type Motion = {
  head?: number
  back?: number
  reach?: number
  look?: number
  step?: number
  sway?: -2 | -1 | 0 | 1 | 2
  rise?: number
  paw?: 1 | 2
  clap?: boolean
  face?: 'lick' | 'wink' | 'bright' | 'drowsy' | 'yawn' | 'closed'
  sparkle?: boolean
}

export const frameMs = 125
export const stretchFrames: Motion[] = [
  { back: 17, head: 14, reach: 0 },
  { back: 15, head: 14, reach: 1 },
  { back: 13, head: 13, reach: 2 },
  { back: 11, head: 13, reach: 3 },
  { back: 11, head: 13, reach: 3 },
  { back: 13, head: 11, reach: 2 },
  { back: 14, head: 10, reach: 1 },
]

// Stop, yawn, fold the legs, then rest the chin on the paws.
export const settleFrames: Motion[] = [
  { sway: 1 }, { face: 'drowsy' }, { head: 10, face: 'drowsy' },
  { head: 9, face: 'yawn' }, { head: 8, face: 'yawn', sway: 1 },
  { head: 8, face: 'yawn', sway: 2 }, { head: 9, face: 'yawn', sway: 1 },
  { head: 10, face: 'drowsy' }, { head: 11, back: 15, reach: 1, face: 'drowsy' },
  { head: 12, back: 16, reach: 1, face: 'closed', sway: -1 },
  { head: 13, back: 17, face: 'closed', sway: -1 },
  { head: 14, back: 17, face: 'closed' },
  { head: 13, back: 17, face: 'closed', look: -1, sway: 1 },
  { head: 14, back: 17, face: 'closed' },
]

// Short gestures can share a pose while each meal has its own choreography.
const gestures = {
  lick: [{ head: 10 }, { face: 'lick' }, { head: 8, face: 'lick' }, {}],
  nod: [{ head: 10 }, { head: 12, back: 15 }, { head: 11 }, {}],
  wink: [{ look: -1 }, { look: -2, face: 'wink' }, { look: -2, face: 'wink' }, {}],
  wash: [{ paw: 1 }, { paw: 2, head: 10 }, { paw: 2, look: -1 }, { paw: 1 }, {}],
  wave: [{ paw: 1 }, { paw: 2 }, { paw: 1 }, { paw: 2, face: 'wink' }, {}],
  knead: [{ step: 1, head: 10 }, {}, { step: -1, head: 10 }, {}],
  bow: [{ head: 11, reach: 1 }, { head: 13, back: 13, reach: 3, sway: 2 },
    { head: 13, back: 13, reach: 3, sway: -1 }, { head: 11, reach: 1 }, {}],
  wag: [{ sway: -2 }, { sway: 2, face: 'lick' }, { sway: -2, face: 'lick' }, { sway: 2 }, {}],
  shake: [{ look: -1, sway: 1 }, { look: -3, sway: 2 }, { look: 0, sway: -1 }, { look: -2 }, {}],
  flick: [{ sway: 1 }, { sway: 2 }, { sway: 1 }, {}],
  tiptoe: [{ step: 1, head: 8 }, { head: 8 }, { step: -1, head: 8 }, {}],
  peek: [{ back: 16, head: 12 }, { head: 10 }, { head: 8, face: 'bright' }, { face: 'bright' }],
  hop: [{ back: 15, head: 10 }, { rise: 2, sway: 1 }, { rise: 3, sway: 2 }, { rise: 2, sway: 1 }, {}],
  leap: [{ back: 16, head: 12 }, { rise: 4, sway: 1 }, { rise: 6, sway: 2, face: 'bright' },
    { rise: 5, sway: 2 }, { rise: 3, sway: 1 }, { back: 15, head: 11 }, {}],
  left: [{ look: -1, step: -1 }, { look: -2, sway: -2, step: -1 }, { look: -1, sway: -1 }, {}],
  right: [{ look: 1, step: 1 }, { look: 2, sway: 2, step: 1 }, { look: 1, sway: 1 }, {}],
  clap: [{ sway: 2 }, { clap: true }, { sway: 1 }, { clap: true }, {}],
  hover: [{ rise: 2, sway: 2 }, { rise: 4, sway: 1 }, { rise: 5 }, { rise: 4, sway: 1 },
    { rise: 5, sway: 2 }, { rise: 4, sway: 1 }, { rise: 2 }, {}],
  glow: [{ sparkle: true }, { sparkle: true, face: 'bright', sway: 1 },
    { sparkle: true, face: 'bright', sway: 2 }, { sparkle: true, sway: 1 }, {}],
} satisfies Record<string, Motion[]>

const meals = {
  cat: {
    apple: ['lick', 'wash'], carrot: ['knead', 'knead', 'wink'],
    snack: ['bow', 'hop', 'wave'], feast: ['lick', 'knead', 'wash', 'wink'],
    star: ['peek', 'leap', 'glow', 'wave'],
  },
  dog: {
    apple: ['wag', 'lick'], carrot: ['bow', 'wag', 'nod'],
    snack: ['wave', 'hop', 'wag'], feast: ['shake', 'bow', 'leap', 'lick'],
    star: ['wag', 'hop', 'leap', 'glow'],
  },
  rabbit: {
    apple: ['nod', 'flick'], carrot: ['hop', 'hop', 'lick'],
    snack: ['peek', 'left', 'right', 'flick'], feast: ['flick', 'bow', 'hop', 'wave'],
    star: ['left', 'hop', 'right', 'leap', 'glow'],
  },
  fox: {
    apple: ['shake', 'wink'], carrot: ['left', 'right', 'wag'],
    snack: ['bow', 'leap', 'wink'], feast: ['wash', 'left', 'right', 'bow'],
    star: ['shake', 'leap', 'wag', 'glow', 'wink'],
  },
  penguin: {
    apple: ['nod', 'clap'], carrot: ['left', 'right', 'tiptoe'],
    snack: ['flick', 'hop', 'clap'], feast: ['clap', 'left', 'clap', 'right'],
    star: ['tiptoe', 'leap', 'glow', 'clap', 'clap'],
  },
  dragon: {
    apple: ['flick', 'peek'], carrot: ['nod', 'hop', 'flick'],
    snack: ['hover', 'wink'], feast: ['bow', 'flick', 'hover', 'nod'],
    star: ['peek', 'hover', 'glow', 'leap', 'glow'],
  },
} satisfies Record<Animal, Record<Food, (keyof typeof gestures)[]>>

export function celebration(kind: Animal, food: Food): Motion[] {
  return meals[kind][food].flatMap<Motion>((gesture) => gestures[gesture])
}
