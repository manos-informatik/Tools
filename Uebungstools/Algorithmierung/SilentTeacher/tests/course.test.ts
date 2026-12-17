import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, concept, course, groups } from '../src/catalog'
import { achievements, awards, toggleAward } from '../src/achievements'
import { day } from '../src/config'
import { check, display } from '../src/check'
import { Params, signature, task, type Level } from '../src/model'
import {
  advance,
  changePlan,
  due,
  freshRound,
  jumpTo,
  nextTopic,
  resumeSkipped,
  mastered,
  materialize,
  start,
  submit,
  type Progress,
} from '../src/learning'
import { deserialize } from '../src/storage'
import { buy, feed, menu, foods, minutesLeft, type Pet } from '../src/pet'
import { useItem, petProgress, stages, trickKeys, tricks, itemKeys, items, slot, wearable, movable } from '../src/pet-items'
import { scores } from '../src/scores'
import { recordAnswer } from '../src/rewards'
import { random } from './random'
import { fitRow } from '../src/meadow'

test('Jede Landschaft hat eine eigene Melodie mit vollständigen Takten', () => {
  const landscapes = ['lake', ...itemKeys.filter(key => slot(key) === 'sky')]
  assert.deepEqual(Object.keys(scores).sort(), landscapes.sort())
  const melodies = new Set<string>()
  for (const score of Object.values(scores)) {
    melodies.add(JSON.stringify(score.phrases))
    for (const chord of score.harmony) assert.equal(chord.length, 5)
    for (const phrase of score.phrases) {
      assert.equal(phrase.length, score.harmony.length)
      for (const bar of phrase) {
        assert.equal(bar.length % 2, 0)
        for (let i = 0; i < bar.length; i += 2) {
          assert.ok(bar[i] >= 0 && bar[i] < score.beats)
          assert.ok(Number.isInteger(bar[i+1]) && bar[i+1] >= 0 && bar[i+1] <= 127)
        }
      }
    }
  }
  assert.equal(melodies.size, landscapes.length)
})

test('Alle Gegenstände und der Schlafplatz passen auch nach dem Ablegen auf derselben Stelle', () => {
  for (const width of [296, 336, 475, 1050]) {
    for (const x of [0, width/2, width]) {
      const row = fitRow([{ x, w: 72, id: 'hut' }, { x, w: 96, id: 'basket' },
        { x, w: 29, id: 'lantern' }, { x, w: 64, id: 'car' },
        { x, w: 42, id: 'plant' }, { x, w: 48, id: 'fire' }], width)
      let end = 0
      for (const piece of row) {
        assert.ok(piece.x - piece.w/2 >= end)
        assert.ok(piece.w >= (piece.id === 'basket' ? 96 : 18))
        end = piece.x + piece.w/2
      }
      assert.ok(end <= width)
    }
  }
})

function practiceHit(pet: Pet, level: Level = 0) {
  recordAnswer(pet, level, task('x', 1 + pet.life.practice % 2), true, true)
}

test('Kurzer Rechenteil und Flussdiagramme zwischen Schleifen und Funktionen', () => {
  const arithmetic = catalog.filter(c => c.group === 'Zahlen & Rechnen')
  assert.deepEqual(arithmetic.map(c => c.id), ['mul', 'divide', 'fraction', 'mod', 'randomBounds'])
  for (const c of arithmetic) assert.match(c.generate(new Params(0, random(80))).code, /int /)
  const first = course.findIndex(c => c.id === 'flowSymbols')
  assert.equal(course[first - 1].group, 'Schleifen')
  assert.deepEqual(course.slice(first, first + 6).map(c => c.id),
    ['flowSymbols', 'flowRoles', 'flowSequence', 'flowBranch', 'flowLoop', 'call'])
  assert.deepEqual(groups.slice(-4), ['Schleifen', 'Flussdiagramme', 'Funktionen', 'Arrays'])
})

test('Entfallene Rechenaufgaben behalten im alten Lernstand ihre Treffer, XP und Freischaltungen', () => {
  const p = start()
  for (const id of ['add', 'sub', 'exact', 'brackets', 'signed', 'order', 'negative', 'signedMod']) {
    p.stats[id] = structuredClone(p.stats.init)
  }
  for (const id of ['add', 'sub', 'mul', 'exact', 'order']) {
    Object.assign(p.stats[id], { interval: 1, right: 3, mastered: true })
    p.turns += 3
  }
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.coins = 40
  p.pet.life.active = ['scarf']
  p.skipped = ['brackets']
  p.paused.brackets = { level: 0, seed: 1, draft: '4' }
  p.current.id = 'negative'
  p.draft = '-2'
  const resumed = deserialize(JSON.stringify(p))
  assert.equal(resumed.current.id, 'init')
  assert.equal(resumed.turns, 15)
  assert.equal(resumed.draft, '')
  assert.deepEqual(resumed.skipped, [])
  assert.deepEqual(resumed.paused, {})
  assert.deepEqual(resumed.pet, p.pet)
  assert.equal(petProgress(resumed).xp, 50)
  assert.ok(petProgress(resumed).known.includes('paw'))
  assert.deepEqual(deserialize(JSON.stringify(resumed)), resumed)
  p.current = { ...p.current, mode: 'foundation', id: 'sub', resume: 'dec' }
  assert.equal(deserialize(JSON.stringify(p)).current.id, 'dec')
})

