import { concept } from './catalog'
import type { Progress } from './learning'
import { panel, close } from './panels'
import { animals, buy, coinUnit, feed, foods, menu, reward, roundSize, type Food } from './pet'
import { pixels, type Sprite } from './pet-art'
import { itemKeys, items, openChest, petProgress, stages, treasureKeys, treasures, trickKeys,
  tricks, unlocked, useItem, wearable, type Treasure, type Trick } from './pet-items'
import { petScene } from './pet-scene'
import { el, escape, icon } from './view'

const coin = pixels('coin')
export const balance = (amount: number) => `${coin} ${amount}<span class="sr-only"> ${coinUnit(amount)}</span>`
const pages = {
  food: ['Futter', 'apple'], gear: ['Zubehör', 'crown'], home: ['Zuhause', 'hut'],
  tricks: ['Tricks', 'spark'], loot: ['Schätze', 'chest'],
} as const
type Section = keyof typeof pages
const sections = Object.keys(pages) as Section[]
const trickIcons: Record<Trick, Sprite> = {
  hello: 'heart', paw: 'gold', hide: 'ruby', transform: 'butterfly', compare: 'ball', switch: 'lantern',
  choose: 'apple', jump: 'spark', collect: 'comet', dance: 'note', finale: 'crown',
}

