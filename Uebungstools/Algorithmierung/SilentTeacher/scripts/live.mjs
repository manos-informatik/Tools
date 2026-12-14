import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { setTimeout as pause } from 'node:timers/promises'

// The Pages action reports the repository root, not the exercise directory.
const base = new URL(process.argv[2].replace(/\/?$/, '/'))
const target = new URL('Uebungstools/Algorithmierung/SilentTeacher/', base)
const expected = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8')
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
    if (response.ok() && (await response.text()) === expected) break
    if (attempt === 11) throw Error('Der bereitgestellte Build ist noch nicht abrufbar.')
    await pause(5000)
  }
  const problem = page.locator('#exercise code')
  const first = await problem.innerText()
  const [a, b] = first.split('+').map(Number)
  assert.ok(Number.isInteger(a + b))
  await page.locator('#answer').fill(String(a + b))
  await page.keyboard.press('Enter')
  await page.locator('#feedback.success').waitFor()
  await page.keyboard.press('Enter')
  const second = await problem.innerText()
  assert.notEqual(first, second)
  await page.reload()
  assert.equal(await problem.innerText(), second)
  await page.locator('#teacher').click()
  assert.equal(await page.locator('input[name=topics]').count(), 72)
  assert.deepEqual(errors, [])
  const board = await page.request.get(new URL('Klassentafel/', base).href)
  assert.ok(board.ok(), 'Klassentafel nicht erreichbar')
  console.log('Live-Test bestanden', target.pathname)
} finally {
  await browser.close()
}