test('Abhängigkeiten und 1.000 Varianten pro Generator', () => {
  const rng = random(9145),
    seen = new Set<string>()
  for (const c of course) {
    assert.ok(!seen.has(c.id))
    assert.ok(
      c.requires.every((id) => seen.has(id)),
      c.id,
    )
    seen.add(c.id)
    const variants = [new Set(), new Set(), new Set()]
    for (let i = 0; i < 1000; i++) {
      const level = (i % 3) as Level
      const t = c.generate(new Params(level, rng))
      variants[level].add(signature(t))
      assert.ok(t.query && !/undefined|NaN|Infinity|[/%]\s*0(?:\D|$)/.test(signature(t)), signature(t))
      if (typeof t.answer === 'number') assert.ok(Number.isFinite(t.answer) && Math.abs(t.answer) < 150)
      assert.ok(check(t, display(t.answer)).correct)
      assert.ok(!check(t, '').valid)
      assert.ok(!check(t, typeof t.answer === 'boolean' ? String(!t.answer) : '999').correct)
      const next = freshRound(c.id, level, [signature(t)])
      assert.notEqual(signature(t), signature(materialize(next)))
    }
    assert.ok(
      variants.every((s) => s.size >= 4),
      c.id,
    )
  }
  assert.equal(seen.size, catalog.length)
  console.log(seen.size * 1000, 'Aufgaben')
})

test('Eingaben, Text und Kommazahlen', () => {
  const n = task('0', 0)
  for (const v of [' ', '', 'Infinity', '1+2', '0x0', '1e2', '--3']) assert.ok(!check(n, v).valid)
  assert.ok(check(task('n', -1.25), '−1,25').correct)
  assert.ok(check(task('s', '01'), '"01"').correct)
  assert.ok(!check(task('s', '01'), '1').correct)
  assert.ok(!check(task('s', 'Wald'), 'wald').correct)
})

function reply(p: Progress, yes = true, time = 1000 + p.turns) {
  const item = materialize(p.current)
  const answer = yes ? display(item.answer) : typeof item.answer === 'boolean' ? String(!item.answer) : '900'
  const result = submit(p, answer, time)
  assert.equal(result.correct, yes)
  advance(p, time)
}
test('Zwei verschiedene Treffer genügen für ++ und --, dazwischen kommen andere Themen', () => {
  const p = start()
  const path: string[] = []
  while (!p.stats.dec.mastered && p.turns < 80) {
    if (p.current.mode === 'learn') path.push(p.current.id)
    reply(p)
  }
  for (const id of ['inc', 'dec']) {
    const s = p.stats[id]
    assert.ok(s.mastered)
    assert.equal(s.right, 2)
    assert.equal(new Set(s.evidence.map(e => e.result)).size, 2)
    assert.ok(s.evidence.some(e => e.level > 0))
  }
  assert.ok(path.indexOf('dec') > path.lastIndexOf('inc') + 1)
  const custom = start()
  custom.policy.required = 3
  reply(custom)
  reply(custom)
  assert.equal(deserialize(JSON.stringify(custom)).policy.required, 3)
  assert.ok(!custom.stats.init.mastered)
})

test('Division, Modulo und random() verlangen jeweils beide Fälle', () => {
  for (const id of ['fraction', 'mod', 'randomBounds']) {
    for (let i = 0; i < 40; i++) {
      const p = start()
      jumpTo(p, id)
      reply(p)
      assert.equal(p.current.id, id)
      reply(p)
      const s = p.stats[id]
      assert.ok(s.mastered, id)
      assert.deepEqual(new Set(s.evidence.map(e => e.variant)), new Set(concept(id).cases))
      const answers = s.evidence.map(e => Number(e.result))
      if (id === 'fraction') assert.deepEqual(answers.map(Number.isInteger), [true, false])
      if (id === 'mod') assert.ok(answers[0] === 0 && answers[1] > 0)
    }
  }
})

test('Processing fragt nach erreichbaren Grenzen für einen oder zwei Parameter', () => {
  const rng = random(13)
  for (const level of [0, 1, 2] as const) {
    const bounds = new Set()
    for (let i = 0; i < 100; i++) {
      const t = concept('randomBounds').generate(new Params(level, rng))
      const args = t.code.match(/random\(([^)]+)\)/)![1].split(',').map(Number)
      assert.equal(args.length, level ? 2 : 1)
      const high = args.pop()!
      const low = args.pop() ?? 0
      bounds.add(t.randomBound)
      assert.ok(low < high)
      assert.match(t.query, t.randomBound === 'min' ? /kleinste/ : /größte/)
      assert.equal(t.answer, t.randomBound === 'min' ? low : high - 1)
      assert.ok(!check(t, String(high)).correct)
    }
    assert.deepEqual(bounds, new Set(['min', 'max']))
  }
})

test('Alte Lernstände behalten das Rechenabzeichen und eigene Lernkriterien', () => {
  const p = start()
  p.stats.add = structuredClone(p.stats.init)
  delete p.stats.randomBounds
  p.policy.required = 3
  for (const id of ['add', 'mul', 'divide', 'mod']) p.stats[id].interval = 1
  p.displayed = ['numbers']
  p.current = freshRound('mod', 1, [], 'learn', '', t => t.answer === 0)
  p.draft = '1'
  const next = deserialize(JSON.stringify(p))
  assert.equal(next.policy.required, 2)
  assert.equal(next.draft, '')
  assert.ok(!next.stats.randomBounds.mastered)
  assert.deepEqual(next.displayed, ['numbers'])
  assert.deepEqual(deserialize(JSON.stringify(next)), next)
  p.policy.required = 5
  p.checked = true
  p.stats.mod.right = p.stats.mod.streak = p.turns = 1
  const graded = deserialize(JSON.stringify(p))
  assert.equal(graded.policy.required, 5)
  assert.equal(graded.turns, 1)
  assert.ok(!graded.checked)
})

