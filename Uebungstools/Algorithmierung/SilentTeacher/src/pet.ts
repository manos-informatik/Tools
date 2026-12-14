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
}
export type Food = keyof typeof foods
export const menu = Object.keys(foods) as Food[]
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
    inventory: { apple: 0, carrot: 0, snack: 0, feast: 0, star: 0 },
  }
}
export type Pet = ReturnType<typeof newPet>

export function rewardPractice(pet: Pet) {
  pet.life.practice++
  pet.coins += reward.correct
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
  return true
}
