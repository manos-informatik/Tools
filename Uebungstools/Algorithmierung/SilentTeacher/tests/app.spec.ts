import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { unpack } from '../src/save-format'
import { storageKey } from '../src/config'
import { materialize, mastered, type Progress } from '../src/learning'
import { catalog, groups } from '../src/catalog'
import { display } from '../src/check'
import { animals, foods, menu as foodKeys, type Animal } from '../src/pet'
import { trickKeys, tricks } from '../src/pet-items'
import { activities, pastimes } from '../src/pet-motion'

const saved = async (page: Page): Promise<Progress> =>
  unpack(await page.evaluate((key) => localStorage.getItem(key)!, storageKey)).state
const enter = (page: Page) => page.keyboard.press('Enter')
const scenery = (page: Page, selector = '#scene') => page.locator(selector).evaluate((c: HTMLCanvasElement) => {
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  return data.reduce((hash, value) => Math.imul(hash ^ value, 16777619), 2166136261)
})
async function solve(page: Page, task: ReturnType<typeof materialize>) {
  if (typeof task.answer === 'boolean') {
    await page.locator('#binary button').nth(task.answer ? 0 : 1).press('Enter')
  } else if (task.flow) {
    await page.locator('#binary button').nth(task.flow.choices.indexOf(String(task.answer))).press('Enter')
  } else {
    await page.locator('#answer').fill(display(task.answer))
    await enter(page)
  }
}
async function saveForFood(page: Page, price: number) {
  for (let i = 0; i < price; i++) {
    const p = await saved(page)
    if (p.pet.coins >= price) return
    await solve(page, materialize(p.current))
    await enter(page)
  }
}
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

test('Schwein und Wiesel behalten nach Wechsel und Neustart ihr eigenes Aussehen', async ({ page }) => {
  await page.goto('./')
  await page.locator('#petMenu').click()
  for (const [kind, coat, eye] of [['pig',3,1],['weasel',5,4]] as const) {
    await page.locator('[data-animal='+kind+']').click()
    await page.locator('#adopt .primary').click()
    await page.locator('#petMenu').click()
    await page.locator('[data-section=gear]').click()
    await page.locator('#appearance').click()
    const before = await scenery(page,'#model')
    await page.locator('[data-style=pattern][data-option="1"]').click()
    expect(await scenery(page,'#model')).not.toBe(before)
    await page.locator('#natural').click()
    expect(await scenery(page,'#model')).toBe(before)
    await page.locator('[data-style=coat][data-option="'+coat+'"]').click()
    expect(await scenery(page,'#model')).not.toBe(before)
    await page.locator('[data-style=eye][data-option="'+eye+'"]').click()
    await expect(page.locator('[data-style=pattern][data-option="2"]')).toBeDisabled()
    await page.locator('#keepStyle').click()
    if (kind === 'pig') await page.locator('#editPet').click()
  }
  await page.reload()
  const {kind, life} = (await saved(page)).pet
  expect(kind).toBe('weasel')
  expect(life.styles.pig).toMatchObject({coat:3,eye:1,other:1})
  expect(life.styles.weasel).toMatchObject({coat:5,eye:4,other:4})
})

test('Beschädigte Datei ersetzt keinen Lernstand und die alte JSON-Vorschau erklärt die Münzgrenze', async ({ page }) => {
  await page.goto('./')
  await solve(page, materialize((await saved(page)).current))
  const raw = await page.evaluate(key=>localStorage.getItem(key)!,storageKey)
  const load = (name:string, data:string) => page.locator('#file').setInputFiles({
    name, mimeType:'application/octet-stream', buffer:Buffer.from(data),
  })
  await load('Test.slprogress',raw.slice(0,-12))
  await expect(page.locator('#confirm')).toContainText('Ungültige Datei')
  expect(await page.evaluate(key=>localStorage.getItem(key),storageKey)).toBe(raw)
  const old = await saved(page)
  old.pet.coins = 1_000_000
  await load('Test.json',JSON.stringify(old))
  await expect(page.locator('#confirm .caution')).toContainText('Münzstand')
  await page.locator('#apply').click()
  await page.reload()
  const current = await saved(page)
  expect(current.pet.coins).toBeLessThan(4)
  expect(current.turns).toBe(1)
})

test('Entdeckerbuch zählt richtige Lösungen und spielt die freigeschaltete Szene ab', async ({ page }) => {
  await page.goto('./')
  await page.locator('#petMenu').click()
  await page.locator('[data-animal=cat]').click()
  await page.locator('#adopt .primary').click()
  for (let i=0;i<3;i++) {
    await solve(page,materialize((await saved(page)).current))
    if (i<2) await enter(page)
  }
  await expect(page.locator('#feedback')).toContainText('Petri Heil')
  await page.reload()
  await page.locator('#petMenu').click()
  await page.locator('[data-section=awards]').click()
  await page.locator('#book').click()
  await expect(page.locator('#story-gravity')).toBeDisabled()
  await page.locator('#story-fishing').click()
  await expect(page.locator('#actName')).toHaveText('Petri Heil')
})

test('Bewegte Landschaft und Lagerfeuer lassen sich gemeinsam dauerhaft beruhigen', async ({ page }) => {
  await page.setViewportSize({width:1280,height:800})
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'pig'
  p.pet.name = 'Rosi'
  p.pet.life.owned = ['fire']
  p.pet.life.active = ['fire']
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const fire = page.locator('#place-fire svg').first()
  await expect(fire).toHaveCSS('animation-name','embers')
  const first = await scenery(page)
  await page.clock.fastForward(8000)
  expect(await scenery(page)).not.toBe(first)
  await page.locator('#progress').click()
  await page.locator('#quiet').check()
  await page.reload()
  await expect(fire).toHaveCSS('animation-name','none')
  const still = await scenery(page)
  await page.clock.fastForward(8000)
  expect(await scenery(page)).toBe(still)
})

test('Musik startet nur auf Wunsch und lässt sich wieder ausschalten', async ({ page }) => {
  await page.goto('./')
  const music = page.locator('#music')
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await music.click()
  await expect(music).toHaveAttribute('aria-pressed', 'true')
  await music.click()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await music.click()
  await page.reload()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
})

test('Jede Landschaft hat eigene Musik, Stummschaltung und gespeicherte Auswahl bleiben erhalten', async ({ page }) => {
  await page.goto('./')
  const music = page.locator('#music')
  await expect(music).toHaveAttribute('title', 'Musik einschalten · Am stillen See')
  await fundTestAccount(page)
  await page.locator('#petMenu').click()
  await expect(page.locator('#later')).toHaveText('Ohne Haustier')
  await expect(page.locator('.animals')).toHaveAccessibleName('Haustier auswählen')
  await page.locator('#adopt .primary').click()
  const landscapes = async () => {
    await page.locator('#petMenu').click()
    await page.locator('[data-section=home]').click()
    await page.locator('#landscapes').click()
  }
  await landscapes()
  await page.locator('#item-coast').click()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await expect(music).toHaveAttribute('title', 'Musik einschalten · Unter Palmen')
  await page.keyboard.press('Escape')
  await music.click()
  await landscapes()
  for (const [id, title] of [
    ['orbit', 'Schwerelos'], ['city', 'Letzte Stadtbahn'], ['snow', 'Licht über dem Eis'],
    ['dusk', 'Blätterwalzer'], ['dusk', 'Am stillen See'], ['coast', 'Unter Palmen'],
  ]) {
    await page.locator('#item-' + id).click()
    await expect(music).toHaveAttribute('title', 'Musik ausschalten · ' + title)
    await expect(music).toHaveAttribute('aria-pressed', 'true')
  }
  await page.locator('#hidePet').click()
  await expect(music).toHaveAttribute('title', 'Musik ausschalten · Am stillen See')
  await page.locator('#petMenu').click()
  await expect(music).toHaveAttribute('title', 'Musik ausschalten · Unter Palmen')
  await music.click()
  await page.reload()
  await expect(music).toHaveAttribute('aria-pressed', 'false')
  await expect(music).toHaveAttribute('title', 'Musik einschalten · Unter Palmen')
})

test('Nur eine falsch beantwortete Aufgabe bietet einen fertigen Hilfsprompt an', async ({ page }) => {
  await page.goto('./')
  const actions = page.locator('#promptActions')
  await expect(actions).toBeHidden()
  await page.locator('#answer').fill('abc')
  await enter(page)
  await expect(actions).toBeHidden()
  await page.locator('#answer').fill('999')
  await enter(page)
  await page.reload()
  await expect(actions).toBeVisible()
  const before = await saved(page)
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    configurable: true, value: { async writeText(value: string) { document.body.dataset.copied = value } },
  }))
  await page.getByRole('button', { name: 'Hilfsprompt für KI-Hilfe kopieren', exact: true }).click()
  await expect(page.locator('#promptStatus')).toContainText('Kopiert')
  await expect(page.locator('#taskPrompt')).toBeHidden()
  const text = await page.locator('#taskPrompt').inputValue()
  expect(text).toContain(materialize(before.current).query)
  expect(text).toMatch(/Mein Versuch „999“ wurde als falsch markiert\.$/)
  expect(await page.locator('body').getAttribute('data-copied')).toBe(text)
  expect(await saved(page)).toEqual(before)
  await page.locator('#submit').click()
  await expect(actions).toBeHidden()
  await page.locator('#answer').fill(display(materialize((await saved(page)).current).answer))
  await enter(page)
  await expect(actions).toBeHidden()
})

test('Der Hilfsprompt enthält den Java-Code und lässt sich ohne Zwischenablage markieren', async ({ page }) => {
  await page.goto('./')
  await page.locator('#teacher').click()
  await page.locator('summary').filter({ hasText: 'Schleifen' }).click()
  await page.locator('.jump[data-id=for]').click()
  await page.locator('#answer').fill('999')
  await enter(page)
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Als Bild exportieren', exact: true }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('Java-Aufgabe.png')
  const stream = await file.createReadStream()
  const chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  const bytes = Buffer.concat(chunks)
  expect(bytes.toString('ascii', 1, 4)).toBe('PNG')
  expect(bytes.readUInt32BE(20)).toBeGreaterThan(900)
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await page.getByRole('button', { name: 'Hilfsprompt für KI-Hilfe kopieren', exact: true }).click()
  const field = page.locator('#taskPrompt')
  await expect(field).toBeFocused()
  const text = await field.inputValue()
  expect(text).toContain('for-Schleife')
  expect(text).toContain('for (int i =')
  expect(text).toContain('Welchen Wert hat')
  expect(await field.evaluate((e: HTMLTextAreaElement) => [e.selectionStart, e.selectionEnd])).toEqual([0, text.length])
})

