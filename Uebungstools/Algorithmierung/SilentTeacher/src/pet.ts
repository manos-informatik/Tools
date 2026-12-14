import { newLife } from './pet-items'

export const animals = {
  cat: 'Katze',
  dog: 'Hund',
  rabbit: 'Kaninchen',
  fox: 'Fuchs',
  penguin: 'Pinguin',
  dragon: 'Drache',
}
export type Animal = keyof typeof animals

export const foods = {
  apple: { name: 'Apfel', price: 5, joy: 1 },
  carrot: { name: 'Karotte', price: 10, joy: 2 },
  snack: { name: 'Lieblingssnack', price: 25, joy: 3 },
  feast: { name: 'Festmahl', price: 50, joy: 4 },
  star: { name: 'Sternenfutter', price: 100, joy: 5 },
  rainbow: { name: 'Regenbogenfrucht', price: 30, joy: 3 },
  cloud: { name: 'Wolkenkeks', price: 40, joy: 4 },
  magicBerry: { name: 'Zauberbeere', price: 60, joy: 5 },
  ice: { name: 'Schneekristall', price: 75, joy: 5 },
}
export type Food = keyof typeof foods
export const menu = Object.keys(foods) as Food[]
export const duration = 10
export const transformations = {
  star: { name: 'Sternenspur', description: 'Hinterlässt beim Laufen kleine Sterne' },
  rainbow: { name: 'Regenbogen', description: 'Färbt dein Tier in Regenbogenfarben' },
  cloud: { name: 'Schweben', description: 'Lässt dein Tier ab und zu schweben' },
  magicBerry: { name: 'Zauberflügel', description: 'Verleiht deinem Tier kleine Flügel' },
  ice: { name: 'Wintertraum', description: 'Lässt dein Tier von Schnee träumen' },
} satisfies Partial<Record<Food, { name: string, description: string }>>
export type MagicFood = keyof typeof transformations
export function isMagic(food: Food): food is MagicFood {
  return Object.hasOwn(transformations, food)
}
export const roundSize = 5
export const reward = { correct: 1, topic: 5, practice: 2 }

export function coinUnit(count: number) {
  return count === 1 ? 'Münze' : 'Münzen'
}

export function newPet() {
  return {
    kind: null as Animal | null,
    name: '',
    hidden: false,
    coins: 0,
    life: newLife(),
    practiceHits: 0,
    inventory: Object.fromEntries(menu.map(key => [key, 0])) as Record<Food, number>,
    transformation: null as { food: MagicFood, left: number } | null,
  }
}
export type Pet = ReturnType<typeof newPet>

export function rewardCorrect(pet: Pet) {
  pet.coins += reward.correct
  if (pet.transformation && --pet.transformation.left === 0) pet.transformation = null
}

export function rewardPractice(pet: Pet) {
  pet.life.practice++
  rewardCorrect(pet)
  if (++pet.practiceHits === roundSize) {
    pet.coins += reward.practice
    pet.practiceHits = 0
  }
}

export function buy(pet: Pet, food: Food) {
  const { price } = foods[food]
  if (!pet.kind || pet.coins < price) return false
  pet.coins -= price
  pet.inventory[food]++
  return true
}

export function feed(pet: Pet, food: Food) {
  if (!pet.kind || !pet.inventory[food]) return false
  pet.inventory[food]--
  if (isMagic(food)) pet.transformation = { food, left: duration }
  return true
}