function run(errors: number) {
  const p = start()
  const rng = random()
  let reviews = 0
  while (mastered(p).length < catalog.length && p.turns < 1600) {
    const { id, mode } = p.current
    if (mode === 'review') reviews++
    if (mode === 'learn') assert.ok(concept(id).requires.every((x) => p.stats[x].mastered))
    const wasMastered = p.stats[id].mastered
    const prev = signature(materialize(p.current))
    reply(p, rng() >= errors)
    assert.notEqual(signature(materialize(p.current)), prev)
    if (!wasMastered && p.stats[id].mastered) {
      for (const tag of concept(id).cases)
        assert.ok(
          p.stats[id].evidence.some((e) => e.variant === tag),
          id,
        )
    }
  }
  console.log(`Fehlerquote ${errors}: ${p.turns} Antworten, davon ${reviews} im Wiederholungsmodus`)
  assert.equal(mastered(p).length, catalog.length)
  assert.ok(reviews > 0)
  assert.equal(p.current.mode, 'review')
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  return p
}
test('Perfekter Weg und gelegentliche Fehler', () => {
  const perfect = run(0)
  assert.ok(perfect.turns < 350)
  assert.ok(run(0.14).turns > perfect.turns)
})
test('Gleiche falsche Strategie, Vereinfachung und gezielte Rückkehr', () => {
  const p = start()
  changePlan(p, 0, ['mul'])
  assert.equal(p.current.id, 'mul')
  reply(p)
  const level = p.current.level
  const wrong = () => {
    const v = materialize(p.current).traps.Addition
    if (v === materialize(p.current).answer)
      p.current = freshRound('mul', p.current.level, [signature(materialize(p.current))])
    const t = materialize(p.current)
    if (t.answer === t.traps.Addition) return wrong()
    submit(p, String(t.traps.Addition))
    advance(p)
  }
  wrong()
  assert.equal(p.current.level, Math.max(0, level - 1))
  wrong()
  assert.equal(p.current.mode, 'foundation')
  assert.equal(p.current.id, 'pair')
  reply(p)
  assert.equal(p.current.id, 'mul')
  assert.equal(p.current.level, 0)
  for (let i = 0; i < 35; i++) reply(p, p.current.mode === 'foundation')
  assert.equal(p.stats.mul.mastered, false)
  assert.ok(p.stats.mul.wrong > 20)
  for (let i = 0; i < 12; i++) reply(p)
  assert.ok(p.stats.mul.mastered)
})
test('Zufallsantworten und dauernd true reichen nicht', () => {
  const p = start(),
    rng = random(5)
  for (let i = 0; i < 500; i++) {
    submit(p, String(Math.floor(rng() * 100)))
    advance(p)
  }
  assert.ok(mastered(p).length < 3)
  while (p.current.id !== 'bool') reply(p)
  for (let i = 0; i < 60; i++) {
    if (p.current.id === 'bool') {
      submit(p, 'true')
      advance(p)
    } else reply(p)
  }
  assert.ok(!p.stats.bool.mastered)
})
test('Nach längerer Pause fällige Wiederholung, bei Fehler erneute Sicherung', () => {
  const p = start()
  while (p.turns < 9) reply(p)
  const now = 1000 + day * 40
  assert.ok(due(p, now).length > 0)
  for (let i = 0; i < 10 && p.current.mode !== 'review'; i++) reply(p, true, now)
  assert.equal(p.current.mode, 'review')
  assert.equal(p.current.level, 0)
  const id = p.current.id
  reply(p, false, now)
  assert.ok(!p.stats[id].mastered)
  assert.equal(p.current.id, id)
  for (let i = 0; i < 8; i++) reply(p, true, now)
  assert.ok(p.stats[id].mastered)
})
test('Exportierte Aufgabe, Entwurf, Rückmeldung und falsche Dateien', () => {
  const p = start()
  p.draft = '12'
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  submit(p, '900')
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  for (const wrong of [
    { version: 2 },
    { stats: null },
    { current: { ...p.current, seed: -1 } },
    { turns: 999 },
    { policy: {} },
  ])
    assert.throws(() => deserialize(JSON.stringify({ ...p, ...wrong })))
  assert.throws(() => deserialize('keine JSON-Datei'))
})

test('Themensprung behält Nachweise, zählt neue Antworten und überspringt offene Grundlagen', () => {
  const p = start()
  reply(p)
  p.draft = '3'
  const first = structuredClone(p)
  jumpTo(p, 'for')
  assert.equal(p.current.id, 'for')
  assert.equal(p.draft, '')
  assert.ok(p.skipped.includes('init') && p.skipped.includes('count'))
  assert.deepEqual(p.stats, first.stats)
  assert.equal(p.turns, first.turns)
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  for (let i = 0; i < 3; i++) reply(p, false)
  assert.equal(p.current.id, 'for')
  for (let i = 0; i < 12 && !p.stats.for.mastered; i++) reply(p)
  assert.ok(p.stats.for.mastered)
  assert.equal(p.current.id, 'back')
  assert.equal(p.stats.count.right, 0)
  assert.equal(mastered(p).length, 1)
  resumeSkipped(p)
  assert.deepEqual(p.skipped, [])
  assert.deepEqual(p.current, first.current)
  assert.equal(p.draft, first.draft)
  assert.equal(p.stats.init.right, 1)
  assert.equal(p.stats.for.wrong, 3)
})

