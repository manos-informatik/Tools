import { catalog } from './catalog'
import type { Progress } from './learning'
import type { Food, Pet } from './pet'
import type { Skin, Wardrobe } from './skin'
import type { Discovery } from './secrets'

export const topicXp = 10
export const stages = [
  { at: 0, name: 'Baby' },
  { at: 50, name: 'Jungtier' },
  { at: 150, name: 'Heranwachsend' },
  { at: 300, name: 'Erwachsen' },
  { at: 500, name: 'Zauberform' },
  { at: 700, name: 'Legendär' },
]

export const landscapePrice = 150
export const items = {
  bow: { name: 'Rote Schleife', price: 50, slot: 'head' },
  shades: { name: 'Sonnenbrille', price: 80, slot: 'eyes' },
  racer: { name: 'Rennkappe', price: 90, slot: 'head' },
  visor: { name: 'Neonvisier', price: 120, slot: 'eyes' },
  headset: { name: 'Gaming-Headset', price: 150, slot: 'head' },
  cap: { name: 'Schlafmütze', price: 100, slot: 'head' },
  wizard: { name: 'Zauberhut', price: 200, slot: 'head' },
  crown: { name: 'Goldene Krone', price: 250, slot: 'head' },
  cape: { name: 'Sternenumhang', price: 300, slot: 'back' },
  scarf: { name: 'Himmelsschal', price: 0, slot: 'neck', at: 5 },
  laurel: { name: 'Lorbeerkranz', price: 0, slot: 'head', at: 30 },
  ball: { name: 'Spielball', price: 50 },
  car: { name: 'Rennwagen', price: 200, slot: 'ball' },
  arcade: { name: 'Spielautomat', price: 300, slot: 'hut' },
  plant: { name: 'Sonnenblume', price: 60 },
  pillow: { name: 'Kuschelkissen', price: 75, slot: 'bed' },
  basket: { name: 'Schlafkörbchen', price: 125, slot: 'bed' },
  quilt: { name: 'Wolldecke', price: 90 },
  lantern: { name: 'Laterne', price: 100 },
  fire: { name: 'Lagerfeuer', price: 150 },
  lights: { name: 'Lichterkette', price: 175 },
  hut: { name: 'Waldhütte', price: 250 },
  dusk: { name: 'Herbsttal', price: landscapePrice, slot: 'sky' },
  snow: { name: 'Polarlicht', price: landscapePrice, slot: 'sky' },
  city: { name: 'Neonstadt', price: landscapePrice, slot: 'sky' },
  coast: { name: 'Palmenbucht', price: landscapePrice, slot: 'sky' },
  orbit: { name: 'Kristallmond', price: landscapePrice, slot: 'sky' },
}
export type Item = keyof typeof items
export const places = { hut: 5, arcade: 5, lantern: 17, basket: 30, pillow: 30, quilt: 30,
  ball: 58, car: 58, plant: 75, fire: 92, lights: 90 }
export type Place = keyof typeof places
export function movable(key: Item): key is Place { return Object.hasOwn(places, key) }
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

export function newLife() {
  return {
    practice: 0, gold: 0, foodXp: 0,
    styles: {} as Wardrobe,
    discoveries: {} as Partial<Record<Discovery, number>>,
    quiet: false,
    owned: [] as Item[], active: [] as Item[],
    spots: {} as Partial<Record<Place, number>>,
  }
}

const group = (name: string) => catalog.filter(c => c.group === name).map(c => c.id)
export const tricks = {
  hello: { name: 'Winken', topic: 'Initialisierung', ids: ['init'] },
  paw: { name: 'Pfötchen geben', topic: 'Initialisierung und Multiplikation', ids: ['init', 'mul'] },
  hide: { name: 'Verstecken & finden', topic: 'Variablen', ids: group('Variablen') },
  transform: { name: 'Zauberwechsel', topic: 'Datentypen', ids: group('Datentypen') },
  compare: { name: 'Der größere Ball', topic: 'Vergleiche', ids: group('Vergleiche') },
  switch: { name: 'Licht an, Licht aus', topic: 'Logik', ids: group('Logik') },
  choose: { name: 'Apfel oder Ball?', topic: 'Bedingungen', ids: group('Verzweigungen') },
  jump: { name: 'Drei Sprünge', topic: 'Schleifen', ids: group('Schleifen') },
  route: { name: 'Wegweiser', topic: 'Flussdiagramme', ids: group('Flussdiagramme') },
  dance: { name: 'Sternentanz', topic: 'Methoden & Funktionen', ids: group('Funktionen') },
  collect: { name: 'Sterne sammeln', topic: 'Arrays', ids: group('Arrays') },
  // Keep the original finale available to graduates of the Java course.
  finale: { name: 'Großes Finale', topic: 'Java-Grundkurs', ids: catalog.filter(c => c.group !== 'Flussdiagramme' && c.id !== 'randomBounds').map(c => c.id) },
}
export type Trick = keyof typeof tricks
export const trickKeys = Object.keys(tricks) as Trick[]

// An interval survives a missed review, so earned appearances and tricks stay available.
export function petProgress(p: Progress) {
  const secured = (id: string) => p.stats[id].interval > 0
  // Previously secured arithmetic topics still count for XP and clothing.
  const learned = Object.values(p.stats).filter(s => s.interval > 0).length
  const xp = learned * topicXp + p.pet.life.foodXp
  const stage = stages.filter(s => s.at <= xp).length - 1
  const hits = Object.values(p.stats).reduce((sum, s) => sum + s.right, p.pet.life.practice)
  // Keep the first two tricks for children who already unlocked them with addition.
  const progress = (key: Trick) => tricks[key].ids.filter(id => secured(id) ||
    (id === 'init' && (key === 'hello' || key === 'paw') && p.stats.add?.interval > 0)).length
  const known = trickKeys.filter(key => progress(key) === tricks[key].ids.length)
  return { learned, xp, stage, hits, progress, known }
}
export type Look = { stage: number, active: Item[], effect?: Food, style?: Skin }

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
