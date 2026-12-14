import { catalog } from './catalog'
import type { Progress } from './learning'
import type { Pet } from './pet'

export const stages = [
  { at: 0, name: 'Baby' },
  { at: 5, name: 'Jungtier' },
  { at: 15, name: 'Heranwachsend' },
  { at: 30, name: 'Erwachsen' },
  { at: 50, name: 'Zauberform' },
  { at: 72, name: 'Legendär' },
]

export const items = {
  bow: { name: 'Rote Schleife', price: 30, slot: 'head' },
  shades: { name: 'Sonnenbrille', price: 60, slot: 'eyes' },
  cap: { name: 'Schlafmütze', price: 80, slot: 'head' },
  wizard: { name: 'Zauberhut', price: 150, slot: 'head' },
  crown: { name: 'Goldene Krone', price: 300, slot: 'head' },
  cape: { name: 'Sternenumhang', price: 500, slot: 'back' },
  scarf: { name: 'Himmelsschal', price: 0, slot: 'neck', at: 5 },
  laurel: { name: 'Lorbeerkranz', price: 0, slot: 'head', at: 30 },
  ball: { name: 'Spielball', price: 15 },
  plant: { name: 'Sonnenblume', price: 20 },
  pillow: { name: 'Kuschelkissen', price: 25, slot: 'bed' },
  basket: { name: 'Schlafkörbchen', price: 45, slot: 'bed' },
  quilt: { name: 'Wolldecke', price: 35 },
  lantern: { name: 'Laterne', price: 40 },
  fire: { name: 'Lagerfeuer', price: 55 },
  lights: { name: 'Lichterkette', price: 70 },
  hut: { name: 'Waldhütte', price: 100 },
  dusk: { name: 'Herbsttal', price: 90, slot: 'sky' },
  snow: { name: 'Polarlicht', price: 120, slot: 'sky' },
}
export type Item = keyof typeof items
export const itemKeys = Object.keys(items) as Item[]
export function slot(key: Item) {
  const item = items[key]
  return 'slot' in item ? item.slot : key
}
export function wearable(key: Item) {
  return ['head', 'eyes', 'neck', 'back'].includes(slot(key))
}
export function unlocked(key: Item, learned: number) {
  const item = items[key]
  return 'at' in item && learned >= item.at
}

export const treasures = {
  ruby: 'Rubin', shell: 'Muschel', feather: 'Himmelsfeder', moon: 'Mondsichel',
  clover: 'Glücksklee', crystal: 'Eiskristall', mushroom: 'Fliegenpilz', comet: 'Komet',
  pearl: 'Perle', bee: 'Honigbiene', acorn: 'Eichel', starfish: 'Seestern',
}
export type Treasure = keyof typeof treasures
export const treasureKeys = Object.keys(treasures) as Treasure[]

export function newLife() {
  return {
    practice: 0, gold: 0, opened: 0,
    finds: {} as Partial<Record<Treasure, number>>,
    owned: [] as Item[], active: [] as Item[],
  }
}

const group = (name: string) => catalog.filter(c => c.group === name).map(c => c.id)
export const tricks = {
  hello: { name: 'Winken', topic: 'Addition', ids: ['add'] },
  paw: { name: 'Pfötchen geben', topic: 'Grundrechenarten', ids: ['add', 'sub', 'mul', 'exact'] },
  hide: { name: 'Verstecken & finden', topic: 'Variablen', ids: group('Variablen') },
  transform: { name: 'Zauberwechsel', topic: 'Datentypen', ids: group('Datentypen') },
  compare: { name: 'Der größere Ball', topic: 'Vergleiche', ids: group('Vergleiche') },
  switch: { name: 'Licht an, Licht aus', topic: 'Logik', ids: group('Logik') },
  choose: { name: 'Apfel oder Ball?', topic: 'Bedingungen', ids: group('Verzweigungen') },
  jump: { name: 'Drei Sprünge', topic: 'Schleifen', ids: group('Schleifen') },
  collect: { name: 'Sterne sammeln', topic: 'Arrays', ids: group('Arrays') },
  dance: { name: 'Sternentanz', topic: 'Methoden & Funktionen', ids: group('Funktionen') },
  finale: { name: 'Großes Finale', topic: 'Alle Kompetenzen', ids: catalog.map(c => c.id) },
}
export type Trick = keyof typeof tricks
export const trickKeys = Object.keys(tricks) as Trick[]

// An interval survives a missed review, so earned appearances and tricks stay available.
export function petProgress(p: Progress) {
  const secured = (id: string) => p.stats[id].interval > 0
  const learned = catalog.filter(c => secured(c.id)).length
  const stage = stages.filter(s => s.at <= learned).length - 1
  const hits = Object.values(p.stats).reduce((sum, s) => sum + s.right, p.pet.life.practice)
  const chests = Math.floor(hits / 5) - p.pet.life.opened
  const progress = (key: Trick) => tricks[key].ids.filter(secured).length
  const known = trickKeys.filter(key => progress(key) === tricks[key].ids.length)
  return { learned, stage, hits, chests, progress, known }
}
export type PetProgress = ReturnType<typeof petProgress>
export type Look = { stage: number, active: Item[] }

export function useItem(pet: Pet, key: Item, learned: number) {
  const { active, owned } = pet.life
  if (!owned.includes(key) && !unlocked(key, learned)) {
    const { price } = items[key]
    if (!price || price > pet.coins) return false
    pet.coins -= price
    owned.push(key)
  }
  pet.life.active = active.filter(id => slot(id) !== slot(key))
  if (!active.includes(key)) pet.life.active.push(key)
  return true
}

export function openChest(p: Progress) {
  if (petProgress(p).chests < 1) return
  const { life, inventory } = p.pet
  if (++life.opened % 2 === 1) {
    const treats = ['apple', 'carrot', 'snack'] as const
    const key = treats[Math.floor(Math.random() * treats.length)]
    inventory[key]++
    return key
  }
  const unseen = treasureKeys.filter(key => !life.finds[key])
  const pool = unseen.length ? unseen : treasureKeys
  const key = pool[Math.floor(Math.random() * pool.length)]
  life.finds[key] = (life.finds[key] ?? 0) + 1
  return key
}