test('Einzelnes Überspringen, Zurückspringen und erneutes Öffnen sicherer Themen', () => {
  const p = start()
  const original = p.current
  jumpTo(p, nextTopic(p)!.id)
  assert.deepEqual(p.skipped, ['init'])
  assert.equal(p.current.id, 'use')
  p.draft = '5'
  const second = p.current
  jumpTo(p, 'init')
  assert.deepEqual(p.current, original)
  assert.deepEqual(p.skipped, [])
  for (let i = 0; i < 10 && !p.stats.init.mastered; i++) reply(p)
  assert.deepEqual(p.current, second)
  assert.equal(p.draft, '5')
  const turns = p.turns
  jumpTo(p, 'init')
  assert.equal(p.current.mode, 'review')
  assert.equal(p.turns, turns)
  assert.equal(p.stats.init.mastered, true)
  reply(p)
  assert.deepEqual(p.current, second)
  assert.equal(p.draft, '5')
  assert.equal(p.turns, turns + 1)
})

test('Am Kursende bleiben ausgelassene Themen nachholbar, alte Dateien lesbar', () => {
  const p = start()
  const legacy = JSON.parse(JSON.stringify(p))
  delete legacy.skipped
  delete legacy.paused
  assert.deepEqual(deserialize(JSON.stringify(legacy)), p)
  for (const invalid of [{ skipped: ['init'] }, { skipped: ['fake'] }, { paused: { init: {} } }])
    assert.throws(() => deserialize(JSON.stringify({ ...p, ...invalid })))
  jumpTo(p, course.at(-1)!.id)
  assert.equal(nextTopic(p), undefined)
  for (let i = 0; i < 10 && !mastered(p).length; i++) reply(p)
  assert.equal(p.current.mode, 'review')
  assert.equal(p.skipped.length, course.length - 1)
  assert.equal(mastered(p).length, 1)
  resumeSkipped(p)
  assert.equal(p.current.id, 'init')
  assert.equal(p.skipped.length, 0)
})

test('Schwierigkeit bestimmt den Münzgewinn im Kurs und beim freien Üben', () => {
  for (const level of [0, 1, 2] as const) {
    const p = start()
    p.current.level = level
    reply(p)
    assert.equal(p.pet.coins, 0)
    assert.equal(p.pet.wallet.pending, level + 1)
    recordAnswer(p.pet, level, task('x', 100), true, true)
    assert.equal(p.pet.coins, 2 * (level + 1))
  }
})

test('Münzen nur einmal pro Treffer und erstmaliger Sicherung, auch nach Fehlern', () => {
  const p = start()
  submit(p, '')
  reply(p, false)
  assert.equal(p.pet.coins, 0)
  const answer = display(materialize(p.current).answer)
  submit(p, answer)
  submit(p, answer)
  assert.equal(p.pet.coins, 0)
  assert.equal(p.pet.wallet.pending, 1)
  advance(p)
  let earned = 1
  function secureInitialization() {
    for (let i = 0; i < 10 && !p.stats.init.mastered; i++) {
      earned += 1 + p.current.level
      reply(p)
    }
  }
  secureInitialization()
  assert.ok(p.stats.init.mastered)
  assert.equal(p.pet.coins, earned + 10)
  const { pet, ...legacy } = p
  assert.deepEqual(deserialize(JSON.stringify(legacy)).pet, { ...pet, wallet: start().pet.wallet, coins: p.stats.init.right + 5 })
  assert.equal(p.pet.life.gold, 0)
  jumpTo(p, 'init')
  reply(p, false)
  assert.ok(petProgress(p).known.includes('hello'))
  secureInitialization()
  assert.ok(p.stats.init.mastered)
  assert.equal(p.pet.coins, earned + 10)
  assert.equal(p.pet.life.gold, 1)
  assert.deepEqual(deserialize(JSON.stringify(p)).pet, p.pet)
})

test('Serienbonus und alle Preise, Vorräte und Grenzen beim Füttern', () => {
  const p = start()
  const pet = p.pet
  pet.kind = 'fox'
  pet.name = 'Flocke'
  assert.equal(buy(pet, 'rainbow'), false)
  for (let i = 1; i <= 130; i++) {
    practiceHit(pet)
    assert.equal(pet.coins, 2 * Math.floor(i / 2) + Math.floor(i / 5) * 5 + Math.floor(i / 10) * 5)
    assert.equal(pet.wallet.run, i % 10)
  }
  assert.equal(p.turns, 0)
  assert.deepEqual(menu, ['rainbow', 'cloud', 'magicBerry', 'ice', 'star'])
  assert.deepEqual(menu.map((key) => foods[key].price), [30, 40, 60, 75, 100])
  assert.deepEqual(menu.map((key) => foods[key].xp), [3, 4, 6, 8, 10])
  for (const key of menu) {
    assert.equal(feed(pet, key), false)
    assert.equal(buy(pet, key), true)
    assert.equal(pet.inventory[key], 1)
    assert.deepEqual(deserialize(JSON.stringify(p)).pet, pet)
    assert.equal(feed(pet, key), true)
    assert.equal(feed(pet, key), false)
  }
  assert.equal(pet.coins, 20)
  assert.equal(buy(pet, 'star'), false)
  assert.equal(pet.coins, 20)
})