test('Java zeigt != als zwei Zeichen ohne Schriftligaturen', async ({ page }) => {
  await page.goto('./')
  await page.locator('#teacher').click()
  await page.locator('#level').selectOption('2')
  await page.locator('summary').filter({ hasText: 'Vergleiche' }).click()
  await page.locator('.jump[data-id=ne]').click()
  const operator = page.locator('#exercise .expression .tok-op')
  await expect(operator).toHaveText('!=')
  await expect(operator).toHaveCSS('font-variant-ligatures', 'none')
  await expect(page.locator('#exercise pre code')).toHaveCSS('font-variant-ligatures', 'none')
})

test('Flussdiagramme im Lernmodus mit Symbolauswahl, Java, Hilfsprompt und Bild', async ({ page }) => {
  await page.goto('./')
  const open = async (id: string) => {
    await page.locator('#teacher').click()
    await page.locator('summary').filter({ hasText: 'Flussdiagramme' }).click()
    await page.locator('.jump[data-id='+id+']').click()
  }
  await open('flowSymbols')
  await expect(page.locator('#binary button')).toHaveCount(5)
  await expect(page.locator('#binary')).not.toContainText('Wiederholung')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#binary button').nth(1)).toHaveAttribute('aria-pressed', 'true')
  await open('flowRoles')
  await expect(page.locator('#binary button')).toHaveCount(5)
  await expect(page.locator('#binary')).toContainText('Variablenwert verändern')
  await open('flowBranch')
  await expect(page.locator('#exercise .flow-control')).toContainText('keinen Rücksprung zur Bedingung')
  await open('flowLoop')
  await expect(page.locator('#exercise .flow-control')).toContainText('zurück zur Schleifenbedingung')
  const svg = page.locator('#exercise img')
  await expect(svg).toHaveAttribute('alt', /zurück zur Prüfung/)
  await expect(page.locator('#exercise pre')).toContainText('for')
  await page.locator('#solution').click()
  await expect(page.locator('.example .steps')).toContainText('Diagramm →')
  const answer = await page.locator('.example .flow-answer').innerText()
  await page.keyboard.press('Escape')
  await expect(page.locator('#submit')).toBeHidden()
  await page.locator('#binary button').nth(answer === 'Ja' ? 1 : 0).click()
  await expect(page.locator('#binary .incorrect')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#binary .correct')).toHaveText(answer)
  await expect(page.locator('.correction b')).toHaveText(answer)
  const prompt = await page.locator('#taskPrompt').inputValue()
  expect(prompt).toContain('System.out.println')
  expect(prompt).toContain('zurück zur Prüfung')
  const pending = page.waitForEvent('download', { timeout: 5000 })
  await page.locator('#saveImage').click()
  expect((await pending).suggestedFilename()).toBe('Java-Aufgabe.png')
  for (const width of [320, 768, 1360]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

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
  expect(next.current.id).toBe('init')
  expect(materialize(next.current).code).not.toBe(materialize(wrong.current).code)
  await page.locator('#hint').click()
  await expect(page.locator('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('#hint')).toBeFocused()
  for (let i = 0; i < 8; i++) {
    const current = (await saved(page)).current
    if (current.id !== 'init') break
    await answer.fill(display(materialize(current).answer))
    await enter(page)
    await expect(page.locator('#feedback.success')).toBeVisible()
    await enter(page)
  }
  expect((await saved(page)).stats.init.mastered).toBeTruthy()
})
test('Fortschritt erlaubt Themenwechsel mit Tastatur, Überspringen und Nachholen', async ({ page }) => {
  await page.goto('./')
  const progress = page.locator('#progress')
  await page.locator('#answer').fill('13')
  const first = await saved(page)
  await progress.click()
  await expect(page.locator('#content details[open]')).toHaveCount(0)
  await expect(page.locator('summary .current-group')).toHaveText('Aktuell')
  await page.getByRole('button', { name: 'Thema überspringen' }).click()
  await expect(page.locator('#topic')).toHaveText('Rechnen mit Variablen')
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
  await expect(page.locator('#content details[open]')).toHaveCount(0)
  await expect(page.locator('summary:has(.current-group)')).toContainText('Schleifen')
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
  await page.locator('#petMenu').click()
  await page.locator('[data-animal=fox]').click()
  await page.locator('#nickname').fill('Nori')
  await page.locator('#adopt .primary').click()
  await saveForFood(page, foods.rainbow.price)
  await page.locator('#answer').fill('4')
  await page.locator('#progress').click()
  await page.locator('summary').filter({ hasText: 'Arrays' }).click()
  await page.locator('.topic-link[data-id=index]').click()
  await page.locator('#answer').fill('17')
  await page.locator('#petMenu').click()
  await page.locator('#buy-rainbow').click()
  await page.keyboard.press('Escape')
  const school = await saved(page)
  expect(school.pet.inventory.rainbow).toBe(1)
  const download = page.waitForEvent('download')
  await expect(page.getByRole('button', { name: 'Fortschritt laden', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Fortschritt speichern', exact: true }).click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^Java-Lernstand-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.slprogress$/)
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
    await expect(local.locator('#companion')).toHaveAccessibleName(/Nori schläft/)
    await local.locator('#petMenu').click()
    await local.locator('#feed-rainbow').click()
    await expect(local.locator('#companion')).toHaveAttribute('data-state', 'awake')

    await local.locator('#answer').fill('999')
    await enter(local)
    const updated = await saved(local)
    expect(updated.pet.inventory.rainbow).toBe(0)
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
test('Datei-Rundreise, Zurücksetzen und ungültiger Import', async ({ page }) => {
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
  await expect(page.locator('#content details[open]')).toHaveCount(0)
  await expect(page.locator('summary .current-group')).toHaveText('Aktuell')
  await page.getByText('Lernkriterien', { exact: true }).click()
  await page.locator('#required').fill('5')
  await page.getByText('Übernehmen', { exact: true }).click()
  const normal = await saved(page)
  expect(normal.policy.required).toBe(5)
  await page.locator('#level').selectOption('2')
  await page.locator('summary:has(.current-group)').press('Enter')
  await page.locator('[name=topics][value=init]').check()
  await page.locator('[name=topics][value=use]').check()
  await page.locator('#begin').click()
  await expect(page.locator('#topic')).toHaveText('Initialisierung')
  await page.locator('#skip').click()
  await expect(page.locator('#topic')).toHaveText('Rechnen mit Variablen')
  await page.locator('#solution').click()
  await expect(page.locator('.example strong')).not.toHaveText('?')
  await page.keyboard.press('Escape')
  await page.locator('#teacher').click()
  await page.getByText('Datentypen', { exact: false }).first().click()
  await page.locator('[data-id=bool]').click()
  await expect(page.locator('#binary button').first()).toBeFocused()
  await page.locator('#teacher').click()
  await expect(page.locator('#content details[open]')).toHaveCount(0)
  await expect(page.locator('summary:has(.current-group)')).toContainText('Datentypen')
  await page.keyboard.press('Escape')
  await expect(page.locator('#submit')).toBeHidden()
  await page.locator('#binary button').first().focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#binary button').last()).toHaveAttribute('aria-pressed', 'true')
  await enter(page)
  await expect(page.locator('#feedback')).toBeVisible()
  const correct = await page.locator('#feedback.success').isVisible()
  await page.locator('#end').click()
  await expect(page.locator('#answer')).toHaveValue('17')
  const after = await saved(page)
  const hits = Number(correct)
  expect(after.pet.wallet.pending).toBe(3 * hits)
  expect(after).toEqual({ ...normal, pet: { ...normal.pet, wallet: after.pet.wallet,
    life: { ...normal.pet.life, practice: hits } } })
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
  await local.locator('#petMenu').tap()
  await local.locator('[data-animal=rabbit]').tap()
  await local.locator('#adopt .primary').tap()
  await local.locator('#companion').tap()
  await expect(local.locator('#companion')).toHaveAttribute('data-state', 'awake')
  for (const width of [320, 390, 430, 820, 910, 1440]) {
    await local.setViewportSize({ width, height: 800 })
    for (const id of ['teacher', 'progress', 'hint', 'petMenu']) {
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
  const awarded: string[] = []
  for (let i = 0; i < 450; i++) {
    const p = await saved(page)
    if (mastered(p).length === catalog.length) break
    const t = materialize(p.current)
    seen.add(p.current.id)
    for (const c of catalog) if (p.stats[c.id].mixed) seen.add(c.id)
    await solve(page, t)
    await expect(page.locator('#feedback.success')).toBeVisible()
    const text = await page.locator('#feedback').innerText()
    const award = text.match(/Abzeichen für „([^“]+)“/)
    if (award) awarded.push(award[1])
    await enter(page)
  }
  expect(seen.size).toBe(catalog.length)
  expect(mastered(await saved(page))).toHaveLength(catalog.length)
  expect(awarded.sort()).toEqual([...groups].sort())
})
test('Vollbild im unterstützten Browser', async ({ page }) => {
  await page.goto('./')
  test.skip(!(await page.evaluate(() => document.fullscreenEnabled)))
  await page.locator('#fullscreen').click()
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-label', 'Vollbild beenden')
  await page.locator('#fullscreen').click()
  await expect(page.locator('#fullscreen')).toHaveAttribute('aria-label', 'Vollbild')
})

async function fundTestAccount(page: Page) {
  const state = await saved(page)
  state.pet.life.practice = 2250
  state.pet.coins = 10_000
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(state)])
  await page.reload()
}

test('Das frühere Testwort vergibt im Kurs und beim freien Üben kein Geld', async ({ page }) => {
  await page.goto('./')
  for (const practice of [false, true]) {
    if (practice) {
      await page.locator('#teacher').click()
      await page.locator('summary:has(.current-group)').click()
      await page.locator('.jump[data-id=init]').click()
    }
    await page.locator('#answer').fill('Lehrkraft')
    await enter(page)
    await expect(page.locator('#feedback.error')).toBeVisible()
    expect((await saved(page)).pet.coins).toBe(0)
  }
})

test('Münzzähler zeigt Einnahmen, einzelne Käufe und die Summe beim Verlassen des Ladens', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.life.practice = 31
  p.pet.coins = 119
  p.pet.wallet = { pending: 1, result: '37', run: 1 }
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const purse = page.locator('#purse')
  const change = purse.locator('.coin-change')
  const wallet = page.locator('#wallet .coin-change')
  await expect(change).toHaveCount(0)
  await page.locator('#answer').fill(display(materialize(p.current).answer))
  await enter(page)
  await expect(change).toHaveText('+2')
  await expect(change).toHaveCSS('animation-name', 'coin-change')
  await expect(purse.locator('.pixel-coin')).toHaveCSS('animation-name', 'coin-hop')
  await expect(purse).toHaveAttribute('data-value', '121')
  await page.clock.fastForward(1100)
  await enter(page)
  await expect(change).toHaveCount(0)
  await page.locator('#petMenu').press('Enter')
  await expect(wallet).toHaveCount(0)
  await page.locator('#buy-cloud').press('Enter')
  await expect(wallet).toHaveText('−40')
  await expect(page.locator('#wallet .pixel-coin')).toHaveCSS('animation-name', 'coin-dip')
  await page.locator('[data-section=gear]').press('Enter')
  await page.locator('#item-bow').press('Enter')
  await expect(wallet).toHaveText('−50')
  await expect(purse).toHaveAttribute('data-value', '31')
  await page.clock.fastForward(1100)
  await page.locator('#item-bow').press('Enter')
  await expect(wallet).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(change).toHaveText('−90')
  await expect(page.locator('#petMenu')).toBeFocused()
  await page.reload()
  await expect(change).toHaveCount(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#petMenu').press('Enter')
  await page.locator('#buy-rainbow').press('Enter')
  await page.locator('#feed-rainbow').press('Enter')
  await expect(change).toHaveText('−30')
  await expect(change).toHaveCSS('animation-name', 'none')
  await expect(purse).toHaveAttribute('data-value', '1')
  await page.clock.fastForward(1100)
  await expect(change).toHaveCount(0)
})

test('Zuhause und Zubehör bleiben auch auf kleinen Bildschirmen benutzbar', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./')
  await fundTestAccount(page)
  await page.locator('#petMenu').click()
  await page.locator('#adopt .primary').click()
  await page.locator('#petMenu').click()
  await page.locator('[data-section=gear]').click()
  await expect(page.locator('#item-scarf')).toBeDisabled()
  await page.locator('#item-bow').click()
  await page.locator('#item-cap').click()
  await expect(page.locator('#item-bow')).toHaveAttribute('aria-pressed', 'false')
  await page.locator('[data-section=home]').click()
  for (const key of ['basket', 'ball']) await page.locator('#item-' + key).click()
  await page.locator('#landscapes').click()
  await page.locator('#item-snow').click()
  expect((await saved(page)).pet.coins).toBe(10_000 - 50 - 100 - 125 - 50 - 150)
  await page.reload()
  await page.locator('#petMenu').click()
  await expect(page.locator('.portrait')).toContainText('Baby')
  const scene = page.locator('#clearing canvas')
  const box = (await scene.boundingBox())!
  await scene.click({ position: { x: box.width * 130/192, y: box.height * 42/54 } })
  await expect(page.locator('#actName')).toHaveText('Spielball')
  await scene.click({ position: { x: box.width * 9/192, y: box.height * 42/54 } })
  await expect(page.locator('#actName')).toHaveText('Spielball')
  await scene.click({ position: { x: box.width * 73/192, y: box.height * 40/54 } })
  await expect(page.locator('#actName')).toHaveText('Schlafkörbchen')
  await page.locator('#growth').click()
  await expect(page.locator('.trick-list button:enabled')).toHaveCount(0)
  await page.locator('[data-section=awards]').click()
  await expect(page.locator('[data-award]:disabled')).toHaveCount(groups.length)
  await expect(page.locator('#homeAwards')).toBeEmpty()
  expect((await saved(page)).pet.life.active).toEqual(['cap', 'basket', 'ball', 'snow'])
})

test('Träume und Ermutigung ohne Zufallsbelohnungen nach zehn Treffern', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  await page.locator('#petMenu').press('Enter')
  await page.locator('#adopt .primary').press('Enter')
  const pet = page.locator('#companion')
  for (let i = 1; i <= 10; i++) {
    if (i === 2) {
      for (const mood of ['hard', 'courage']) {
        await page.locator('#answer').fill('999')
        await enter(page)
        await expect(pet).toHaveAttribute('data-feeling', mood)
        await enter(page)
      }
    }
    await solve(page, materialize((await saved(page)).current))
    if (i === 1) await expect(pet.locator('.feeling .pixel-heart')).toHaveCount(1)
    if (i % 3 === 0) await expect(pet.locator('.feeling .pixel-fish')).toHaveCount(1)
    await expect(page.locator('#feedback')).not.toContainText('Truhe')
    await enter(page)
  }
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  await page.reload()
  const p = await saved(page)
  expect(Object.values(p.pet.inventory).reduce((a,b) => a+b, 0)).toBe(0)
  await page.locator('#petMenu').press('Enter')
  await expect(page.locator('[data-section=loot], #openChest')).toHaveCount(0)
  await page.locator('#growth').press('Enter')
  await expect(page.locator('#trick-hello')).toBeEnabled()
  await expect(page.locator('#trick-finale')).toBeDisabled()
})

test('Erfolge ohne Haustier ausstellen, im Zuhause abnehmen und per Datei übertragen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('./')
  const p = await saved(page)
  for (const c of catalog) {
    if (c.group !== 'Arrays' && c.group !== 'Schleifen') continue
    Object.assign(p.stats[c.id], { interval: 1, right: 4, mastered: true })
    p.turns += 4
  }
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  await expect(page.locator('#mainAwards svg')).toHaveCount(2)
  await page.locator('#mainAwards').click()
  await expect(page.locator('#achievements')).toHaveJSProperty('open', true)
  await expect(page.locator('#achievements summary')).toContainText('2 / 10')
  await expect(page.locator('[data-award]:enabled')).toHaveCount(2)
  await page.locator('[data-award=loops]').press('Enter')
  await page.locator('[data-award=arrays]').click()
  await expect(page.locator('#progressAwards svg')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await page.locator('#petMenu').click()
  await page.locator('#adopt .primary').click()
  await page.reload()
  await page.locator('#petMenu').click()
  await expect(page.locator('#homeAwards .pixel-loops')).toBeVisible()
  await expect(page.locator('#homeAwards .pixel-arrays')).toBeVisible()
  await page.locator('#homeAwards').click()
  await expect(page.locator('[data-section=awards]')).toBeFocused()
  await expect(page.locator('[data-award=loops]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-award=loops]').click()
  await expect(page.locator('#homeAwards svg')).toHaveCount(1)
  expect((await saved(page)).displayed).toEqual(['arrays'])
  expect(await page.locator('#shelf').evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#mainAwards .pinned .pixel-arrays')).toBeVisible()
  await expect(page.locator('#mainAwards .pixel-loops')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.locator('#saveFile').click()
  const path = await (await download).path()
  await page.locator('#progress').click()
  await page.locator('#reset').click()
  await page.locator('#apply').click()
  expect((await saved(page)).displayed).toEqual([])
  await expect(page.locator('#mainAwards')).toBeHidden()
  await page.locator('#file').setInputFiles(path)
  await page.locator('#apply').click()
  await page.locator('#progress').click()
  await expect(page.locator('#progressAwards .pixel-arrays')).toBeVisible()
  await expect(page.locator('#progressAwards .pixel-loops')).toHaveCount(0)
  await page.locator('#achievements summary').click()
  await expect(page.locator('[data-award=loops]')).toHaveText(/Ausstellen/)
})

test('Jedes Tier zeigt beim Spielen drei eigene Aktivitäten vor der ersten Wiederholung', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  for (const kind of Object.keys(animals) as Animal[]) {
    p.pet.kind = kind
    p.pet.name = animals[kind]
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
    await page.reload()
    await page.locator('#petMenu').press('Enter')
    const scene = page.locator('#clearing')
    const frame = () => scene.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
    const shown = []
    for (let i = 0; i < 3; i++) {
      await scene.press('Enter')
      const label = await page.locator('#actName').innerText()
      shown.push(label)
      const poses = new Set([await frame()])
      for (let j = 0; j < 5; j++) {
        await page.clock.runFor(250)
        poses.add(await frame())
      }
      expect(poses.size, kind + ' / ' + label).toBeGreaterThan(2)
    }
    expect(shown.sort()).toEqual(pastimes[kind].map(k => activities[k].label).sort())
    await page.keyboard.press('Escape')
    await page.clock.runFor(16000)
    await expect(page.locator('#companion')).toHaveAttribute('data-state', 'sleep')
  }
})

test('Alle erlernten Tricks lassen sich vorführen und kehren zur Ruhe zurück', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'dragon'
  p.pet.name = 'Pico'
  for (const s of Object.values(p.stats)) {
    s.right = 4
    s.interval = 2
    s.mastered = true
    p.turns += 4
  }
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  await page.locator('#petMenu').press('Enter')
  await expect(page.locator('.portrait')).toContainText('Legendär')
  await page.locator('#growth').press('Enter')
  const frame = () => page.locator('#clearing canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const idle = await frame()
  for (const key of trickKeys) {
    await page.locator('#trick-' + key).press('Enter')
    await expect(page.locator('#actName')).toHaveText(tricks[key].name)
    const poses = new Set([await frame()])
    for (let i = 0; i < 6; i++) {
      await page.clock.runFor(175)
      poses.add(await frame())
    }
    expect(poses.size, key).toBeGreaterThan(2)
    await page.clock.runFor(5000)
    expect(await frame() === idle, key).toBe(true)
    await expect(page.locator('#actName')).toHaveText('Spielen')
  }
  await page.keyboard.press('Escape')
  expect(await saved(page)).toEqual(p)
})

test('Beim Aufwecken wechselt die Auswahl bei 50 % zwischen erlernten Tricks und normalen Aktivitäten', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  const loadPet = async () => {
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
    await page.reload()
  }
  const pet = page.locator('#companion')
  const props = page.locator('.trick-props')
  const stroke = async (chance: number, choice = .99) => {
    await page.evaluate(([chance, choice]) => {
      const random = Math.random
      const values = [chance, choice]
      Math.random = () => values.shift() ?? 0
      try { document.querySelector<HTMLButtonElement>('#companion')!.click() }
      finally { Math.random = random }
    }, [chance, choice])
    await page.clock.fastForward(5700)
  }
  await loadPet()
  await stroke(0, 0)
  await expect(props).toBeHidden()
  await page.clock.fastForward(9500)
  p.stats.init.interval = 1
  await loadPet()
  await stroke(.499)
  await expect(page.locator('#petStatus')).toContainText('Winken')
  await expect(props).toBeVisible()
  await stroke(0)
  await expect(props).toBeHidden()
  await page.clock.fastForward(9500)
  await stroke(.5)
  await expect(props).toBeHidden()
  await expect(page.locator('#petStatus')).toContainText('schnurrt')
  for (const stat of Object.values(p.stats)) stat.interval = 1
  await loadPet()
  for (const [index, key] of trickKeys.entries()) {
    await stroke(0, (index + .5) / trickKeys.length)
    await expect(page.locator('#petStatus')).toContainText(tricks[key].name)
    await expect(props).toBeVisible()
    await page.clock.fastForward(7300)
    await expect(props).toBeHidden()
    await page.clock.fastForward(2100)
    await expect(pet).toHaveAttribute('data-state', 'sleep')
  }
  // Wait for the change event on existing listeners, which Firefox delivers asynchronously.
  await page.evaluate(() => {
    matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', event => {
      document.body.dataset.reducedMotion = String(event.matches)
    }, { once: true })
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('body')).toHaveAttribute('data-reduced-motion', 'true')
  await stroke(0, 0)
  await expect(props).toBeHidden()
  await expect(page.locator('#petStatus')).toContainText('schnurrt')
})

test('Streicheln und Füttern wecken das Tier für 15 Sekunden, Aufgaben lassen es schlafen', async ({ page }) => {
  await page.clock.install()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const pet = page.locator('#companion')
  const menu = page.locator('#petMenu')
  const answer = page.locator('#answer')
  await menu.press('Enter')
  await expect(page.locator('[data-animal]')).toHaveCount(8)
  await page.locator('[data-animal=dragon]').press('Enter')
  await page.locator('#nickname').fill('Pico')
  await enter(page)
  await expect(pet).toHaveAccessibleName(/Pico schläft/)
  await expect(menu).toBeFocused()
  await answer.fill(display(materialize((await saved(page)).current).answer))
  await enter(page)
  await expect(page.locator('#feedback')).toHaveText('Richtig! · 1 Münze vorgemerkt · Löse noch eine Aufgabe mit anderem Ergebnis.')
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  const start = (await pet.boundingBox())!.x
  await pet.click()
  await expect(page.locator('#reaction .pixel-heart')).toHaveCount(2)
  await page.clock.fastForward(10_000)
  await page.clock.runFor(250)
  expect((await pet.boundingBox())!.x).toBeGreaterThan(start)
  await pet.press('Enter')
  await page.clock.fastForward(10_000)
  await expect(pet).toHaveAttribute('data-state', 'awake')
  await page.locator('#submit').press('Enter')
  await page.clock.fastForward(5_100)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  await menu.click()
  await expect(page.locator('#buy-rainbow')).toBeDisabled()
  await expect(page.locator('#buy-cloud')).toBeDisabled()
  await page.keyboard.press('Escape')
  await saveForFood(page, foods.rainbow.price)
  const balance = (await saved(page)).pet.coins
  await menu.click()
  await expect(page.locator('#feed-rainbow')).toBeDisabled()
  await page.locator('#buy-rainbow').click()
  await expect(page.locator('#buy-rainbow')).toBeDisabled()
  await page.locator('#feed-rainbow').click()
  await expect(pet).toHaveAttribute('data-state', 'awake')
  await page.clock.runFor(1100)
  await expect(page.locator('#reaction .pixel-heart')).toHaveCount(0)
  await expect(page.locator('#reaction .xp')).toHaveText('+3 XP')
  await page.clock.fastForward(14_000)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect((await saved(page)).pet.coins).toBe(balance - foods.rainbow.price)
})

test('Schlafgesten, Fischtraum und Schnurren der Katze', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  await page.locator('#petMenu').press('Enter')
  await page.locator('#adopt .primary').press('Enter')
  const pet = page.locator('#companion')
  const sprite = () => pet.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const signs = pet.locator('.snores')
  const motions = () => signs.evaluate((s) => s.getAnimations({ subtree: true }).length)
  const resting = await sprite()
  const position = await pet.boundingBox()
  expect(await motions()).toBe(2)
  await page.clock.runFor(4950)
  expect(await sprite()).not.toBe(resting)
  await page.clock.runFor(6000)
  await expect(pet.locator('.dreaming .pixel-fish')).toBeVisible()
  await expect(signs).toHaveCSS('opacity', '0')
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect(await pet.boundingBox()).toEqual(position)

  await pet.press('Enter')
  await expect(pet.locator('.dream')).toHaveCount(0)
  await expect(pet).toContainText('prrr')
  await page.clock.runFor(450)
  const stretch = await sprite()
  expect(stretch).not.toBe(resting)
  await page.clock.runFor(700)
  expect(await sprite()).not.toBe(stretch)
  await page.clock.fastForward(14_000)
  await expect(pet).toHaveAttribute('data-state', 'sleep')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(motions).toBe(0)
  await page.clock.runFor(4950)
  expect(await sprite()).toBe(resting)
  await page.clock.runFor(6000)
  await expect(signs).toHaveCSS('opacity', '1')
  await expect(pet.locator('.dream')).toHaveCSS('opacity', '0')
})

test('Regenbogenfrucht hält auch mit vielen Antworten und Neuladen genau fünf Minuten', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.setViewportSize({ width: 320, height: 680 })
  await page.goto('./')
  const answer = page.locator('#answer')
  const menu = page.locator('#petMenu')
  const effect = page.locator('#activeMagic')
  const sprite = () => page.locator('#companion canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  await fundTestAccount(page)
  await menu.click()
  await page.locator('#adopt .primary').click()
  await expect(page.locator('#petLabel')).toHaveText('Haustier')
  await menu.click()
  await page.locator('[data-section=gear]').click()
  await page.locator('#item-bow').click()
  await page.locator('[data-section=home]').click()
  await page.locator('#item-basket').click()
  await page.keyboard.press('Escape')
  const sleeping = await sprite()
  const plain = await scenery(page)
  await menu.click()
  await expect(page.locator('[data-section=food]')).toHaveText('Zauberfutter')
  await expect(page.locator('.food')).toHaveCount(5)
  await expect(page.locator('.food .pixel-heart')).toHaveCount(0)
  await expect(page.locator('#buy-apple, #buy-carrot, #buy-snack, #buy-feast')).toHaveCount(0)
  await page.locator('#buy-rainbow').click()
  expect(await scenery(page)).toBe(plain)
  await page.locator('#feed-rainbow').click()
  await expect(effect).toHaveText('5 Min.')
  const aurora = await scenery(page)
  expect(aurora).not.toBe(plain)
  await page.clock.fastForward(59_999)
  await expect(effect).toHaveText('5 Min.')
  await page.reload()
  expect(await scenery(page)).toBe(aurora)
  expect(await sprite()).not.toBe(sleeping)
  await page.clock.fastForward(1)
  await expect(effect).toHaveAttribute('title', 'Regenbogen · Noch 4 Minuten')
  expect(await page.locator('#petBar').evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true)
  await answer.fill('999')
  await enter(page)
  await enter(page)
  await expect(effect).toHaveText('4 Min.')
  expect(await scenery(page)).toBe(aurora)
  await answer.fill(display(materialize((await saved(page)).current).answer))
  await enter(page)
  await enter(page)
  await expect(effect).toHaveText('4 Min.')
  await page.locator('#teacher').click()
  await page.locator('summary:has(.current-group)').click()
  await page.locator('.jump[data-id=init]').click()
  for (let i = 0; i < 12; i++) {
    await answer.fill(await page.locator('#exercise .tok-number').innerText())
    await enter(page)
    await enter(page)
  }
  await expect(effect).toHaveText('4 Min.')
  expect(await scenery(page)).toBe(aurora)
  await page.clock.fastForward(180_000)
  await expect(effect).toHaveText('1 Min.')
  await menu.click()
  await expect(page.locator('#receipt')).toContainText('Noch 1 Min.')
  await expect(page.locator('#feed-rainbow')).toHaveText('Erneuern (0)')
  await page.clock.fastForward(59_999)
  await expect(effect).toHaveText('1 Min.')
  await page.clock.fastForward(1)
  await expect(effect).toBeHidden()
  await expect(page.locator('#feed-rainbow')).toHaveText('Füttern (0)')
  await expect(page.locator('.enchanted')).toHaveCount(0)
  expect((await saved(page)).pet.transformation).toBeNull()
  await page.keyboard.press('Escape')
  expect(await scenery(page)).toBe(plain)
  expect(await sprite()).toBe(sleeping)
  await page.reload()
  expect(await sprite()).toBe(sleeping)
  await expect(page.locator('#companion')).toHaveAttribute('data-effect', '')
})

test('Futter-XP bleiben nach Aufstieg, Erneuern und Ablauf bei ausgeblendetem Tier erhalten', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.life.practice = 50
  p.pet.coins = 200
  for (const c of catalog.slice(1, 5)) p.stats[c.id].interval = 1
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const menu = page.locator('#petMenu')
  const growth = page.locator('#growth')
  await menu.click()
  await page.locator('#buy-star').click()
  await page.locator('#buy-star').click()
  await expect(growth).toContainText('40 / 50 XP')
  await page.locator('#feed-star').click()
  await expect(page.locator('#reaction .xp')).toContainText('↑ Jungtier')
  await page.clock.fastForward(240_000)
  await menu.click()
  await expect(page.locator('.portrait')).toContainText('Jungtier')
  await expect(growth).toContainText('50 / 150 XP')
  await expect(page.locator('#feed-star')).toHaveText('Erneuern (1)')
  await page.locator('#feed-star').click()
  await page.clock.fastForward(60_000)
  await expect(page.locator('#activeMagic')).toHaveText('4 Min.')
  await menu.click()
  await page.locator('#hidePet').click()
  await page.clock.fastForward(240_000)
  await menu.click()
  await expect(page.locator('#activeMagic')).toBeHidden()
  await page.reload()
  await menu.click()
  await expect(growth).toContainText('60 / 150 XP')
  await growth.click()
  await expect(page.locator('.stages [aria-current]')).toContainText('Jungtier')
  await expect(page.locator('#trick-hello')).toBeDisabled()
  await expect(page.locator('#goods')).toContainText('40 XP durch Lernen und 20 XP durch Zauberfutter')
})

test('Ufer und Neonstadt bleiben beim Laden erhalten, Spielzeug und Kopfbedeckung wechseln', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('#shore')).toBeHidden()
  await fundTestAccount(page)
  await page.locator('#petMenu').click()
  await page.locator('#adopt .primary').click()
  await expect(page.locator('#shore')).toBeVisible()
  const shore = await page.locator('#shore').boundingBox()
  const pet = await page.locator('#companion').boundingBox()
  expect(shore!.y).toBeLessThan(pet!.y + pet!.height)
  expect(shore!.y + shore!.height).toBeGreaterThan(pet!.y + pet!.height)
  await page.locator('#petMenu').click()
  await page.locator('[data-section=gear]').click()
  for (const id of ['racer','headset','visor']) await page.locator('#item-'+id).click()
  await page.locator('[data-section=home]').click()
  for (const id of ['ball','hut','car','arcade']) await page.locator('#item-'+id).click()
  await page.locator('#landscapes').click()
  await page.locator('#item-city').click()
  await page.reload()
  expect((await saved(page)).pet.life.active).toEqual(['headset','visor','car','arcade','city'])
  await page.locator('#petMenu').click()
  const box = (await page.locator('#clearing canvas').boundingBox())!
  for (const [x, name] of [[34, 'Spielautomat'], [130, 'Rennwagen']] as const) {
    await page.locator('#clearing canvas').click({ position: {x: x*box.width/192, y: 39*box.height/54} })
    await expect(page.locator('#actName')).toHaveText(name)
  }
})

test('Der Pinguin behält sein Zubehör auf der Wolke auch nach dem Spielen an', async ({ page }) => {
  const now = new Date('2026-01-01T12:00:00Z')
  await page.clock.install({ time: now })
  await page.clock.pauseAt(new Date(now.getTime() + 10_000))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'penguin'
  p.pet.name = 'Pico'
  p.pet.transformation = { food: 'cloud', expiresAt: now.getTime() + 300_000 }
  p.pet.life.owned = ['crown', 'visor', 'cape', 'shades']
  p.pet.life.active = ['crown']
  for (const c of catalog.slice(0, 5)) p.stats[c.id].interval = 1
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  await page.locator('#petMenu').press('Enter')
  await page.locator('[data-section=gear]').press('Enter')
  const scene = () => scenery(page, '#clearing canvas')
  const idle = new Set([await scene()])
  for (const item of ['cape', 'visor', 'scarf', 'shades']) {
    await page.locator('#item-' + item).press('Enter')
    await page.clock.runFor(2500)
    await expect(page.locator('#actName')).toHaveText('Spielen')
    const dressed = await scene()
    expect(idle.has(dressed), item).toBe(false)
    idle.add(dressed)
    await page.locator('#clearing').press('Enter')
    await page.clock.runFor(5000)
    expect(await scene(), item).toBe(dressed)
  }
})

test('Zauberlandschaften bewegen sich nur bei erlaubter Bewegung', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  for (const food of foodKeys) p.pet.inventory[food] = food === 'ice' ? 2 : 1
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const grass = await scenery(page, '#shore')
  for (const food of foodKeys) {
    await page.locator('#petMenu').press('Enter')
    await page.locator('#feed-'+food).press('Enter')
    const first = await scenery(page)
    await page.clock.fastForward(8000)
    if (food === 'ice') {
      expect(await scenery(page)).toBe(first)
      const snow = await scenery(page, '#shore')
      expect(snow).not.toBe(grass)
      await page.clock.fastForward(23_000)
      expect(await scenery(page)).not.toBe(first)
      await page.clock.fastForward(10_000)
      expect(await scenery(page)).toBe(first)
      await page.reload()
      await page.clock.fastForward(31_000)
      expect(await scenery(page)).toBe(first)
      await page.clock.fastForward(54_000)
      expect(await scenery(page)).toBe(first)
      expect(await scenery(page, '#shore')).toBe(snow)
      await page.locator('#petMenu').press('Enter')
      await page.locator('#feed-ice').press('Enter')
      await page.clock.fastForward(31_000)
    } else {
      expect(await scenery(page, '#shore')).toBe(grass)
    }
    expect(await scenery(page), food).not.toBe(first)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => scenery(page)).not.toBe(0)
  await page.clock.fastForward(100)
  const still = await scenery(page)
  await page.clock.fastForward(8000)
  expect(await scenery(page)).toBe(still)
})

test('Jedes Zauberfutter ändert die Aufgabenlandschaft und lässt die Hütte unverändert', async ({ page }) => {
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.life.owned = ['hut']
  p.pet.life.active = ['hut']
  for (const food of foodKeys) p.pet.inventory[food] = 1
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const normal = await scenery(page)
  const frames = new Set([normal])
  const hut = () => page.locator('#clearing canvas').evaluate((c: HTMLCanvasElement) =>
    c.getContext('2d')!.getImageData(18, 14, 32, 30).data.join())
  await page.locator('#petMenu').click()
  const home = await hut()
  for (const key of foodKeys) {
    await page.locator('#feed-' + key).click()
    const current = await scenery(page)
    expect(frames.has(current), key).toBe(false)
    frames.add(current)
    await page.locator('#petMenu').click()
    expect(await hut() === home, key).toBe(true)
    expect(await scenery(page)).toBe(current)
  }
  await page.locator('#hidePet').click()
  expect(await scenery(page)).toBe(normal)
  await page.locator('#petMenu').click()
  expect(await scenery(page)).toBe([...frames].at(-1))
})

test('Schul-PC · alle fünf Zauberfutter mit jedem Tier in allen sechs Landschaften', async ({ page }) => {
  test.setTimeout(150_000)
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  const p = await saved(page)
  p.pet.name = 'Momo'
  for (const key of foodKeys) p.pet.inventory[key] = 1
  for (const sky of [undefined, 'city', 'snow', 'dusk', 'coast', 'orbit'] as const) {
    p.pet.life.owned = p.pet.life.active = ['lantern', 'basket', 'bow']
    if (sky) p.pet.life.active.push(sky)
    for (const kind of Object.keys(animals) as Animal[]) {
      p.pet.kind = kind
      await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
      await page.reload()
      const landscapes = new Set([await scenery(page)])
      const resting = new Set([await scenery(page, '#companion canvas')])
      const playing = new Set<number>(), home = new Set<number>()
      for (const key of foodKeys) {
        await page.locator('#petMenu').press('Enter')
        await page.locator('#feed-' + key).press('Enter')
        await page.locator('#place-lantern').press('Enter')
        await expect(page.locator('#trail')).toHaveAttribute('data-play', 'lantern')
        await expect(page.locator('#companion')).toHaveAttribute('data-effect', key)
        playing.add(await scenery(page, '#companion canvas'))
        landscapes.add(await scenery(page))
        await page.clock.fastForward(15100)
        resting.add(await scenery(page, '#companion canvas'))
        await page.locator('#petMenu').press('Enter')
        home.add(await scenery(page, '#clearing canvas'))
        await page.keyboard.press('Escape')
      }
      expect([landscapes.size, resting.size, playing.size, home.size], kind + ' / ' + sky).toEqual([6,6,5,5])
    }
  }
})

test('Sternenspur, Flügel, Wolken und Wintertraum reagieren auf den Futterwechsel', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'fox'
  p.pet.name = 'Flocke'
  Object.assign(p.pet.inventory, { star: 1, magicBerry: 1, cloud: 1, ice: 1 })
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const pet = page.locator('#companion')
  const sprite = () => pet.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const normal = await sprite()
  const feed = async (food: string) => {
    await page.locator('#petMenu').press('Enter')
    await page.locator('#feed-' + food).press('Enter')
    await expect(pet).toHaveAttribute('data-effect', food)
  }
  await feed('star')
  await page.clock.runFor(4500)
  await expect(page.locator('.stardust svg').first()).toBeAttached()
  await feed('magicBerry')
  await expect(page.locator('.stardust svg')).toHaveCount(0)
  await page.clock.fastForward(15100)
  expect(await sprite()).not.toBe(normal)
  await feed('cloud')
  await page.clock.fastForward(15100)
  expect(await pet.locator('canvas').evaluate(c => c.getAnimations().length)).toBeGreaterThan(0)
  expect(await sprite()).not.toBe(normal)
  await feed('ice')
  await page.clock.fastForward(15100)
  await expect(pet.locator('.dreaming .pixel-winter')).toBeVisible()
  expect(await pet.locator('canvas').evaluate(c => c.getAnimations().length)).toBe(0)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
})

test('Die Wolke trägt das wache Haustier im Liegen und sinkt beim Einschlafen wieder ab', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.inventory.cloud = 1
  p.pet.life.owned = p.pet.life.active = ['basket']
  p.stats.init.interval = 1
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const pet = page.locator('#companion')
  const position = async () => (await pet.boundingBox())!
  const sprite = () => scenery(page, '#companion canvas')
  await page.locator('#petMenu').press('Enter')
  await page.locator('#feed-cloud').press('Enter')
  await page.clock.fastForward(3100)
  const awake = await sprite()
  await page.clock.fastForward(12000)
  const rest = await position()
  const asleep = await sprite()
  expect(asleep).not.toBe(awake)

  await pet.press('Enter')
  await page.clock.fastForward(900)
  const rising = await position()
  await page.clock.fastForward(2100)
  const high = await position()
  expect(rising.y).toBeLessThan(rest.y)
  expect(high.y).toBeLessThan(rising.y)
  expect(await sprite()).toBe(awake)
  await page.clock.fastForward(5000)
  expect((await position()).x).not.toBe(high.x)
  expect(await sprite()).toBe(awake)
  await expect(page.locator('.trick-props')).toBeHidden()
  await page.clock.fastForward(6100)
  const descending = await position()
  await expect(pet).toHaveAttribute('data-state', 'settling')
  expect(descending.y).toBeGreaterThan(high.y)
  expect(descending.y).toBeLessThan(rest.y)
  await page.clock.fastForward(1000)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect((await position()).y).toBe(rest.y)
  expect(await sprite()).toBe(asleep)

  await page.clock.fastForward(265000)
  await pet.press('Enter')
  await page.clock.fastForward(3000)
  expect((await position()).y).toBeLessThan(rest.y)
  await page.clock.fastForward(2000)
  await expect(pet).toHaveAttribute('data-effect', '')
  expect((await position()).y).toBe(rest.y)
  expect(await sprite()).not.toBe(awake)
})

