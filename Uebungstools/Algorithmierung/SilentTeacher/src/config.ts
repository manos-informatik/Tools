export const storageKey = 'manos-java-silent-v1'
export const defaults = { required: 3, streak: 2, reviewGap: 6 }
export type Policy = typeof defaults
export const limits = {
  required: [3, 7],
  streak: [2, 6],
  reviewGap: [3, 20],
} as const
export const day = 86_400_000