test('Jede Verwandlung hält fünf Minuten, unabhängig von Kurs und Übung', () => {
  const now = Date.now()
  for (const food of menu) {
    const p = start()
    const { pet } = p
    pet.kind = 'cat'
    pet.name = 'Momo'
    pet.inventory[food] = 1
    assert.ok(feed(pet, food, now))
    submit(p, '')
    reply(p, false)
    assert.deepEqual(pet.transformation, { food, expiresAt: now + 300_000 })
    const answer = display(materialize(p.current).answer)
    submit(p, answer)
    submit(p, answer)
    advance(p)
    for (let i = 0; i < 20; i++) practiceHit(pet)
    assert.equal(minutesLeft(pet.transformation, now + 59_999), 5)
    assert.equal(minutesLeft(pet.transformation, now + 60_000), 4)
    const raw = JSON.stringify(p)
    const loaded = deserialize(raw, now + 299_999)
    assert.deepEqual(loaded.pet.transformation, { food, expiresAt: now + 300_000 })
    assert.equal(minutesLeft(loaded.pet.transformation, now + 299_999), 1)
    assert.equal(minutesLeft(loaded.pet.transformation, now + 300_000), 0)
    const expired = deserialize(raw, now + 300_000)
    assert.equal(expired.pet.transformation, null)
    assert.equal(expired.pet.life.foodXp, foods[food].xp)
  }
})

test('Entferntes Futter wird einmal zum alten Preis gutgeschrieben', () => {
  const p = start()
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.coins = 7
  p.pet.inventory.rainbow = 2
  const now = Date.now()
  p.pet.transformation = { food: 'ice', expiresAt: now + 90_000 }
  const inventory = { ...p.pet.inventory, apple: 3, carrot: 2, snack: 1, feast: 1 }
  const restored = deserialize(JSON.stringify({ ...p, pet: { ...p.pet, inventory } }), now)
  assert.deepEqual(restored, { ...p, pet: { ...p.pet, coins: 117 } })
  assert.deepEqual(deserialize(JSON.stringify(restored)), restored)
})

test('Zauberfutter wechselt nur bei erfolgreichem Füttern, alte Vorräte bleiben erhalten', () => {
  const p = start()
  const { pet } = p
  pet.kind = 'fox'
  pet.name = 'Flocke'
  pet.inventory.star = 2
  const old = JSON.parse(JSON.stringify(p))
  delete old.pet.transformation
  delete old.pet.life.foodXp
  for (const key of ['rainbow', 'cloud', 'magicBerry', 'ice']) delete old.pet.inventory[key]
  assert.deepEqual(deserialize(JSON.stringify(old)), p)
  const now = Date.now()
  old.pet.inventory = pet.inventory
  old.pet.transformation = { food: 'ice', left: 3 }
  assert.deepEqual(deserialize(JSON.stringify(old), now).pet.transformation, { food: 'ice', expiresAt: now + 90_000 })
  feed(pet, 'star', now)
  practiceHit(pet)
  assert.equal(feed(pet, 'ice'), false)
  assert.deepEqual(pet.transformation, { food: 'star', expiresAt: now + 300_000 })
  pet.inventory.ice = 1
  feed(pet, 'ice', now + 180_000)
  assert.deepEqual(pet.transformation, { food: 'ice', expiresAt: now + 480_000 })
  assert.equal(pet.life.foodXp, 18)
  for (const transformation of [
    { food: 'apple', left: 1 }, { food: 'ice', left: 11 }, { food: 'cloud', left: 0 },
    { food: 'star', left: 2.5 }, { food: 'constructor', left: 5 }, {},
    { food: 'star', expiresAt: -1 }, { food: 'star', expiresAt: '2026' },
    { food: 'star', expiresAt: now, left: 1 },
  ]) assert.throws(() => deserialize(JSON.stringify({ ...p, pet: { ...pet, transformation } })))
})

test('XP für Futter helfen beim Aufstieg und lassen fachliche Freischaltungen unverändert', () => {
  const p = start()
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.coins = 100
  for (const c of catalog.slice(1, 5)) p.stats[c.id].interval = 1
  assert.ok(buy(p.pet, 'star'))
  assert.equal(petProgress(p).xp, 40)
  assert.equal(petProgress(p).stage, 0)
  assert.ok(feed(p.pet, 'star'))
  assert.equal(feed(p.pet, 'star'), false)
  const loaded = deserialize(JSON.stringify(p))
  const { xp, stage, learned, known } = petProgress(loaded)
  assert.equal(xp, 50)
  assert.equal(stage, 1)
  assert.equal(learned, 4)
  assert.equal(known.includes('hello'), false)
  assert.equal(useItem(loaded.pet, 'scarf', learned), false)
  assert.ok(achievements(loaded).every(a => !a.earned))
  loaded.pet.life.foodXp = -1
  assert.throws(() => deserialize(JSON.stringify(loaded)))
})