test('Alle Tiere können mit Flügeln und Schleife im Körbchen und auf dem Kissen schlafen', async ({ page }) => {
  await page.goto('./')
  const p = await saved(page)
  p.pet.transformation = { food: 'magicBerry', expiresAt: Date.now() + 210_000 }
  p.pet.life.owned = ['bow', 'basket', 'pillow', 'quilt']
  p.pet.life.active = ['bow', 'quilt']
  for (const kind of Object.keys(animals) as Animal[]) {
    p.pet.kind = kind
    p.pet.name = animals[kind]
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
    await page.reload()
    await page.locator('#petMenu').press('Enter')
    await page.locator('[data-section=home]').press('Enter')
    const frame = () => page.locator('#clearing canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
    const idle = await frame()
    await page.locator('#item-basket').press('Enter')
    const basket = await frame()
    await page.locator('#item-pillow').press('Enter')
    expect(new Set([idle, basket, await frame()]).size, kind).toBe(3)
    await page.keyboard.press('Escape')
    expect((await saved(page)).pet.transformation).toEqual(p.pet.transformation)
  }
})

test('Jedes Tier zeigt für jedes Futter eine andere Bewegung', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  const p = await saved(page)
  for (const kind of Object.keys(animals) as Animal[]) {
    p.pet.kind = kind
    p.pet.name = animals[kind]
    for (const food of foodKeys) p.pet.inventory[food] = 1
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
    await page.reload()
    const sequences = new Set<string>()
    for (const food of foodKeys) {
      await page.locator('#petMenu').press('Enter')
      await page.locator('#feed-' + food).press('Enter')
      await page.clock.runFor(810)
      await expect(page.locator('#reaction .pixel-heart')).toHaveCount(0)
      await expect(page.locator('#reaction .xp')).toContainText('+' + foods[food].xp + ' XP')
      // Only compare the sprite, so different meal icons cannot count as motion.
      const frames: string[] = []
      for (let i = 0; i < 6; i++) {
        await page.clock.runFor(160)
        frames.push(await page.locator('#companion canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL()))
      }
      expect(new Set(frames).size, kind + ' / ' + food).toBeGreaterThan(1)
      sequences.add(frames.join())
      expect((await saved(page)).pet.inventory[food]).toBe(0)
    }
    expect(sequences.size, kind).toBe(foodKeys.length)
  }
})

test('Das Tier gähnt, legt sich hin und lässt sich dabei erneut streicheln', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./')
  await page.locator('#petMenu').press('Enter')
  await page.locator('#adopt .primary').press('Enter')
  const pet = page.locator('#companion')
  const sprite = () => pet.locator('canvas').evaluate((c: HTMLCanvasElement) => c.toDataURL())
  const resting = await sprite()
  await pet.press('Enter')
  await page.clock.fastForward(13_800)
  await expect(pet).toHaveAttribute('data-state', 'settling')
  const yawn = await sprite()
  const position = await pet.boundingBox()
  await page.clock.runFor(620)
  expect(await sprite()).not.toBe(yawn)
  expect(await pet.boundingBox()).toEqual(position)
  await expect(pet.locator('.snores')).toHaveCount(0)
  await pet.press('Enter')
  await page.clock.runFor(900)
  await expect(pet).toHaveAttribute('data-state', 'awake')
  await page.clock.fastForward(13_000)
  await expect(pet).toHaveAttribute('data-state', 'settling')
  await page.clock.runFor(1100)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect(await sprite()).toBe(resting)
})

test('Haustier ändern, ausblenden und ohne Bewegung füttern', async ({ page }) => {
  await page.goto('./')
  const menu = page.locator('#petMenu')
  const pet = page.locator('#companion')
  await menu.click()
  await page.locator('#later').click()
  await expect(pet).toBeHidden()
  await menu.click()
  await page.locator('#adopt .primary').click()
  await menu.click()
  await page.locator('#editPet').click()
  await page.locator('[data-animal=penguin]').click()
  await page.locator('#nickname').fill('Keks <b>')
  await page.locator('#adopt .primary').click()
  await menu.click()
  await expect(page.locator('.portrait b')).toHaveText('Keks <b>')
  await page.locator('#hidePet').click()
  await page.reload()
  await expect(pet).toBeHidden()
  await menu.click()
  await expect(pet).toHaveAccessibleName(/Keks <b> schläft/)
  const before = await saved(page)
  await page.locator('#teacher').click()
  await page.locator('#level').selectOption('0')
  await page.locator('summary:has(.current-group)').click()
  await page.locator('.jump[data-id=init]').click()
  for (let i = 0; i < 26; i++) {
    await page.locator('#answer').fill(await page.locator('#exercise .tok-number').innerText())
    await enter(page)
    await expect(page.locator('#feedback')).toContainText('Richtig!')
    await enter(page)
  }
  await page.locator('#end').click()
  const earned = (await saved(page)).pet.coins
  expect(earned).toBe(104)
  expect(await saved(page)).toEqual({ ...before, pet: { ...before.pet, coins: earned,
    wallet: { result: '', run: 6, pending: 0 }, life: { ...before.pet.life, practice: 26 } } })
  await menu.click()
  await page.locator('#buy-star').click()
  await page.locator('#feed-star').click()
  await expect(page.locator('#reaction .pixel-heart')).toHaveCount(0)
  await expect(page.locator('#reaction .xp')).toHaveText('+10 XP')
  const position = await pet.boundingBox()
  await page.waitForTimeout(1400)
  expect(await pet.boundingBox()).toEqual(position)
  await page.reload()
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect((await saved(page)).pet.coins).toBe(earned - 100)
})

test('Zufallsmodus behält die Stufe und die Variablenanzahl bleibt einzeilig', async ({ page }) => {
  await page.goto('./')
  const toggle = page.locator('#shuffle')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  for (const level of [0, 1, 2]) {
    await page.locator('#levels button').nth(level).click()
    const round = (await saved(page)).current
    expect(round.level).toBe(level)
    await solve(page, materialize(round))
    await enter(page)
    await page.reload()
    const next = await saved(page)
    expect(next.current.id).not.toBe(round.id)
    expect(next.current.level).toBe(level)
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  }
  await page.locator('#focusTopics').click()
  const row = page.locator('.focus-group').filter({ has: page.locator('input[value=init]') })
  await row.locator('[data-section-index]').check()
  const n = row.locator('summary span')
  await expect(n).toHaveText('13 / 13')
  for (const width of [320, 390, 1366]) {
    await page.setViewportSize({ width, height: 768 })
    expect(await n.evaluate(e => {
      const range = document.createRange()
      range.selectNodeContents(e)
      return range.getClientRects().length
    })).toBe(1)
  }
  await page.locator('#applyFocus').click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
})

test('Zuhause trennt Gegenstände und fünf gleich teure Landschaften', async ({ page }) => {
  await page.goto('./')
  await fundTestAccount(page)
  await page.locator('#petMenu').click()
  await page.locator('#adopt .primary').click()
  const lake = await scenery(page)
  await page.locator('#petMenu').click()
  await page.locator('[data-section=home]').click()
  await expect(page.locator('#item-ball')).toBeVisible()
  await expect(page.locator('#item-city')).toHaveCount(0)
  await page.locator('#landscapes').click()
  await expect(page.locator('#item-ball')).toHaveCount(0)
  await expect(page.locator('.goods-item')).toHaveCount(5)
  const views = new Set([lake])
  const balance = (await saved(page)).pet.coins
  for (const id of ['coast', 'orbit', 'city', 'snow', 'dusk']) {
    const button = page.locator('#item-' + id)
    await expect(button).toContainText('150')
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    views.add(await scenery(page))
    expect((await saved(page)).pet.life.active).toEqual([id])
  }
  expect(views.size).toBe(6)
  await page.locator('#item-coast').click()
  await page.locator('#item-coast').click()
  expect(await scenery(page)).toBe(lake)
  expect((await saved(page)).pet.coins).toBe(balance - 5 * 150)
})

test('Kurswahl steht direkt über der Aufgabenkarte', async ({ page }) => {
  await page.goto('./')
  const box = async (selector: string) => (await page.locator(selector).boundingBox())!
  for (const width of [320, 390, 451, 768, 1120, 1240, 1280, 1366, 1920]) {
    await page.setViewportSize({ width, height: 980 })
    const controls = await box('.workspace #planControls')
    const card = await box('.card')
    const gap = card.y - controls.y - controls.height
    expect(gap).toBeGreaterThan(0)
    expect(gap).toBeLessThanOrEqual(12)
    expect(controls.x).toBeCloseTo(card.x)
    expect(controls.width).toBeCloseTo(card.width)
    if (width >= 390) expect(controls.height).toBeLessThan(60)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('Schul-PC · Einstiegsniveau, einzelne Schwerpunkte und ganzer Kurs', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('./')
  const levels = page.locator('#levels button')
  await expect(levels).toHaveText(['Anfänger', 'Fortgeschritten', 'Profi'])
  await levels.nth(1).click()
  await expect(page.locator('#topicGroup')).toHaveText('Kombiaufgabe')
  await levels.nth(2).click()
  expect((await saved(page)).current).toMatchObject({ level: 2, id: 'if' })
  await page.locator('#focusTopics').click()
  const section = page.locator('.focus-group').first()
  await section.locator('summary').click()
  await section.locator('input[value=divide]').check()
  await section.locator('input[value=mod]').check()
  await expect(page.locator('#applyFocus')).toHaveText('Üben (2)')
  await page.locator('#applyFocus').click()
  const chosen = await saved(page)
  expect(chosen.plan.focus).toEqual(['divide', 'mod'])
  expect(chosen.current).toMatchObject({ id: 'divide', level: 2 })
  await page.locator('#answer').fill('999')
  await enter(page)
  await enter(page)
  await page.reload()
  expect((await saved(page)).current).toMatchObject({ id: 'divide', level: 1 })
  await expect(levels.last()).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#focusSummary')).toContainText('Modulo')
  await page.locator('#focusTopics').click()
  await section.locator('input[data-section-index]').check()
  await expect(page.locator('#applyFocus')).toHaveText('Üben (5)')
  await page.locator('#wholeCourse').click()
  await expect(page.locator('#focusSummary')).toBeHidden()
  expect((await saved(page)).plan.focus).toEqual([])
})

test('Schul-PC · Musterlösung bleibt auch nach Neuladen ohne Wertung', async ({ page }) => {
  await page.goto('./')
  await page.locator('#teacher').click()
  await page.locator('#reveal summary').click()
  await expect.poll(async () => (await saved(page)).current.revealed).toBe(true)
  await page.reload()
  const original = (await saved(page)).current
  await page.locator('#answer').fill(display(materialize(original).answer))
  await enter(page)
  await expect(page.locator('#feedback')).toContainText('ohne Wertung')
  await page.reload()
  expect((await saved(page)).turns).toBe(0)
  expect((await saved(page)).pet.wallet.pending).toBe(0)
  await enter(page)
  expect((await saved(page)).current.seed).not.toBe(original.seed)
})

test('Schul-PC · wiederholt 7 und Enter beim freien Üben ergibt keine Münzen', async ({ page }) => {
  await page.goto('./')
  await page.locator('#teacher').click()
  await page.locator('summary:has(.current-group)').click()
  await page.locator('[data-id=use]').click()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('7')
    await enter(page)
    await enter(page)
  }
  await expect(page.locator('#number')).toHaveText('Aufgabe 41')
  expect((await saved(page)).pet.coins).toBe(0)
})

test('Schul-PC · Landschaft bei deckender Seitenfarbe, Kontextverlust und Größenwechsel', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('./')
  const strip = () => page.screenshot({ clip: { x: 0, y: 0, width: 12, height: 640 } })
  const before = await strip()
  await page.addStyleTag({ content: 'html { background: white !important }' })
  expect((await strip()).equals(before)).toBe(true)
  const scene = page.locator('#scene')
  await scene.dispatchEvent('contextlost')
  await expect(scene).toBeHidden()
  const fallback = await strip()
  expect(fallback.equals(before)).toBe(false)
  const layer = await page.addStyleTag({ content: 'body::before { display:none !important }' })
  expect((await strip()).equals(fallback)).toBe(false)
  await layer.evaluate(el => el.parentNode!.removeChild(el))
  await scene.dispatchEvent('contextrestored')
  await expect(scene).toBeVisible()
  expect((await strip()).equals(before)).toBe(true)
  await page.setViewportSize({ width: 970, height: 600 })
  await expect.poll(() => scene.evaluate((el: HTMLCanvasElement) => el.width)).toBe(485)
  await page.setViewportSize({ width: 1366, height: 768 })
  await expect.poll(async () => (await strip()).equals(before)).toBe(true)
})

test('Schul-PC · auch ohne Canvas bleibt die Offline-Aufgabe mit Ersatzbild lösbar', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', { value: () => null }))
  await page.goto(pathToFileURL(resolve('dist/Java-Silent-Learning.html')).href)
  const background = await page.evaluate(() => getComputedStyle(document.body, '::before').backgroundImage)
  expect(background).toContain('data:image/svg+xml')
  await expect(page.locator('#petBar')).toBeHidden()
  await page.locator('#answer').fill(display(materialize((await saved(page)).current).answer))
  await enter(page)
  await expect(page.locator('#feedback.success')).toBeVisible()
})