export function petStore(p: Progress, save: () => void, eat: (food: Food) => void, edit: () => void, hide: () => void) {
  const { pet } = p
  if (!pet.kind) return
  const { life } = pet
  const { learned, stage, hits, progress, known } = petProgress(p)
  const next = stages[stage + 1]
  panel('Mein Haustier', `
    <div id="store">
      <div class="portrait">
        <b>${escape(pet.name)}</b>
        <span>${animals[pet.kind]} · ${stages[stage].name}</span>
        <span class="coins" id="wallet"></span>
      </div>
      <button id="clearing" aria-label="Mit ${escape(pet.name)} spielen" title="Mit deinem Tier spielen">
        <canvas aria-hidden="true"></canvas>
        <span id="actName">Spielen</span>
      </button>
      <button id="growth" title="Entwicklung und Tricks">
        <span>${next ? 'Nächste Stufe · ' + next.name : 'Alle Stufen erreicht'}</span>
        <progress value="${learned}" max="${next?.at ?? 72}"></progress>
        <span>${learned} / ${next?.at ?? 72} Themen</span>
      </button>
      <div class="pet-nav" role="group" aria-label="Bereich wählen">
        ${sections.map(id => `<button data-section="${id}">${pixels(pages[id][1])}<span>${pages[id][0]}</span></button>`).join('')}
      </div>
      <div id="shelf">
        <p id="receipt" role="status"></p>
        <div id="goods"></div>
        <div class="actions">
          <button id="editPet" class="secondary">Haustier ändern</button>
          <button id="hidePet">Ausblenden</button>
        </div>
      </div>
    </div>`)
  const scene = petScene(el('clearing').querySelector('canvas')!, pet, stage, el('actName'))
  const modal = el<HTMLDialogElement>('modal')
  modal.addEventListener('close', scene.stop, { once: true })
  el('clearing').onclick = scene.interact
  el('editPet').onclick = () => {
    modal.removeEventListener('close', scene.stop)
    scene.stop()
    edit()
  }
  el('hidePet').onclick = hide
  const receipt = el('receipt'), goods = el('goods')
  const tab = (section: Section) => el('store').querySelector<HTMLButtonElement>(`[data-section="${section}"]`)!
  function refresh() {
    el('wallet').innerHTML = balance(pet.coins)
    const n = petProgress(p).chests
    tab('loot').classList.toggle('has-loot', n > 0)
    tab('loot').setAttribute('aria-label', n ? `Schätze, ${n} zum Öffnen` : 'Schätze')
  }
  function foodShop() {
    receipt.textContent = 'Kaufe Futter für dein Tier oder füttere es aus deinem Vorrat.'
    goods.innerHTML = menu.map(key => {
      const food = foods[key]
      return `<div class="food" role="group" aria-label="${food.name}">
        ${pixels(key)}
        <div class="flavour">${food.name}<span aria-label="Freude ${food.joy} von 5" role="img">${pixels('heart').repeat(food.joy)}</span></div>
        <button class="secondary" id="buy-${key}" aria-label="${food.name} kaufen für ${food.price} Münzen">
          <span>Kaufen</span>${coin} ${food.price}
        </button>
        <button class="primary" id="feed-${key}"></button>
      </div>`
    }).join('') + `<details>
      <summary>Wie verdiene ich Münzen?</summary>
      <p>Jede richtige Antwort bringt ${reward.correct} ${coinUnit(reward.correct)}. Für ein erstmals sicheres Thema gibt es ${reward.topic} Münzen extra.</p>
      <p>Im freien Üben gibt es nach ${roundSize} richtigen Antworten ${reward.practice} Münzen zusätzlich. Du hast ${pet.practiceHits} von ${roundSize} geschafft.</p>
      <p>Fehler kosten nichts. Dein Tier kann jederzeit ohne Futter schlafen.</p>
    </details>`
    function stock() {
      for (const key of menu) {
        el<HTMLButtonElement>('buy-' + key).disabled = pet.coins < foods[key].price
        const button = el<HTMLButtonElement>('feed-' + key)
        const count = pet.inventory[key]
        button.textContent = `Füttern (${count})`
        button.disabled = !count
        button.setAttribute('aria-label', `${foods[key].name} füttern, ${count} im Vorrat`)
      }
    }
    stock()
    for (const key of menu) {
      el('buy-' + key).onclick = () => {
        if (!buy(pet, key)) return
        save()
        refresh()
        stock()
        receipt.textContent = `${foods[key].name} gekauft. Du hast jetzt ${pet.inventory[key]} im Vorrat.`
        if (el<HTMLButtonElement>('buy-' + key).disabled) el('feed-' + key).focus()
      }
      el('feed-' + key).onclick = () => {
        if (!feed(pet, key)) return
        save()
        close()
        eat(key)
        el('companion').scrollIntoView({ block: 'nearest' })
      }
    }
  }

  function outfit(gear: boolean) {
    receipt.textContent = gear ? 'Gekauftes Zubehör kannst du jederzeit an- und ablegen.'
      : 'Tippe zum Spielen auf dein Tier oder auf einen Gegenstand in der Landschaft.'
    const keys = itemKeys.filter(key => wearable(key) === gear)
    function list() {
      goods.innerHTML = '<div class="pet-grid">' + keys.map(key => {
        const item = items[key]
        const owned = life.owned.includes(key) || unlocked(key, learned)
        const on = life.active.includes(key)
        const action = owned ? (on ? gear ? 'Ablegen' : 'Wegpacken' : gear ? 'Anziehen' : 'Aufstellen')
          : 'at' in item ? `Ab ${item.at} Themen` : `Kaufen ${coin} ${item.price}`
        return `<button class="goods-item" id="item-${key}" ${owned ? `aria-pressed="${on}"` : ''}
            ${!owned && (!item.price || item.price > pet.coins) ? 'disabled' : ''}>
          ${pixels(key)}<strong>${item.name}</strong><span>${action}</span>
        </button>`
      }).join('') + '</div>'
      for (const key of keys) {
        el('item-' + key).onclick = () => {
          if (!useItem(pet, key, learned)) return
          save()
          refresh()
          scene.refresh()
          const on = life.active.includes(key)
          const status = on ? (gear ? 'angezogen' : 'aufgestellt') : (gear ? 'abgelegt' : 'weggepackt')
          receipt.textContent = `${items[key].name} ${status}.`
          if (on) scene.play(key)
          list()
          el('item-' + key).focus({ preventScroll: true })
          el('clearing').scrollIntoView({ block: 'nearest' })
        }
      }
    }
    list()
  }

  function showTricks() {
    receipt.textContent = `${known.length} von ${trickKeys.length} Tricks gelernt. Sichere die Themen, um weitere Tricks zu lernen.`
    goods.innerHTML = `<div class="stages">${stages.map((s, i) => `
      <span class="${i <= stage ? 'reached' : ''}" ${i === stage ? 'aria-current="step"' : ''}>
        <b>${s.at}</b>${s.name}
      </span>`).join('')}</div>
      <div class="trick-list">${trickKeys.map(key => {
        const trick = tricks[key]
        const missing = trick.ids.filter(id => !p.stats[id].interval)
        const tip = missing.length ? 'Noch offen · ' + concept(missing[0]).title : trick.name
        return `<button id="trick-${key}" title="${escape(tip)}" ${missing.length ? 'disabled' : ''}>
          ${pixels(trickIcons[key])}
          <span><strong>${trick.name}</strong><small>${trick.topic}</small></span>
          <span>${missing.length ? progress(key) + ' / ' + trick.ids.length : 'Vorführen ' + icon('next')}</span>
        </button>`
      }).join('')}</div>`
    for (const key of known) el('trick-' + key).onclick = () => {
      scene.play(key)
      el('clearing').scrollIntoView({ block: 'nearest' })
      receipt.textContent = `${pet.name} zeigt dir „${tricks[key].name}“.`
    }
  }

  function loot() {
    const { chests } = petProgress(p)
    const filled = treasureKeys.filter(key => life.finds[key]).length
    receipt.textContent = 'Nach 5 Treffern gibt es Futter, nach 10 ein Sammelstück. Dann geht es von vorn los.'
    goods.innerHTML = `<div class="chest">
      ${pixels('chest')}
      <span><strong>${chests ? (life.opened % 2 ? 'Sammeltruhe' : 'Futtertruhe') : 'Nächste Truhe'}</strong>
      <small>${chests ? chests + ' zum Öffnen' : hits % 5 + ' / 5 Treffer'}</small></span>
      <button id="openChest" class="primary" ${chests ? '' : 'disabled'}>Öffnen</button>
    </div>
    <div class="album-title"><strong>Sammlung · ${filled} / ${treasureKeys.length}</strong><span>${pixels('gold')} ${life.gold}</span></div>
    <div class="album">${treasureKeys.map(key => `<div class="${life.finds[key] ? '' : 'missing'}">${pixels(key)}
      <span>${treasures[key]}${(life.finds[key] ?? 0) > 1 ? ' × ' + life.finds[key] : ''}</span></div>`).join('')}</div>
    <p>Für jedes erneut gesicherte Thema erhältst du ein goldenes Herz. Fehler und Pausen kosten nichts.</p>`
    el('openChest').onclick = () => {
      const prize = openChest(p)
      if (!prize) return
      save()
      refresh()
      loot()
      const name = Object.hasOwn(foods, prize) ? foods[prize as Food].name : treasures[prize as Treasure]
      receipt.textContent = `${name} gefunden! ${Object.hasOwn(foods, prize) ? 'Im Futtervorrat abgelegt.' : 'In deiner Sammlung abgelegt.'}`
      el('actName').textContent = name
      scene.play('prize', prize)
      if (petProgress(p).chests) el('openChest').focus({ preventScroll: true })
      else tab('loot').focus({ preventScroll: true })
      el('clearing').scrollIntoView({ block: 'nearest' })
    }
  }

  function select(key: Section) {
    for (const id of sections) tab(id).setAttribute('aria-pressed', String(id === key))
    if (key === 'food') foodShop()
    else if (key === 'tricks') showTricks()
    else if (key === 'loot') loot()
    else outfit(key === 'gear')
    el('shelf').scrollTop = 0
  }
  for (const id of sections) tab(id).onclick = () => select(id)
  el('growth').onclick = () => select('tricks')
  refresh()
  select('food')
}
