import type { Animal, Food } from './pet'
import type { Trick } from './pet-items'

// Coordinates on the sprite grid. A still frame defaults to a happy standing pose.
export type Motion = {
  head?: number
  back?: number
  reach?: number
  look?: number
  tilt?: number
  step?: number
  sway?: -2 | -1 | 0 | 1 | 2
  rise?: number
  paw?: 1 | 2
  clap?: boolean
  face?: 'open' | 'lick' | 'wink' | 'bright' | 'drowsy' | 'yawn' | 'closed' | 'peek'
  curl?: boolean
  slide?: boolean
  belly?: boolean
  sparkle?: boolean
}

export const frameMs = 125

// One parabolic flight, then the remaining distance rolls out to a stop.
export function ballKick(progress: number) {
  const flight = Math.min(1, progress / .62)
  const roll = (progress - .62) / .38
  const distance = flight < 1 ? .76 * flight : 1 - .24 * (1-roll)**2
  return { distance, height: 4 * flight * (1-flight) }
}

// Keep the paws tucked in, even during a food celebration or a yawn.
export function recline(move: Motion = {}): Motion {
  const head = move.head ?? 9
  return {
    back: 17, head: Math.min(14, 12 + Math.floor((head - 9) / 2)),
    face: move.face ?? 'open', look: move.look, sway: move.sway, sparkle: move.sparkle,
  }
}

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
  root: [{head:11,step:1},{head:13,back:13,reach:2,sway:2},{head:14,reach:1,look:-1},
    {head:13,reach:2,sway:-1},{head:11,sway:2},{head:8,face:'open'}],
  scout: [{head:10,look:-1},{head:8,look:-2},{head:7,back:13,paw:1,face:'open'},
    {head:6,back:12,paw:2,face:'open',sway:1},{head:7,look:1,face:'open'},{head:9}],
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

type Gesture = keyof typeof gestures

export function sequence(...parts: Gesture[]): Motion[] {
  return parts.flatMap<Motion>(part => gestures[part])
}

export const pastimes = {
  cat: ['wash', 'butterfly', 'yarn'],
  dog: ['chase', 'dig', 'listen'],
  rabbit: ['sniff', 'ears', 'binky'],
  fox: ['stalk', 'grass', 'curl'],
  penguin: ['slide', 'trip', 'juggle'],
  dragon: ['sneeze', 'rings', 'fly'],
  pig: ['truffle', 'appleToss', 'tummy'],
  weasel: ['scout', 'pounce', 'sprint'],
} as const
export type Pastime = typeof pastimes[Animal][number]
export const activities: Record<Pastime, { label: string, moves: Motion[] }> = {
  truffle: { label: 'Trüffel suchen', moves: sequence('root', 'root', 'peek', 'lick') },
  appleToss: { label: 'Apfel hochstupsen', moves: sequence('root', 'hop', 'peek', 'lick') },
  tummy: { label: 'Bauch zeigen', moves: [
    { head: 12, back: 16, tilt: -8 }, { head: 13, back: 17, tilt: -14 },
    ...Array.from({ length: 10 }, (_, i) => ({ belly: true, head: 14-Math.round(Math.sin(i*.35)), back: 17,
      tilt: -18 + Math.sin(i*.9)*8, step: Math.floor(i/2)%2, face: 'closed' as const })), ...sequence('wag','wink'),
  ] },
  scout: { label: 'Ausschau halten', moves: sequence('scout', 'left', 'scout', 'right') },
  pounce: { label: 'Mäusesprung', moves: sequence('tiptoe','bow','leap','peek') },
  sprint: { label: 'Haken schlagen', moves: sequence('right','hop','left','leap','wink') },
  wash: { label: 'Pfoten putzen', moves: sequence('lick', 'wash', 'wash') },
  butterfly: { label: 'Schmetterling jagen', moves: sequence('peek', 'bow', 'leap', 'wave') },
  yarn: { label: 'Mit Wolle spielen', moves: sequence('knead', 'hop', 'knead', 'wave') },
  chase: { label: 'Schwanz jagen', moves: sequence('shake', 'wag', 'hop', 'shake', 'wag') },
  dig: { label: 'Knochen ausgraben', moves: sequence('bow', 'knead', 'knead', 'peek', 'lick') },
  listen: { label: 'Lauschen', moves: [
    { tilt: -6 }, { tilt: -12 }, { tilt: -12, face: 'peek' }, { tilt: -6 }, {},
    { tilt: 5 }, { tilt: 10, sway: 1 }, { tilt: 10, sway: 2 }, ...sequence('wink'),
  ] },
  sniff: { label: 'Schnuppern', moves: sequence('nod', 'flick', 'nod', 'wink') },
  ears: { label: 'Ohren wackeln', moves: sequence('left', 'right', 'flick', 'flick') },
  binky: { label: 'Luftsprünge', moves: sequence('hop', 'leap', 'hop') },
  stalk: { label: 'Anschleichen', moves: sequence('bow', 'tiptoe', 'tiptoe', 'peek') },
  grass: { label: 'Ins Gras springen', moves: sequence('bow', 'leap', 'peek') },
  curl: { label: 'Einkuscheln', moves: [...settleFrames, ...Array<Motion>(8).fill({ curl: true, back: 17, head: 14, face: 'closed' })] },
  slide: { label: 'Bauchrutsche', moves: [
    ...sequence('tiptoe'), { head: 12, look: 3 },
    ...Array<Motion>(10).fill({ head: 14, look: 6, slide: true }),
    { head: 12, look: 3 }, ...sequence('clap'),
  ] },
  trip: { label: 'Stolpern', moves: [
    ...sequence('left', 'right'), { tilt: 13, step: 1 }, { tilt: 20, head: 11 },
    { head: 14, look: 5, slide: true, face: 'closed' }, { head: 14, look: 5, slide: true, face: 'peek' },
    ...sequence('peek', 'clap'),
  ] },
  juggle: { label: 'Mit Fischen jonglieren', moves: sequence('clap', 'flick', 'clap', 'flick', 'clap') },
  sneeze: { label: 'Funken niesen', moves: sequence('peek', 'nod', 'glow', 'wink') },
  rings: { label: 'Rauchkringel pusten', moves: sequence('nod', 'flick', 'flick', 'wink') },
  fly: { label: 'Flugversuch', moves: sequence('flick', 'hop', 'hover', 'nod') },
}