test('Schul-PC · Wiese einrichten, Schlafplatz verschieben und auf zweitem Gerät laden', async ({ page, browser }) => {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.goto('./')
  await fundTestAccount(page)
  await page.locator('#levels button').nth(1).click()
  await page.locator('#petMenu').click()
  await page.locator('#adopt .primary').click()
  const original = await scenery(page)
  await page.locator('#petMenu').click()
  await page.locator('[data-section=home]').click()
  for (const id of ['hut', 'plant', 'basket', 'ball', 'lantern', 'lights', 'fire'])
    await page.locator('#item-' + id).click()
  await page.locator('#landscapes').click()
  await page.locator('#item-city').click()
  await page.locator('#objects').click()
  await page.locator('#arrangeStart').click()
  expect(await scenery(page)).not.toBe(original)
  const basket = page.locator('#place-basket')
  await basket.press('ArrowRight')
  const plant = page.locator('#place-plant')
  const bounds = (await plant.boundingBox())!
  const start = bounds.x + bounds.width / 2
  await page.mouse.move(start, bounds.y + 10)
  await page.mouse.down()
  await page.mouse.move(start - 120, bounds.y - 100, { steps: 4 })
  expect((await plant.boundingBox())!.y).toBeLessThan(bounds.y - 100)
  await expect(page.locator('#landing')).toBeVisible()
  await page.mouse.up()
  await expect(page.locator('#landing')).toBeHidden()
  expect((await plant.boundingBox())!.y).toBeCloseTo(bounds.y, 0)
  await expect(page.locator('#meadow [title]')).toHaveCount(0)
  await expect(page.locator('#place-lights')).toHaveAccessibleName(/^Lichterkette/)
  await page.locator('#place-lights').press('ArrowLeft')
  await page.locator('#arrangeDone').click()
  await expect(plant).toBeInViewport({ ratio: 1 })
  const p = await saved(page)
  expect(p.pet.life.spots.basket).toBe(35)
  expect(p.pet.life.spots.lights).toBe(85)
  expect(p.pet.life.spots.plant).toBeLessThan(75)
  const download = page.waitForEvent('download')
  await page.locator('#saveFile').click()
  const file = await (await download).path()
  const local = await browser.newPage({ offline: true, viewport: { width: 360, height: 720 } })
  try {
    await local.goto(pathToFileURL(resolve('dist/Java-Silent-Learning.html')).href)
    await local.locator('#file').setInputFiles(file)
    await local.locator('#apply').click()
    await local.reload()
    expect(await saved(local)).toEqual(p)
    await expect(local.locator('#meadow .prop')).toHaveCount(6)
    await expect(local.locator('#meadow .garland')).toBeVisible()
    await expect(local.locator('#companion')).toHaveAttribute('data-state', 'sleep')
    const positions = await local.locator('#meadow .prop:not(.bedding), #companion').evaluateAll(nodes =>
      nodes.map(el => el.getBoundingClientRect()).sort((a, b) => a.left - b.left).map(r => [r.left, r.right]))
    for (let i = 1; i < positions.length; i++) expect(positions[i][0]).toBeGreaterThanOrEqual(positions[i - 1][1] - 4)
    await local.locator('#companion').click()
    await expect(local.locator('#place-basket')).toBeVisible()
  } finally {
    await local.close()
  }
})

