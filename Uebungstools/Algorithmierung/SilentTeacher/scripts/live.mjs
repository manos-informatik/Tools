import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'
import { catalog } from '../src/catalog.ts'

// The Pages action reports the repository root, not the exercise directory.
const base = new URL(process.argv[2].replace(/\/?$/, '/'))
const target = new URL('Uebungstools/Algorithmierung/SilentTeacher/', base)
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const expected = process.env.COURSE_SHA256 ?? sha256(await readFile(new URL('../dist/index.html', import.meta.url)))
assert.match(expected, /^[a-f0-9]{64}$/, 'Prüfsumme des Builds fehlt oder ist ungültig.')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(7000)
  // The CDN can lag behind a successful deployment.
  for (let attempt = 0; attempt < 12; attempt++) {
    target.searchParams.set('check', String(Date.now()))
    const response = await page.goto(target.href)
    if (response.ok() && sha256(await response.body()) === expected) break
    if (attempt === 11) throw Error('Der bereitgestellte Build ist noch nicht abrufbar.')
    await pause(5000)
  }
  const problem = page.locator('#exercise pre')
  const first = await problem.innerText()
  const value = await problem.locator('.tok-number').innerText()
  assert.match(first, /int \w+ = \d+;/)
  await page.locator('#answer').fill(value)
  await page.keyboard.press('Enter')
  await page.locator('#feedback.success').waitFor()
  await page.keyboard.press('Enter')
  const second = await problem.innerText()
  assert.notEqual(first, second)
  await page.reload()
  assert.equal(await problem.innerText(), second)
  await page.locator('#teacher').click()
  assert.equal(await page.locator('input[name=topics]').count(), catalog.length)
  assert.deepEqual(errors, [])
  const board = await page.request.get(new URL('Klassentafel/', base).href)
  assert.ok(board.ok(), 'Klassentafel nicht erreichbar')
  console.log('Live-Test bestanden', target.pathname)
} finally {
  await browser.close()
}