test('Ohne Futter bleiben die bisherigen Entwicklungsstufen und Tricks erhalten', () => {
  const p = start()
  p.pet.coins = 1_000_000
  for (const key of trickKeys) assert.ok(tricks[key].ids.length, key)
  assert.deepEqual(petProgress(p).known, [])
  assert.equal(useItem(p.pet, 'scarf', 0), false)
  for (let n = 0; n <= catalog.length; n++) {
    if (n) p.stats[catalog[n - 1].id].interval = 1
    const { learned, stage, known } = petProgress(p)
    assert.equal(learned, n)
    assert.equal(stage, [5, 15, 30, 50, 70].filter(at => n >= at).length)
    assert.ok(stages[stage])
    assert.equal(known.includes('finale'), n === catalog.length)
    assert.equal(known.includes('route'), n > catalog.findIndex(c => c.id === 'flowLoop'))
    if (n === 5) assert.equal(useItem(p.pet, 'scarf', learned), true)
  }
  assert.deepEqual(petProgress(p).known, trickKeys)
  assert.equal(p.pet.coins, 1_000_000)
  assert.deepEqual(deserialize(JSON.stringify(p)).pet, p.pet)
})

test('Symbolaufgaben verlangen fünf Elemente und übernehmen ältere Antworten', () => {
  for (const id of ['flowSymbols', 'flowRoles']) {
    const c = concept(id)
    assert.equal(c.cases.length, 5)
    const rng = random(579)
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const t = c.generate(new Params((i % 3) as Level, rng))
      assert.equal(t.flow?.choices.length, 5)
      assert.ok(t.flow?.choices.includes(String(t.answer)))
      assert.ok(!t.flow?.alt.includes('zurückführender Pfeil'))
      seen.add(t.variant)
    }
    assert.deepEqual(seen, new Set(c.cases))
  }
  const p = start()
  p.current = { ...p.current, id: 'flowRoles', seed: 0 }
  submit(p, 'Variablenwert verändern')
  assert.equal(p.stats.flowRoles.streak, 1)
  p.draft = 'Wert verändern'
  p.stats.flowRoles.evidence[0].result = p.draft
  const restored = deserialize(JSON.stringify(p))
  assert.equal(restored.draft, 'Variablenwert verändern')
  assert.equal(restored.stats.flowRoles.evidence[0].result, restored.draft)

  p.draft = 'Zurück zur Prüfung'
  const s = p.stats.flowRoles
  s.recent[0] = '\n\nWelche Aufgabe hat dieses Element?\nnach oben zurückführender Pfeil'
  Object.assign(s.evidence[0], { variant: 'Wiederholung', result: p.draft, key: s.recent[0] })
  const next = deserialize(JSON.stringify(p))
  assert.equal(next.checked, false)
  assert.equal(next.stats.flowRoles.right, 1)
  assert.equal(next.stats.flowRoles.evidence.length, 0)
  assert.deepEqual(next.pet, p.pet)
})

test('Lernstände vor den Flussdiagrammen behalten das Finale und erhalten leere neue Themen', () => {
  const p = start()
  for (const c of catalog) {
    if (c.group === 'Flussdiagramme') delete p.stats[c.id]
    else p.stats[c.id].interval = 1
  }
  const loaded = deserialize(JSON.stringify(p))
  assert.equal(loaded.stats.flowSymbols.interval, 0)
  assert.ok(petProgress(loaded).known.includes('finale'))
  assert.ok(!petProgress(loaded).known.includes('route'))
})

test('Pro abgeschlossenem Abschnitt gibt es genau ein dauerhaftes Abzeichen', () => {
  const p = start()
  assert.deepEqual(awards.map(a => a.section), groups)
  assert.equal(awards.length, 10)
  p.pet.coins = 1_000_000
  for (let i = 0; i < 120; i++) practiceHit(p.pet)
  assert.ok(achievements(p).every(a => !a.earned))
  assert.ok(menu.every(key => p.pet.inventory[key] === 0))
  for (const { key, topics } of awards) {
    for (const c of topics.slice(0, -1)) p.stats[c.id].interval = 1
    toggleAward(p, key)
    assert.ok(!p.displayed.includes(key))
    const last = p.stats[topics.at(-1)!.id]
    last.interval = 1
    last.mastered = true
    toggleAward(p, key)
    assert.ok(p.displayed.includes(key))
    last.mastered = false
    assert.ok(achievements(p).find(a => a.key === key)!.earned)
  }
  assert.deepEqual(p.displayed, awards.map(a => a.key))
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  toggleAward(p, 'loops')
  assert.ok(!p.displayed.includes('loops'))
  assert.ok(achievements(p).every(a => a.earned))
  for (const displayed of [['arrays', 'arrays'], ['unknown'], 'loops', null])
    assert.throws(() => deserialize(JSON.stringify({ ...p, displayed })))
  assert.throws(() => deserialize(JSON.stringify({ ...start(), displayed: ['numbers'] })))
})

test('Frühere Lernstände behalten Kurserfolge, Vorräte und Ausstattung', () => {
  const p = start()
  for (const c of catalog.filter(c => c.group === 'Arrays')) p.stats[c.id].interval = 1
  for (let i = 0; i < 16; i++) practiceHit(p.pet)
  p.pet.inventory.rainbow = 1
  // This save predates the price increase. Keep the original purchase and balance.
  p.pet.coins -= 30
  p.pet.life.owned.push('ball')
  p.pet.life.active.push('ball')
  const { displayed, ...old } = structuredClone(p)
  Object.assign(old.pet.life, { opened: 2, finds: { ruby: 1 } })
  const migrated = deserialize(JSON.stringify(old))
  assert.deepEqual(migrated, p)
  assert.deepEqual(achievements(migrated).filter(a => a.earned).map(a => a.key), ['arrays'])
  const { life, ...olderPet } = p.pet
  const older = deserialize(JSON.stringify({ ...old, pet: olderPet }))
  assert.equal(petProgress(older).hits, 0)
  assert.equal(older.pet.coins, p.pet.coins)
})