export const performances: Record<Trick, Motion[]> = {
  hello: sequence('wave', 'wink', 'wave'),
  paw: sequence('nod', 'wave', 'wave', 'lick'),
  hide: sequence('knead', 'bow', 'left', 'right', 'peek', 'glow'),
  transform: sequence('flick', 'glow', 'flick', 'glow', 'wink'),
  compare: sequence('left', 'right', 'hop', 'wink'),
  switch: sequence('nod', 'peek', 'nod', 'glow'),
  choose: sequence('lick', 'nod', 'peek', 'hop', 'wave'),
  jump: sequence('leap', 'leap', 'leap'),
  collect: sequence('hop', 'hop', 'hop', 'glow'),
  dance: sequence('left', 'hop', 'right', 'knead', 'wave', 'wink'),
  route: sequence('left', 'right', 'nod', 'tiptoe', 'leap', 'wave'),
  finale: sequence('bow', 'hover', 'glow', 'left', 'right', 'leap', 'glow', 'wave'),
}

const meals = {
  pig: {
    star: ['root','glow','hop','wag'], rainbow: ['wag','wink','root','glow'],
    cloud: ['nod','wag','hover','lick'], magicBerry: ['root','leap','hover','wink'], ice: ['shake','hop','root','wave'],
  },
  weasel: {
    star: ['scout','leap','glow','right'], rainbow: ['tiptoe','scout','glow','left'],
    cloud: ['scout','wink','hover'], magicBerry: ['left','leap','hover','scout'], ice: ['right','shake','scout','hop'],
  },
  cat: {
    star: ['peek', 'leap', 'glow', 'wave'],
    rainbow: ['wash', 'right', 'glow', 'knead'], cloud: ['bow', 'hover', 'knead'],
    magicBerry: ['wave', 'flick', 'hover', 'lick'], ice: ['shake', 'left', 'leap', 'wink'],
  },
  dog: {
    star: ['wag', 'hop', 'leap', 'glow'],
    rainbow: ['right', 'wag', 'glow', 'shake'], cloud: ['nod', 'hover', 'wag'],
    magicBerry: ['flick', 'hop', 'hover', 'wave'], ice: ['left', 'shake', 'bow', 'wag'],
  },
  rabbit: {
    star: ['left', 'hop', 'right', 'leap', 'glow'],
    rainbow: ['flick', 'left', 'glow', 'hop'], cloud: ['peek', 'hover', 'hop'],
    magicBerry: ['hop', 'hover', 'flick', 'wave'], ice: ['shake', 'nod', 'leap', 'flick'],
  },
  fox: {
    star: ['shake', 'leap', 'wag', 'glow', 'wink'],
    rainbow: ['right', 'left', 'glow', 'lick'], cloud: ['tiptoe', 'hover', 'wink'],
    magicBerry: ['wag', 'hover', 'glow', 'flick'], ice: ['flick', 'shake', 'tiptoe', 'leap'],
  },
  penguin: {
    star: ['tiptoe', 'leap', 'glow', 'clap', 'clap'],
    rainbow: ['right', 'clap', 'glow', 'left'], cloud: ['peek', 'hover', 'clap'],
    magicBerry: ['clap', 'hover', 'flick', 'leap'], ice: ['shake', 'tiptoe', 'hop', 'clap'],
  },
  dragon: {
    star: ['peek', 'hover', 'glow', 'leap', 'glow'],
    rainbow: ['shake', 'glow', 'left', 'right'], cloud: ['bow', 'hover', 'glow'],
    magicBerry: ['right', 'flick', 'hover', 'hop'], ice: ['tiptoe', 'nod', 'shake', 'glow'],
  },
} satisfies Record<Animal, Record<Food, Gesture[]>>

export function celebration(kind: Animal, food: Food): Motion[] {
  return sequence(...meals[kind][food])
}