async function prepareMeadow(page: Page) {
  await page.setViewportSize({ width: 1366, height: 768 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.life.owned = p.pet.life.active = ['hut','lantern','fire','basket','plant','ball','lights','city']
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  await page.clock.runFor(64)
  return p
}

test('Beim Einrichten bleiben Haustier und Münzen frei, auch auf dem Handy', async ({ page }) => {
  await prepareMeadow(page)
  await page.locator('#petMenu').click()
  await page.locator('[data-section=home]').click()
  await page.locator('#arrangeStart').click()
  const menu = page.locator('#petMenu')
  await expect(menu).toBeVisible()
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await page.locator('#petBar').scrollIntoViewIfNeeded()
    const m = (await menu.boundingBox())!
    for (const id of ['plant','lights','basket']) {
      const prop = page.locator('#place-' + id)
      const b = (await prop.boundingBox())!
      await page.mouse.move(b.x + b.width/2, b.y + b.height/2)
      await page.mouse.down()
      await page.mouse.move(m.x + m.width/2, m.y + 1, { steps: 4 })
      await expect(prop).toHaveClass(/lifted/)
      const raised = (await prop.boundingBox())!
      expect(raised.x >= m.x + m.width || raised.y >= m.y + m.height).toBe(true)
      await page.mouse.up()
      await page.clock.runFor(550)
    }
    await page.locator('#arrangeReset').click()
  }
})

test('Die Laterne projiziert die animierte Silhouette vom Licht weg, auch auf der Wolke', async ({ page }) => {
  const p = await prepareMeadow(page)
  p.pet.life.owned = p.pet.life.active = ['lantern', 'crown']
  for (const pos of [4, 93]) {
    p.pet.life.spots = { lantern: pos }
    if (pos === 93) p.pet.transformation = { food: 'cloud', expiresAt: await page.evaluate(() => Date.now()+290000) }
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
    await page.reload()
    const lamp = page.locator('#place-lantern')
    await lamp.click()
    await page.clock.runFor(1550)
    await expect(lamp).toHaveAttribute('data-phase', 'shadow')
    const frames = new Set()
    for (let i = 0; i < 5; i++) {
      await page.clock.runFor(140)
      const projected = await page.locator('#yardEffects').evaluate((c: HTMLCanvasElement) => {
        const pixels = c.getContext('2d')!.getImageData(0,0,c.width,c.height).data
        let sum = 0, count = 0
        for (let j = 0; j < pixels.length; j += 4) {
          if (pixels[j] < 30 && pixels[j+3] > 245) { sum += (j/4) % c.width; count++ }
        }
        const pet = document.getElementById('companion')!.getBoundingClientRect()
        return { x: sum/count, center: pet.left + pet.width/2 - c.getBoundingClientRect().left }
      })
      expect((projected.x - projected.center) * (pos < 50 ? 1 : -1)).toBeGreaterThan(0)
      frames.add(await scenery(page, '#yardEffects'))
    }
    expect(frames.size).toBeGreaterThan(1)
  }
})

test('Schul-PC · nach dem Aufwachen direkt zwischen Hütte, Blume, Laterne, Lichtern und Feuer wechseln', async ({ page }) => {
  const p = await prepareMeadow(page)
  const pet = page.locator('#companion')
  const x = async () => (await pet.boundingBox())!.x
  const rest = await x()
  await page.locator('#place-hut').click()
  await page.clock.runFor(150)
  expect(await x()).toBe(rest)
  await page.clock.runFor(1800)
  await expect(page.locator('#place-hut')).toHaveAttribute('data-phase', 'window')
  expect(await x()).toBeLessThan(rest)
  await expect(pet.locator('canvas')).toHaveCSS('scale', '0')
  await page.clock.runFor(2700)
  await expect(page.locator('#yardEffects')).toBeHidden()
  const byHut = await x()
  await page.locator('#place-plant').click()
  await page.clock.runFor(150)
  expect(await x()).toBeGreaterThan(byHut + 30)
  await page.clock.runFor(1800)
  await expect(page.locator('#place-plant')).toHaveAttribute('data-phase', 'sniff')
  expect(await page.locator('#skyGlow').evaluate(e => +getComputedStyle(e).opacity)).toBeGreaterThan(.5)
  for (const [id, phase] of [['lantern','shadow'], ['lights','sparkle']]) {
    await page.locator('#place-' + id).click()
    await page.clock.runFor(2000)
    await expect(page.locator('#place-' + id)).toHaveAttribute('data-phase', phase)
    await expect(page.locator('#skyGlow')).toHaveCSS('opacity', '0')
    await expect(page.locator('#yardEffects')).toBeVisible()
  }
  const fire = page.locator('#place-fire')
  await fire.click()
  await page.clock.runFor(900)
  await expect(fire).toHaveAttribute('data-phase', 'raw')
  await page.clock.runFor(2100)
  await expect(fire).toHaveAttribute('data-phase', 'golden')
  await page.locator('#roast').click()
  await page.clock.runFor(850)
  await expect(fire).toHaveAttribute('data-phase', 'eating')
  await expect(page.locator('#roast')).toBeHidden()
  await page.clock.runFor(1200)
  await fire.click()
  await page.clock.runFor(6100)
  await expect(fire).toHaveAttribute('data-phase', 'burnt')
  await expect(page.locator('#roast')).toBeDisabled()
  await page.clock.runFor(9200)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  await expect(page.locator('#roast')).toBeHidden()
  expect(await saved(page)).toEqual(p)
})

test('Schul-PC · ein Schuss mit einem Flug und anschließendem Ausrollen ohne Rücksprung', async ({ page }) => {
  await prepareMeadow(page)
  const ball = page.locator('#place-ball')
  const start = (await ball.boundingBox())!
  const center = async () => {
    const b = (await ball.boundingBox())!
    return { x: b.x + b.width/2, y: b.y + b.height/2 }
  }
  const origin = await center()
  await ball.click()
  let prev = origin, flights = 0
  for (let i = 0; i < 42; i++) {
    await page.clock.runFor(100)
    const pos = await center()
    expect(pos.x).toBeGreaterThanOrEqual(prev.x - 1)
    if (pos.y < origin.y - 5 && prev.y >= origin.y - 5) flights++
    prev = pos
  }
  expect(flights).toBe(1)
  expect(prev.x).toBeGreaterThan(origin.x + 100)
  expect((await ball.boundingBox())!.y).toBeCloseTo(start.y, 0)
  await page.reload()
  expect((await center()).x).toBeCloseTo(prev.x, 0)
})

test('Schul-PC · Ball werfen, hinterherlaufen und am Ziel damit spielen', async ({ page }) => {
  await prepareMeadow(page)
  const ball = page.locator('#place-ball')
  const b = (await ball.boundingBox())!
  const pet = page.locator('#companion')
  const from = (await pet.boundingBox())!.x
  await page.mouse.move(b.x + b.width/2, b.y + b.height/2)
  await page.mouse.down()
  await page.mouse.move(b.x + 136, b.y - 100, { steps: 4 })
  expect((await ball.boundingBox())!.y).toBeLessThan(b.y - 90)
  await page.mouse.up()
  await expect(ball).toHaveClass(/airborne/)
  await page.clock.runFor(480)
  expect((await pet.boundingBox())!.x).toBeGreaterThan(from)
  await page.clock.runFor(2400)
  await expect(ball).not.toHaveClass(/airborne/)
  await expect(ball).toHaveAttribute('data-phase', 'playing')
  const savedSpot = (await saved(page)).pet.life.spots.ball
  expect(savedSpot).toBeDefined()
  await page.clock.runFor(3600)
  const landed = (await ball.boundingBox())!
  expect(landed.y).toBeCloseTo(b.y, 0)
  await page.reload()
  expect((await ball.boundingBox())!.x).toBeCloseTo(landed.x, 0)
})

test('Schul-PC · Automat wirft Pixelmotive aus, der Rennwagen hält an seinem neuen Platz', async ({ page }) => {
  const p = await prepareMeadow(page)
  p.pet.life.owned = p.pet.life.active = ['arcade','car','pillow','snow']
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  await page.locator('#place-arcade').click()
  await page.clock.runFor(1500)
  const frame = await scenery(page, '#yardEffects')
  await page.clock.runFor(500)
  expect(await scenery(page, '#yardEffects')).not.toBe(frame)
  const car = page.locator('#place-car')
  const start = (await car.boundingBox())!.x
  await car.click()
  await page.clock.runFor(1310)
  await expect(car).toHaveAttribute('data-phase', 'driving')
  await page.clock.runFor(700)
  await expect(car).toHaveAttribute('data-phase', 'parked')
  const parked = (await car.boundingBox())!.x
  expect(parked).toBeGreaterThan(start)
  await page.clock.runFor(2000)
  expect((await car.boundingBox())!.x).toBe(parked)
  await page.reload()
  expect((await car.boundingBox())!.x).toBe(parked)
})

test('Schul-PC · ohne Bewegung bleiben Feuer und Ball spielbar, Escape bricht das Umstellen ab', async ({ page }) => {
  const p = await prepareMeadow(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const ball = page.locator('#place-ball')
  const fire = page.locator('#place-fire')
  const b = (await ball.boundingBox())!
  const f = (await fire.boundingBox())!
  const lift = async () => {
    await page.mouse.move(b.x+12, b.y+12)
    await page.mouse.down()
    await page.mouse.move(f.x+f.width/2, f.y-80, { steps: 4 })
  }
  await lift()
  await page.keyboard.press('Escape')
  await page.mouse.up()
  expect((await ball.boundingBox())!.x).toBe(b.x)
  expect(await saved(page)).toEqual(p)
  await lift()
  await page.mouse.up()
  await expect(ball).not.toHaveClass(/airborne/)
  await expect(ball).toHaveAttribute('data-phase', 'playing')
  await page.clock.runFor(3500)
  const left = (await ball.boundingBox())!
  const right = (await fire.boundingBox())!
  expect(left.x + left.width <= right.x || right.x + right.width <= left.x).toBe(true)
  await fire.press('Enter')
  await page.clock.runFor(2200)
  await expect(fire).toHaveAttribute('data-phase', 'golden')
  await fire.press('Enter')
  await page.clock.runFor(200)
  await expect(fire).toHaveAttribute('data-phase', 'eating')
})

test('Schul-PC · das Tier läuft zurück zum selbst eingerichteten Schlafplatz', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install({ time: new Date('2026-01-01T12:00:00Z') })
  await page.clock.pauseAt(new Date('2026-01-01T12:00:10Z'))
  await page.goto('./')
  const p = await saved(page)
  p.pet.kind = 'cat'
  p.pet.name = 'Momo'
  p.pet.life.owned = p.pet.life.active = ['pillow', 'ball']
  p.pet.life.spots.pillow = 76
  await page.evaluate(([key, data]) => localStorage.setItem(key, data), [storageKey, JSON.stringify(p)])
  await page.reload()
  const pet = page.locator('#companion')
  const x = async () => (await pet.boundingBox())!.x
  const rest = await x()
  await page.locator('#place-ball').click()
  await page.clock.runFor(4500)
  await expect(page.locator('#yardEffects')).toBeHidden()
  const afterPlay = await x()
  expect(Math.abs(afterPlay - rest)).toBeGreaterThan(10)
  await page.clock.runFor(1000)
  expect(Math.abs(await x() - afterPlay)).toBeGreaterThan(10)
  await page.clock.runFor(10_000)
  await expect(pet).toHaveAttribute('data-state', 'sleep')
  expect(Math.abs(await x() - rest)).toBeLessThan(2)
  await expect(page.locator('#place-pillow')).toBeHidden()
})

test('Schul-PC · true/false direkt beim Klick werten, nach zwei Varianten weitergehen', async ({ page }) => {
  await page.goto('./')
  await page.locator('#focusTopics').click()
  await page.locator('.focus-group').filter({ hasText: 'Negation' }).locator('summary').click()
  for (const id of ['not', 'and']) await page.locator('#focusList input[value=' + id + ']').check()
  await page.locator('#applyFocus').click()
  const answers = new Set<boolean>()
  const formats = new Set<string>()
  for (let i = 1; i <= 2; i++) {
    await expect(page.locator('#topic')).toHaveText('Negation')
    const t = materialize((await saved(page)).current)
    answers.add(Boolean(t.answer))
    formats.add((t.code + t.query).replace(/[a-zA-Z]+/g, '_'))
    await expect(page.locator('#submit')).toBeHidden()
    const option = page.locator('#binary button').filter({ hasText: String(t.answer) })
    await option.click()
    await expect(page.locator('#feedback.success')).toBeVisible()
    await expect(option).toBeDisabled()
    await expect(page.locator('#submit')).toHaveText('Weiter')
    await expect(page.locator('#submit')).toBeFocused()
    expect((await saved(page)).turns).toBe(i)
    await page.reload()
    await expect(page.locator('#binary .correct')).toHaveText(String(t.answer))
    await enter(page)
  }
  expect(answers.size).toBe(2)
  expect(formats.size).toBe(2)
  await expect(page.locator('#topic')).toHaveText('Logisches Und')
  const t = materialize((await saved(page)).current)
  await page.locator('#binary button').filter({ hasText: String(!t.answer) }).click()
  await expect(page.locator('#feedback.error')).toBeVisible()
  await expect(page.locator('#binary .incorrect')).toHaveText(String(!t.answer))
  await expect(page.locator('#binary .correct')).toHaveText(String(t.answer))
  expect((await saved(page)).stats.and.wrong).toBe(1)
})

test('Schul-PC · Symbolauswahl per Touch sofort auswerten', async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 360, height: 720 }, hasTouch: true, offline: true })
  try {
    await page.goto(pathToFileURL(resolve('dist/Java-Silent-Learning.html')).href)
    await page.locator('#teacher').tap()
    await page.locator('summary').filter({ hasText: 'Flussdiagramme' }).tap()
    await page.locator('.jump[data-id=flowSymbols]').tap()
    await expect(page.locator('#submit')).toBeHidden()
    await page.locator('#binary button').first().tap()
    await expect(page.locator('#feedback')).toBeVisible()
    await expect(page.locator('#binary .correct')).toHaveCount(1)
    await expect(page.locator('#binary button:disabled')).toHaveCount(5)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(360)
    await page.locator('#submit').tap()
    await expect(page.locator('#number')).toHaveText('Aufgabe 2')
    await expect(page.locator('#submit')).toBeHidden()
  } finally {
    await page.close()
  }
})

test('Freies Üben wechselt bei Negation die Aufgabenform auch nach Fehlern und Überspringen', async ({ page }) => {
  await page.goto('./')
  await page.locator('#teacher').click()
  await page.locator('summary').filter({ hasText: 'Logik' }).click()
  await page.locator('.jump[data-id=not]').click()
  const recent: string[] = []
  for (let i = 0; i < 12; i++) {
    const current = await page.locator('#exercise').innerText()
    expect(recent).not.toContain(current)
    if (i) expect(current.replace(/[a-zA-Z]+/g, '_')).not.toBe(recent[0].replace(/[a-zA-Z]+/g, '_'))
    recent.unshift(current)
    recent.length = Math.min(5, recent.length)
    if (i % 3 === 0) await page.locator('#skip').click()
    else {
      await page.locator('#binary button').first().click()
      await expect(page.locator('#feedback')).toBeVisible()
      await page.locator('#submit').click()
    }
  }
})