test('Käufliches Zubehör und Gegenstände kosten jeweils 50 bis 300 Münzen', () => {
  for (const category of [wearable, movable]) {
    const prices = itemKeys.filter(category).filter(key => !('at' in items[key])).map(key => items[key].price)
    assert.equal(Math.min(...prices), 50)
    assert.equal(Math.max(...prices), 300)
  }
})

test('Der Spielball kostet 50 Münzen und bleibt nach dem Laden kostenlos aufstellbar', () => {
  const p = start()
  p.pet.coins = 49
  assert.equal(useItem(p.pet, 'ball', 0), false)
  assert.equal(p.pet.coins, 49)
  p.pet.coins++
  assert.ok(useItem(p.pet, 'ball', 0))
  assert.equal(p.pet.coins, 0)
  assert.ok(useItem(p.pet, 'ball', 0))
  const saved = deserialize(JSON.stringify(p))
  assert.ok(useItem(saved.pet, 'ball', 0))
  assert.deepEqual(saved.pet.life.active, ['ball'])
  assert.equal(saved.pet.coins, 0)
})

test('Zubehör und Einrichtung kosten nur beim ersten Kauf und belegen je einen Platz', () => {
  const p = start()
  const equip = (key: Parameters<typeof useItem>[1]) => useItem(p.pet, key, 0)
  assert.equal(equip('crown'), false)
  p.pet.coins = 500
  for (const key of ['bow', 'basket', 'cap', 'shades', 'pillow'] as const) assert.ok(equip(key))
  assert.deepEqual(p.pet.life.active, ['cap', 'shades', 'pillow'])
  assert.ok(equip('bow'))
  assert.ok(equip('pillow'))
  assert.deepEqual(p.pet.life.active, ['shades', 'bow'])
  assert.equal(p.pet.coins, 70)
  assert.deepEqual(deserialize(JSON.stringify(p)).pet, p.pet)
})

test('Ungültige Haustierdaten nicht übernehmen', () => {
  const p = start()
  for (const invalid of [
    { kind: 'constructor', name: 'Test' }, { kind: 'cat', name: ' ' }, { name: 'a'.repeat(21) },
    { coins: -5 }, { coins: 5.2 }, { hidden: 'false' }, { practiceHits: 5 },
    { inventory: { ...p.pet.inventory, apple: -1 } }, { inventory: { ...p.pet.inventory, ice: -1 } },
    { inventory: { ...p.pet.inventory, feast: Number.MAX_SAFE_INTEGER } }, { inventory: {} },
  ]) assert.throws(() => deserialize(JSON.stringify({ ...p, pet: { ...p.pet, ...invalid } })))
  for (const invalid of [
    { practice: -1 }, { spots: { hut: 55 } }, { gold: 1 },
    { active: ['cap'] }, { active: ['scarf'] }, { owned: ['scarf'] }, { owned: ['unknown'] },
    { owned: ['bow', 'cap'], active: ['bow', 'cap'] }, { owned: ['cap', 'cap'] },
  ]) {
    const life = { ...p.pet.life, ...invalid }
    assert.throws(() => deserialize(JSON.stringify({ ...p, pet: { ...p.pet, life } })))
  }
})

test('Zufall mischt den vollständigen Kurs ohne Wiederholung und hält jede gewählte Stufe', () => {
  for (const level of [0, 1, 2] as const) {
    let p = start()
    p.draft = '19'
    changePlan(p, level, [], 1000, true)
    let previous = 'init'
    for (let cycle = 0; cycle < 2; cycle++) {
      const seen = new Set<string>()
      for (let step = 0; step < catalog.length; step++) {
        const { id } = p.current
        assert.notEqual(id, previous)
        assert.equal(p.current.level, level)
        assert.ok(!seen.has(id))
        seen.add(id)
        previous = id
        if (step % 11 === 0 || step === catalog.length - 1) {
          const restored = deserialize(JSON.stringify(p))
          assert.deepEqual(restored, p)
          p = restored
        }
        reply(p, step % 13 !== 0)
      }
      assert.equal(seen.size, catalog.length)
    }
    changePlan(p, 0, ['init'])
    assert.equal(p.draft, '19')
    assert.equal(p.plan.shuffle, undefined)
    assert.equal(p.turns, catalog.length * 2)
  }
})

test('Zufall speichert nur eindeutige und gültige Themen', () => {
  const p = start()
  changePlan(p, 1, [], 1000, true)
  for (const shuffle of [['fake'], ['if', 'if'], [p.current.id], 'for']) {
    assert.throws(() => deserialize(JSON.stringify({ ...p, plan: { ...p.plan, shuffle } })))
  }
})

test('Drei Einstiege und schneller Weg bis zur ersten Verzweigung', () => {
  for (const [level, first, limit] of [[0, 'init', 26], [1, 'pair', 20], [2, 'if', 1]] as const) {
    const p = start()
    changePlan(p, level, [])
    assert.equal(p.current.id, first)
    assert.equal(p.current.level, level)
    while (p.current.id !== 'if' && p.turns < limit) reply(p)
    assert.equal(p.current.id, 'if')
    assert.ok(p.turns < limit)
    assert.deepEqual(deserialize(JSON.stringify(p)), p)
  }
})

