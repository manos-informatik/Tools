import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { storageKey } from '../src/config'
import { materialize, mastered, type Progress } from '../src/learning'
import { catalog } from '../src/catalog'
import { display } from '../src/check'

const saved = async (page: Page): Promise<Progress> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), storageKey)
const enter = (page: Page) => page.keyboard.press('Enter')
const errors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const list: string[] = []
  errors.set(page, list)
  page.on('pageerror', (e) => list.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) list.push(r.url())
  })
})
test.afterEach(({ page }) => expect(errors.get(page)).toEqual([]))

test('Tastatur, Korrektur, Neuladen und Aufstieg', async ({ page }) => {
  await page.goto('./')
  const answer = page.locator('#answer')
  await expect(answer).toBeFocused()
  await enter(page)
  await expect(page.locator('#feedback')).toContainText('Gib')
  await answer.fill('abc')
  await enter(page)
  expect((await saved(page)).turns).toBe(0)
  await answer.fill('999')
  await page.reload()
  await expect(answer).toHaveValue('999')
  await enter(page)
  await expect(page.locator('#feedback.error')).toBeVisible()
  const wrong = await saved(page)
  await expect(page.locator('.correction b')).toHaveText(String(materialize(wrong.current).answer))
  await page.reload()
  await expect(page.locator('#submit')).toBeFocused()
  await enter(page)
  const next = await saved(page)
  expect(next.current.id).toBe('add')
  expect(materialize(next.current).query).not.toBe(materialize(wrong.current).query)
  await page.locator('#hint').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#hint')).toBeFocused()
  for (let i = 0; i < 8; i++) {
    const current = (await saved(page)).current
    if (current.id !== 'add') break
    await answer.fill(display(materialize(current).answer))
    await enter(page)
    await expect(page.locator('#feedback.success')).toBeVisible()
    await enter(page)
  }
  expect((await saved(page)).stats.add.mastered).toBeTruthy()
})
test('Fortschritt erlaubt Themenwechsel mit Tastatur, Überspringen und Nachholen', async ({ page }) => {
  await page.goto('./')
  const progress = page.locator('#progress')
  await page.locator('#answer').fill('13')
  const first = await saved(page)
  await progress.click()
  await page.getByRole('button', { name: 'Thema überspringen' }).click()
  await expect(page.locator('#topic')).toHaveText('Initialisierung')
  expect((await saved(page)).turns).toBe(0)
  await progress.click()
  await page.locator('summary').filter({ hasText: 'Schleifen' }).click()
  await page.locator('.topic-link[data-id=for]').press('Enter')
  await expect(page.locator('#topic')).toHaveText('for-Schleife')
  await expect(page.locator('#answer')).toBeFocused()
  await expect(page.locator('#banner')).toBeHidden()
  await page.locator('#answer').fill(display(materialize((await saved(page)).current).answer))
  await enter(page)
  await enter(page)
  await page.reload()
  expect((await saved(page)).stats.for.right).toBe(1)
  await expect(page.locator('#topic')).toHaveText('for-Schleife')
  await progress.click()
  await expect(page.locator('.topic-link[data-id=count]')).toContainText('Übersprungen')
  await page.locator('#resumeTopics').click()
  await expect(page.locator('#answer')).toHaveValue('13')
  const back = await saved(page)
  expect(back.current).toEqual(first.current)
  expect(back.skipped).toEqual([])
  expect(back.stats.for.right).toBe(1)
})
test('Von der Schule nach Hause und zurück mit zwei getrennten Browserprofilen', async ({ browser, page }) => {
  await page.goto('./')
  for (let i = 0; i < 4; i++) {
    await page.locator('#answer').fill(display(materialize((await saved(page)).current).answer))
    await enter(page)
    await enter(page)
  }
  await page.locator('#answer').fill('4')
  await page.locator('#progress').click()
  await page.locator('summary').filter({ hasText: 'Arrays' }).click()
  await page.locator('.topic-link[data-id=index]').click()
  await page.locator('#answer').fill('17')
  const school = await saved(page)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Speichern', exact: true }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^Java-Lernstand-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.json$/)
  await expect(page.locator('#transferStatus')).toContainText(file.suggestedFilename())

  const home = await browser.newContext({ offline: true, viewport: { width: 360, height: 720 } })
  try {
    const local = await home.newPage()
    local.on('pageerror', (e) => errors.get(page)!.push(e.message))
    await local.goto(pathToFileURL(resolve('dist/Java-Silent-Learning.html')).href)
    const original = await saved(local)
    expect(original.turns).toBe(0)
    async function choose(target: Page, button: string, path: string) {
      const picker = target.waitForEvent('filechooser', { timeout: 5000 })
      await target.locator(button).click()
      await (await picker).setFiles(path)
      await expect(target.locator('#apply')).toBeInViewport()
    }
    const path = await file.path()
    await choose(local, '#loadFile', path)
    await local.locator('#cancel').click()
    expect(await saved(local)).toEqual(original)
    await choose(local, '#loadFile', path)
    await local.locator('#apply').click()
    await expect(local.locator('#transferStatus')).toContainText('Lernstand geladen')
    await local.reload()
    await expect(local.locator('#answer')).toHaveValue('17')
    expect(await saved(local)).toEqual(school)
    await expect(local.locator('#topic')).toHaveText('Indexzugriff')
    expect(school.skipped).toContain('first')

    await local.locator('#answer').fill('999')
    await enter(local)
    const updated = await saved(local)
    const back = local.waitForEvent('download')
    await local.locator('#saveFile').click()
    const newerFile = await (await back).path()
    await choose(local, '#loadFile', path)
    await expect(local.locator('.caution')).toContainText('weniger Aufgaben')
    await local.keyboard.press('Escape')
    expect(await saved(local)).toEqual(updated)
    await page.locator('#progress').click()
    await choose(page, '#import', newerFile)
    await page.locator('#apply').click()
    await expect(page.locator('#feedback.error')).toBeVisible()
    expect(await saved(page)).toEqual(updated)
  } finally {
    await home.close()
  }
})
test('JSON-Rundreise, Zurücksetzen und ungültiger Import', async ({ page }) => {
  await page.goto('./')
  await page.locator('#answer').fill('12')
  await enter(page)
  const before = await saved(page)
  await page.locator('#progress').click()
  const download = page.waitForEvent('download')
  await page.locator('#export').click()
  const file = await (await download).path()
  await page.locator('#reset').click()
  await page.locator('#apply').click()
  expect((await saved(page)).turns).toBe(0)
  await page.locator('#progress').click()
  await page
    .locator('#file')
    .setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await expect(page.locator('#confirm')).toContainText('Ungültige')
  await page.locator('#file').setInputFiles(file)
  await page.locator('#apply').click()
  await page.reload()
  expect(await saved(page)).toEqual(before)
})
test('Lernmodus, Auswahl, Lösungen, Kriterien und isolierte Übung', async ({ page }) => {
  await page.goto('./')
  await page.locator('#answer').fill('17')
  await page.getByRole('button', { name: 'Lernmodus', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Lernmodus', exact: true })).toBeVisible()
  await page.getByText('Lernkriterien', { exact: true }).click()
  await page.locator('#required').fill('5')
  await page.getByText('Übernehmen', { exact: true }).click()
  const normal = await saved(page)
  expect(normal.policy.required).toBe(5)
  await page.locator('#level').selectOption('2')
  await page.locator('[name=topics][value=add]').check()
  await page.locator('[name=topics][value=sub]').check()
  await page.locator('#begin').click()
  await expect(page.locator('#topic')).toHaveText('Addition')
  await page.locator('#skip').click()
  await expect(page.locator('#topic')).toHaveText('Subtraktion')
  await page.locator('#solution').click()
  await expect(page.locator('.example strong')).not.toHaveText('?')
  await page.keyboard.press('Escape')
  await page.locator('#teacher').click()
  await page.getByText('Datentypen', { exact: false }).first().click()
  await page.locator('[data-id=bool]').click()
  await expect(page.locator('#binary button').first()).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#binary button').last()).toHaveAttribute('aria-pressed', 'true')
  await enter(page)
  await enter(page)
  await expect(page.locator('#feedback')).toBeVisible()
  await page.locator('#end').click()
  await expect(page.locator('#answer')).toHaveValue('17')
  expect(await saved(page)).toEqual(normal)
})
test('Doppelklick ohne Netzwerk, Touch und kleine Bildschirme', async ({ browser, page }) => {
  const context = await browser.newContext({
    offline: true,
    hasTouch: true,
    viewport: { width: 360, height: 720 },
  })
  const local = await context.newPage()
  local.on('pageerror', (e) => errors.get(page)!.push(e.message))
  local.on('request', (req) => {
    if (req.url().startsWith('http')) errors.get(page)!.push(req.url())
  })
  await local.goto(pathToFileURL(resolve('dist/Java-Silent-Learning.html')).href)
  await local.locator('#answer').fill('777')
  await local.locator('#submit').tap()
  await expect(local.locator('#feedback.error')).toBeVisible()
  await local.reload()
  await expect(local.locator('#feedback.error')).toBeVisible()
  await local.locator('#submit').tap()
  for (const width of [320, 390, 430, 820, 910, 1440]) {
    await local.setViewportSize({ width, height: 800 })
    for (const id of ['teacher', 'progress', 'hint']) {
      await local.locator('#' + id).tap()
      expect(
        await local.evaluate(
          () =>
            document.documentElement.scrollWidth === document.documentElement.clientWidth &&
            document.querySelector('#content')!.scrollWidth <=
              document.querySelector('#content')!.clientWidth,
        ),
      ).toBe(true)
      await local.locator('#close').tap()
    }
  }
  await context.close()
})
test('Alle Kompetenzen im regulären Browserdurchlauf', async ({ page }) => {
  test.setTimeout(180_000)
  await page.goto('./')
  const seen = new Set<string>()
  for (let i = 0; i < 450; i++) {
    const p = await saved(page)
    if (mastered(p).length === catalog.length) break
    const t = materialize(p.current)
    seen.add(p.current.id)
    if (typeof t.answer === 'boolean') {
      await page
        .locator('#binary button')
        .nth(t.answer ? 0 : 1)
        .press('Enter')
    } else await page.locator('#answer').fill(display(t.answer))
    await enter(page)
    await expect(page.locator('#feedback.success')).toBeVisible()
    await enter(page)
  }
  expect(seen.size).toBe(catalog.length)
  expect(mastered(await saved(page))).toHaveLength(catalog.length)
})
test('Vollbild im unterstützten Browser', async ({ page }) => {
  await page.goto('./')
  test.skip(!(await page.evaluate(() => document.fullscreenEnabled)))
  await page.locator('#fullscreen').click()
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-label', 'Vollbild beenden')
  await page.locator('#fullscreen').click()
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-label', 'Vollbild')
})
