import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import type { Progress } from './learning'

// An offline consistency check, not an authentication secret. Keep it synchronous
// so a tab closed immediately after a purchase still has the latest balance.
const prefix = 'SLP2.'
const limit = 2_000_000
type Book = { opening: number, earned: number, spent: number }
const books = new WeakMap<Progress, Book>()

function checksum(data: string) {
  let a = 1, b = 0
  for (let i = 0; i < data.length; i++) {
    a = (a + data.charCodeAt(i)) % 65521
    b = (b + a) % 65521
  }
  return (b * 65536 + a).toString(16).padStart(8, '0')
}

export function pack(p: Progress) {
  const { coins, ...pet } = p.pet
  const book = books.get(p) ?? { opening: coins, earned: 0, spent: 0 }
  const delta = coins - (book.opening + book.earned - book.spent)
  if (delta > 0) book.earned += delta
  else book.spent -= delta
  books.set(p, book)
  const data = strToU8(JSON.stringify({ state: { ...p, pet }, book }))
  if (data.length >= limit) throw Error()
  const bytes = deflateSync(data, { level: 1 })
  let raw = ''
  for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192))
  const body = data.length + '.' + btoa(raw)
  return prefix + checksum(body) + '.' + body
}

export function unpack(raw: string) {
  if (raw.length > limit) throw Error()
  if (!raw.startsWith(prefix)) return { state: JSON.parse(raw) as Progress }
  const [signature, size, base64, extra] = raw.slice(prefix.length).split('.')
  const length = Number(size)
  if (extra !== undefined || !base64 || !Number.isInteger(length) || length < 1 || length >= limit ||
      signature !== checksum(size + '.' + base64)) throw Error()
  const compressed = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
  const bytes = inflateSync(compressed, { out: new Uint8Array(length + 1) })
  if (bytes.length !== length) throw Error()
  const { state, book } = JSON.parse(strFromU8(bytes)) as { state: Progress, book: Book }
  if (Object.hasOwn(state.pet, 'coins') || ![book.opening, book.earned, book.spent, book.opening + book.earned]
    .every(n => Number.isSafeInteger(n) && n >= 0)) throw Error()
  state.pet.coins = book.opening + book.earned - book.spent
  if (state.pet.coins < 0) throw Error()
  return { state, book }
}

export function rememberBook(p: Progress, book?: Book) {
  books.set(p, book ?? { opening: p.pet.coins, earned: 0, spent: 0 })
}
