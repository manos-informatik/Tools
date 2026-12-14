import { newLife } from './pet-items'
import type { Level } from './model'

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
  rainbow: { name: 'Regenbogenfrucht', price: 30, xp: 3 },
  cloud: { name: 'Wolkenkeks', price: 40, xp: 4 },
  magicBerry: { name: 'Zauberbeere', price: 60, xp: 6 },
  ice: { name: 'Schneekristall', price: 75, xp: 8 },
  star: { name: 'Sternenfutter', price: 100, xp: 10 },
}
export type Food = keyof typeof foods
export const menu = Object.keys(foods) as Food[]
export const minute = 60_000
export const durationMinutes = 5
type Transformation = { food: Food, expiresAt: number }

export function minutesLeft(effect: Transformation | null, now = Date.now()) {
  return effect ? Math.max(0, Math.ceil((effect.expiresAt - now) / minute)) : 0
}

export const transformations = {
  rainbow: { name: 'Regenbogen', description: 'Regenbogenfarben und Polarlicht' },
  cloud: { name: 'Wolkenbett', description: 'Dein Haustier liegt auf einer Wolke, die es beim Aufwachen sanft durch die Luft trägt' },
  magicBerry: { name: 'Zauberflügel', description: 'Kleine Flügel und Glühwürmchen im Wald' },
  ice: { name: 'Wintertraum', description: 'Winterträume und ein verschneites Ufer' },
  star: { name: 'Sternenspur', description: 'Sternenspur und leuchtende Sternbilder' },
} satisfies Record<Food, { name: string, description: string }>
export const roundSize = 5
export const reward = { correct: [1, 2, 3], topic: 5, practice: 2 }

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
    transformation: null as Transformation | null,
  }
}
export type Pet = ReturnType<typeof newPet>

export function rewardCorrect(pet: Pet, level: Level) {
  pet.coins += reward.correct[level]
}

export function rewardPractice(pet: Pet, level: Level = 0) {
  pet.life.practice++
  rewardCorrect(pet, level)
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

export function feed(pet: Pet, food: Food, now = Date.now()) {
  if (!pet.kind || !pet.inventory[food]) return false
  pet.inventory[food]--
  pet.life.foodXp += foods[food].xp
  pet.transformation = { food, expiresAt: now + durationMinutes * minute }
  return true
}
