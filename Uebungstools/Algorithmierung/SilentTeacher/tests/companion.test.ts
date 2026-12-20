import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/learning'
import { task } from '../src/model'
import { items, useItem } from '../src/pet-items'
import { recordAnswer } from '../src/rewards'
import { pack, unpack } from '../src/save-format'
import { discover, pages, sceneFor } from '../src/secrets'
import { natural, readSkin } from '../src/skin'
import { readProgress } from '../src/storage'

test('Neue Spielstände erhalten Buchungen, Käufe und Umlaute und erkennen nachträgliche Änderungen', () => {
  const p = start()
  p.pet.kind = 'pig'
  p.pet.name = 'Trüffel'
  pack(p)
  for (let i=0; i<30; i++) recordAnswer(p.pet, 2, task('x', i), true, true)
  const raw = pack(p)
  assert.ok(raw.startsWith('SLP2.') && !raw.includes('coins'))
  assert.equal(unpack(raw).book?.earned, 135)
  const copy = readProgress(raw).state
  assert.equal(copy.pet.name, 'Trüffel')
  assert.ok(useItem(copy.pet, 'ball', 0))
  const after = pack(copy)
  assert.equal(unpack(after).book?.spent, items.ball.price)
  assert.equal(readProgress(after).state.pet.coins, 135 - items.ball.price)
  assert.throws(() => readProgress(after.slice(0,-2) + (after.at(-2) === 'A' ? 'B' : 'A') + after.at(-1)))
  copy.pet.coins = 1_000_000
  assert.throws(() => readProgress(pack(copy)))
})

test('Alte JSON-Dateien können mit einer offenen Serie weitergespielt werden', () => {
  const p = start()
  for (let i=0; i<9; i++) recordAnswer(p.pet, 2, task('x', i), true, true)
  const old = JSON.parse(JSON.stringify(p))
  for (const key of ['discoveries','quiet','styles']) delete old.pet.life[key]
  assert.equal(readProgress(JSON.stringify(old)).warning, '')
  old.pet.coins = 1_000_000
  const { state, warning } = readProgress(JSON.stringify(old))
  assert.match(warning, /Münzstand/)
  assert.equal(state.pet.coins, p.pet.coins)
  recordAnswer(state.pet, 2, task('x', 9), true, true)
  assert.equal(readProgress(pack(state)).state.pet.coins, 45)
})

test('Aussehen wird pro Haustier gespeichert und die Freischaltgrenzen werden geprüft', () => {
  const p = start()
  p.pet.life.styles.pig = { ...natural, eye:1, other:1 }
  p.pet.life.styles.weasel = { ...natural, coat:3, trim:2 }
  assert.deepEqual(readProgress(pack(p)).state.pet.life.styles, p.pet.life.styles)
  for (const [at, setting] of [[5,{pattern:2}],[10,{other:2}],[20,{coat:8}],[30,{trim:9}],
    [50,{coat:11}],[70,{coat:12}]] as const) {
    const chosen = { ...natural, ...setting }
    assert.throws(() => readSkin(chosen, at-1))
    assert.deepEqual(readSkin(chosen, at), chosen)
  }
  assert.throws(() => readSkin({ ...natural, trim:135 }, 70))
})

test('Alle 16 Entdeckungen brauchen die passende Kombination und genau drei richtige Antworten', () => {
  assert.equal(pages.length,16)
  for (const id of pages) {
    const { animal, prop, sky } = sceneFor(id)
    const p = start()
    const {pet} = p
    pet.name = 'Mika'
    pet.kind = animal ?? 'cat'
    if (prop) pet.life.active.push(prop)
    if (sky && sky !== 'lake') pet.life.active.push(sky)
    pet.life.owned = [...pet.life.active]
    pet.hidden = true
    assert.deepEqual(discover(pet),[])
    pet.hidden = false
    for (let n=1;n<=4;n++) {
      assert.equal(discover(pet).includes(id), n === 3, id)
      assert.equal(pet.life.discoveries[id], Math.min(n,3))
    }
    assert.equal(readProgress(pack(p)).state.pet.life.discoveries[id],3)
  }
  const p = start()
  p.pet.kind = 'pig'
  discover(p.pet)
  assert.deepEqual(p.pet.life.discoveries,{})
})
