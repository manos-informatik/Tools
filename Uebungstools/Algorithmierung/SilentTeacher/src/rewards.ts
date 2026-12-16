import type { Level, Task } from './model'
import type { Pet } from './pet'

export const reward = { correct: [1, 2, 3], topic: 10 }
export function wallet() {
  return { pending: 0, result: '', run: 0 }
}

// Compare canonical solutions, never spellings such as 7, 07 and 7.0.
export function different(pet: Pet, task: Task) {
  return String(task.answer) !== pet.wallet.result
}

export function recordAnswer(pet: Pet, level: Level, task: Task, correct: boolean, practice = false) {
  const w = pet.wallet
  if (!correct) {
    w.run = 0
    return
  }
  if (practice) pet.life.practice++
  if (!w.pending) {
    w.result = String(task.answer)
    w.pending = reward.correct[level]
  } else if (different(pet, task)) {
    pet.coins += w.pending + reward.correct[level]
    w.result = ''
    w.pending = 0
  } else {
    // A repeat may be correct, but it cannot extend a paid series.
    return
  }
  w.run++
  if (w.run === 5) pet.coins += 5
  if (w.run === 10) {
    pet.coins += 10
    w.run = 0
  }
}