test('Kombiaufgaben sichern mehrere Teilfähigkeiten und zählen jede Antwort nur einmal', () => {
  const p = start()
  changePlan(p, 1, [])
  reply(p)
  assert.ok(p.current.mix)
  assert.equal(mastered(p).length, 0)
  reply(p)
  assert.equal(p.turns, 2)
  assert.equal(mastered(p).length, 6)
  assert.equal(p.stats.init.right, 0)
  assert.ok(p.stats.init.mixed)
  assert.equal(p.pet.coins, 14)
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  jumpTo(p, 'init')
  reply(p, false)
  assert.ok(!p.stats.init.mixed && !p.stats.init.mastered)
  assert.equal(p.current.id, 'init')
  const q = start()
  changePlan(q, 1, [])
  reply(q, false)
  assert.equal(q.current.level, 0)
  assert.ok(!q.current.mix)
  assert.deepEqual(deserialize(JSON.stringify(q)), q)
})

test('Schwerpunkte werden gezielt wiederholt und passen sich der Leistung an', () => {
  const p = start()
  p.draft = '3'
  const original = p.current
  changePlan(p, 1, ['for', 'sum'])
  assert.equal(p.current.id, 'for')
  reply(p)
  reply(p)
  assert.equal(p.current.id, 'sum')
  for (let i = 0; i < 10; i++) {
    assert.ok(p.plan.focus.includes(p.current.id))
    reply(p)
  }
  assert.equal(p.current.level, 2)
  reply(p, false)
  assert.equal(p.current.level, 1)
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  changePlan(p, 0, [])
  assert.deepEqual(p.current, original)
  assert.equal(p.draft, '3')
  for (const plan of [{ level: 1, focus: ['unbekannt'], streak: 0 }, { ...p.plan, level: 3 }])
    assert.throws(() => deserialize(JSON.stringify({ ...p, plan })))
})

test('Ständig 7 bringt weder den Kursabschluss eines Themas noch Münzen im freien Üben', () => {
  const p = start()
  changePlan(p, 1, ['use'])
  for (let i = 0; i < 500; i++) {
    submit(p, '7')
    advance(p)
    recordAnswer(p.pet, 2, task('x', 7), true, true)
  }
  assert.equal(p.pet.coins, 0)
  assert.equal(mastered(p).length, 0)
  assert.equal(p.pet.wallet.result, '7')
  const q = deserialize(JSON.stringify(p))
  recordAnswer(q.pet, 1, task('x', 7), true, true)
  assert.equal(q.pet.coins, 0)
  recordAnswer(q.pet, 1, task('x', 8), true, true)
  assert.equal(q.pet.coins, p.pet.wallet.pending + 2)
  assert.equal(q.pet.wallet.pending, 0)
})

test('Überspringen im Schwerpunkt lässt die übrigen Kursbereiche offen', () => {
  const p = start()
  changePlan(p, 0, ['for', 'sum'])
  assert.equal(nextTopic(p)?.id, 'sum')
  jumpTo(p, 'sum')
  assert.deepEqual(p.skipped, ['for'])
  for (let i = 0; i < 5; i++) {
    reply(p)
    assert.equal(p.current.id, 'sum')
  }
  assert.deepEqual(deserialize(JSON.stringify(p)), p)
  jumpTo(p, 'init')
  assert.deepEqual(p.plan.focus, [])
  resumeSkipped(p)
  assert.deepEqual(p.skipped, [])
})

test('Alte Addition aus Wiederholung und Themenauswahl entfernen, Guthaben und Nachweise behalten', () => {
  const p = start()
  p.stats.add = { ...structuredClone(p.stats.init), interval: 1, right: 2, streak: 2, mastered: true }
  p.turns = 2
  p.pet.coins = 47
  p.current = { ...p.current, id: 'add', mode: 'review' }
  p.draft = '18'
  p.checked = true
  p.plan.focus = ['add', 'not']
  const restored = deserialize(JSON.stringify(p))
  assert.equal(restored.current.id, 'not')
  assert.deepEqual(restored.plan.focus, ['not'])
  assert.equal(restored.draft, '')
  assert.ok(!restored.checked)
  assert.equal(restored.turns, 2)
  assert.equal(restored.pet.coins, 47)
  assert.equal(restored.stats.add.right, 2)
  assert.ok(petProgress(restored).known.includes('hello'))
  assert.ok(!due(restored, Date.now()).some(c => c.id === 'add'))
  p.plan.focus = ['add']
  const beginner = deserialize(JSON.stringify(p))
  assert.equal(beginner.current.id, 'init')
  assert.deepEqual(beginner.plan.focus, [])
  assert.deepEqual(deserialize(JSON.stringify(beginner)), beginner)
})

test('Wahrheitswerte und Negation wechseln die Aufgabenform und brauchen beide Ergebnisse', () => {
  const shape = (key: string) => key.replace(/[a-zA-Z]+/g, '_')
  for (const id of ['bool', 'not']) {
    for (const level of [0, 1, 2] as const) {
      for (let i = 0; i < 30; i++) {
        const p = start()
        changePlan(p, level, [id, 'and'])
        const first = materialize(p.current)
        reply(p)
        const second = materialize(p.current)
        assert.equal(p.current.id, id)
        assert.notEqual(shape(signature(first)), shape(signature(second)))
        assert.notEqual(first.answer, second.answer)
        reply(p)
        assert.ok(p.stats[id].mastered)
        assert.equal(p.current.id, 'and')
        for (let j = 0; j < 4; j++) reply(p)
        assert.equal(new Set(p.stats.and.evidence.map(e => e.variant)).size, 4)
      }
    }
  }
})
