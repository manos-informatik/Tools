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
  rainbow: { name: 'Regenbogenfrucht', price: 30, joy: 3 },
  cloud: { name: 'Wolkenkeks', price: 40, joy: 4 },
  magicBerry: { name: 'Zauberbeere', price: 60, joy: 5 },
  ice: { name: 'Schneekristall', price: 75, joy: 5 },
  star: { name: 'Sternenfutter', price: 100, joy: 5 },
}
export type Food = keyof typeof foods
export const menu = Object.keys(foods) as Food[]
export const duration = 10
export const transformations = {
  rainbow: { name: 'Regenbogen', description: 'Regenbogenfarben und Polarlicht' },
  cloud: { name: 'Schweben', description: 'Dein Tier schwebt unter silbrigen Wolken' },
  magicBerry: { name: 'Zauberflügel', description: 'Kleine Flügel und Glühwürmchen im Wald' },
  ice: { name: 'Wintertraum', description: 'Winterträume und verschneite Gipfel' },
  star: { name: 'Sternenspur', description: 'Sternenspur und leuchtende Sternbilder' },
} satisfies Record<Food, { name: string, description: string }>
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
    transformation: null as { food: Food, left: number } | null,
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
  pet.transformation = { food, left: duration }
  return true
}
