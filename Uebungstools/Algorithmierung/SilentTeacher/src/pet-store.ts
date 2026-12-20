import { concept } from './catalog'
import { achievements } from './achievements'
import { awardList, showcase } from './award-view'
import type { Progress } from './learning'
import { panel, close } from './panels'
import { animals, buy, coinUnit, durationMinutes, feed, foods, menu, minutesLeft,
  transformations, type Food } from './pet'
import { pixels, type Sprite } from './pet-art'
import { itemKeys, items, petProgress, stages, topicXp, trickKeys, tricks, unlocked, useItem, wearable, movable,
  landscapePrice, slot, type Trick } from './pet-items'
import { petScene } from './pet-scene'
import { dressing } from './dressing'
import { pages as discoveries, sceneFor } from './secrets'
import { el, escape, icon } from './view'

const coin = pixels('coin')

export function updateBalance(counter: HTMLElement, amount: number, animate = true) {
  const previous = counter.dataset.value
  if (previous === String(amount) && animate) return
  counter.dataset.value = String(amount)
  counter.innerHTML = `${coin} ${amount}<span class="sr-only"> ${coinUnit(amount)}</span>`
  if (animate && previous !== undefined) showChange(counter, amount - Number(previous))
}

export function showChange(counter: HTMLElement, delta: number) {
  if (!delta || counter.hidden) return
  counter.querySelector('.coin-change')?.remove()
  const badge = document.createElement('span')
  badge.className = 'coin-change ' + (delta > 0 ? 'gain' : 'spend')
  badge.setAttribute('aria-hidden', 'true')
  badge.textContent = (delta > 0 ? '+' : '−') + Math.abs(delta).toLocaleString('de-DE')
  counter.append(badge)
  // Reduced motion keeps the amount visible for the same short time without moving it.
  window.setTimeout(() => badge.remove(), 1100)
}

const pages = {
  food: ['Zauberfutter', 'star'], gear: ['Zubehör', 'crown'], home: ['Zuhause', 'hut'],
  tricks: ['Tricks', 'spark'], awards: ['Erfolge', 'medal'],
} as const
type Section = keyof typeof pages
const sections = Object.keys(pages) as Section[]
const trickIcons: Record<Trick, Sprite> = {
  hello: 'heart', paw: 'gold', hide: 'ruby', transform: 'butterfly', compare: 'ball', switch: 'lantern',
  choose: 'apple', jump: 'spark', collect: 'comet', dance: 'note', route: 'flow', finale: 'crown',
}

export function petStore(p: Progress, save: () => void, eat: (food: Food, levelUp?: string) => void, arrange: () => void, edit: () => void, hide: () => void) {
  const { pet } = p
  if (!pet.kind) return
  const { life } = pet
  const { learned, xp, stage, progress, known } = petProgress(p)
  const next = stages[stage + 1]
  panel('Haustier', `
    <div id="store">
      <div class="portrait">
        <b>${escape(pet.name)}</b>
        <span>${animals[pet.kind]} · ${stages[stage].name}</span>
        <span class="coins" id="wallet"></span>
      </div>
      <div class="habitat">
        <button id="clearing" aria-label="Mit ${escape(pet.name)} spielen" title="Mit deinem Haustier spielen">
          <canvas aria-hidden="true"></canvas>
          <span id="actName">Spielen</span>
        </button>
        <button class="showcase" id="homeAwards" aria-label="Ausgestellte Abzeichen ändern">${showcase(p)}</button>
      </div>
      <button id="growth" title="Erfahrungspunkte, Stufen und Tricks">
        <span>${next ? 'Nächste Stufe · ' + next.name : 'Alle Stufen erreicht'}</span>
        <progress value="${xp}" max="${next?.at ?? xp}" aria-label="Erfahrungspunkte"></progress>
        <span>${next ? xp + ' / ' + next.at : xp} XP</span>
      </button>
      <div class="pet-nav" role="group" aria-label="Bereich wählen">
        ${sections.map(id => `<button data-section="${id}">${pixels(pages[id][1])}<span>${pages[id][0]}</span></button>`).join('')}
      </div>
      <div id="homeTabs" role="group" aria-label="Bereich anpassen" hidden>
        <button id="objects">Gegenstände</button>
        <button id="landscapes">Landschaften</button>
        <button id="wear">Anziehen</button>
        <button id="appearance">Aussehen</button>
        <button id="badges">Abzeichen</button>
        <button id="book">Entdeckerbuch</button>
      </div>
      <div id="shelf">
        <p id="receipt" role="status"></p>
        <div id="goods"></div>
        <div class="actions">
          <button id="editPet" class="secondary">Haustier ändern</button>
          <button id="hidePet">Ausblenden</button>
        </div>
        <label class="quiet"><input id="quiet" type="checkbox" ${life.quiet ? 'checked' : ''}> Hintergrundanimationen ausschalten</label>
      </div>
    </div>`)
  const scene = petScene(el('clearing').querySelector('canvas')!, pet, stage, el('actName'))
  el<HTMLInputElement>('quiet').onchange = () => {
    life.quiet = el<HTMLInputElement>('quiet').checked
    save()
    scene.refresh()
  }
  let stopPreview: (() => void) | undefined
  const modal = el<HTMLDialogElement>('modal')
  modal.addEventListener('close', scene.stop, { once: true })
  modal.addEventListener('close', () => stopPreview?.(), { once: true })
  el('clearing').onclick = scene.interact
  el('editPet').onclick = () => {
    stopPreview?.()
    modal.removeEventListener('close', scene.stop)
    scene.stop()
    edit()
  }
  el('hidePet').onclick = hide
  const receipt = el('receipt'), goods = el('goods')
  const tab = (section: Section) => el('store').querySelector<HTMLButtonElement>(`[data-section="${section}"]`)!
  function refresh() {
    updateBalance(el('wallet'), pet.coins)
  }
  let updateFood: (() => void) | undefined
  function foodShop() {
    function row(key: Food) {
      const food = foods[key]
      return `<div class="food" role="group" aria-label="${food.name}">
        ${pixels(key)}
        <div class="flavour">${food.name}
          <span>+${food.xp} XP</span>
          <small>${transformations[key].description}</small>
        </div>
        <button class="secondary" id="buy-${key}" aria-label="${food.name} kaufen für ${food.price} Münzen">
          <span>Kaufen</span>${coin} ${food.price}
        </button>
        <button class="primary" id="feed-${key}"></button>
      </div>`
    }
    goods.innerHTML = menu.map(row).join('') + `
      <details>
      <summary>Wie verdiene ich Münzen?</summary>
      <p>Eine richtige Antwort merkt 1, 2 oder 3 Münzen vor. Löse eine Aufgabe mit einem anderen Ergebnis, um beide Beträge zu bekommen.</p>
      <p>Beim fünften Treffer in Folge erhältst du 5 Münzen extra, beim zehnten 10. Das erste Sichern eines Themas bringt 10 Münzen. Mit Musterlösung zählt die Aufgabe nicht.</p>
      <p>Vorgemerkt · ${pet.wallet.pending} · Serie ${pet.wallet.run} / 10</p>
      <p>Fehler kosten nichts. Dein Haustier kann jederzeit ohne Futter schlafen.</p>
    </details>`
    function stock() {
      const effect = pet.transformation
      for (const key of menu) {
        el<HTMLButtonElement>('buy-' + key).disabled = pet.coins < foods[key].price
        const button = el<HTMLButtonElement>('feed-' + key)
        button.closest('.food')!.classList.toggle('enchanted', key === effect?.food)
        const count = pet.inventory[key]
        const action = effect ? (key === effect.food ? 'Erneuern' : 'Wechseln') : 'Füttern'
        button.textContent = `${action} (${count})`
        button.disabled = !count
        button.setAttribute('aria-label', `${foods[key].name} ${action.toLowerCase()}, ${count} im Vorrat`)
      }
    }
    updateFood = () => {
      const effect = pet.transformation
      receipt.textContent = effect
        ? `${transformations[effect.food].name} · Noch ${minutesLeft(effect)} Min. Wechseln ersetzt den Effekt.`
        : `Jede Portion verzaubert dein Haustier und die Landschaft für ${durationMinutes} Minuten. Die XP bleiben.`
      stock()
    }
    updateFood()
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
        eat(key, next && petProgress(p).stage > stage ? next.name : undefined)
        el('companion').scrollIntoView({ block: 'nearest' })
      }
    }
  }

  function outfit(gear: boolean, landscapes = false) {
    el('objects').setAttribute('aria-pressed', String(!landscapes))
    el('landscapes').setAttribute('aria-pressed', String(landscapes))
    el('shelf').scrollTop = 0
    receipt.textContent = gear ? 'Gekauftes Zubehör kannst du jederzeit an- und ablegen.'
      : landscapes ? `Jede Landschaft kostet einmalig ${landscapePrice} Münzen. Deaktiviere sie für den ursprünglichen Bergsee.`
      : 'Tippe unten auf der Wiese einen Gegenstand an. Ziehe ihn zum Umstellen oder wirf den Ball mit Schwung.'
    const keys = itemKeys.filter(key => gear ? wearable(key) : landscapes ? slot(key) === 'sky' : movable(key))
    function list() {
      const movableItems = !gear && !landscapes && life.active.some(movable)
      goods.innerHTML = (movableItems ? '<button id="arrangeStart" class="secondary">Spielwiese einrichten</button>' : '') + '<div class="pet-grid">' + keys.map(key => {
        const item = items[key]
        const owned = life.owned.includes(key) || unlocked(key, learned)
        const on = life.active.includes(key)
        const action = owned ? (landscapes ? (on ? 'Deaktivieren' : 'Aktivieren')
          : on ? gear ? 'Ablegen' : 'Wegpacken' : gear ? 'Anziehen' : 'Aufstellen')
          : 'at' in item ? `Ab ${item.at} Themen` : `Kaufen ${coin} ${item.price}`
        return `<button class="goods-item" id="item-${key}" ${owned ? `aria-pressed="${on}"` : ''}
            ${!owned && (!item.price || item.price > pet.coins) ? 'disabled' : ''}>
          ${pixels(key)}<strong>${item.name}</strong><span>${action}</span>
        </button>`
      }).join('') + '</div>'
      if (movableItems) el('arrangeStart').onclick = () => {
        close()
        arrange()
      }
      for (const key of keys) {
        el('item-' + key).onclick = () => {
          if (!useItem(pet, key, learned)) return
          save()
          refresh()
          scene.refresh()
          const on = life.active.includes(key)
          const status = landscapes ? (on ? 'aktiviert' : 'deaktiviert')
            : on ? (gear ? 'angezogen' : 'aufgestellt') : (gear ? 'abgelegt' : 'weggepackt')
          receipt.textContent = `${items[key].name} ${status}.`
          if (on && !landscapes) scene.play(key)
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
    goods.innerHTML = `<p>Jedes erstmals gesicherte Thema bringt ${topicXp} Erfahrungspunkte (XP).
      Dein Haustier hat ${learned * topicXp} XP durch Lernen und ${life.foodXp} XP durch Zauberfutter gesammelt.</p>
      <div class="stages">${stages.map((s, i) => `
      <span class="${i <= stage ? 'reached' : ''}" ${i === stage ? 'aria-current="step"' : ''}>
        <b>${s.at} XP</b>${s.name}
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

  function showAwards() {
    const all = achievements(p)
    const n = all.filter(a => a.earned).length
    receipt.textContent = n === all.length
      ? 'Alle Abschnitte geschafft! Wähle die Abzeichen, die du ausstellen möchtest.'
      : `${n} von ${all.length} Abzeichen. Sichere jedes Thema eines Abschnitts einmal, um sein Abzeichen zu erhalten.`
    goods.innerHTML = `<div id="awardList"></div>
      <p class="gold-hearts">${pixels('gold')} <strong>${life.gold}</strong>
        Für jedes erneut gesicherte Thema gibt es ein goldenes Herz.</p>`
    awardList(p, el('awardList'), el('homeAwards'), save)
  }

  function tabs(ids: string[]) {
    el('homeTabs').hidden = !ids.length
    for (const b of el('homeTabs').querySelectorAll('button')) {
      b.hidden = !ids.includes(b.id)
      b.setAttribute('aria-pressed', String(b.id === ids[0]))
    }
  }
  function select(key: Section) {
    stopPreview?.()
    updateFood = undefined
    tabs(key === 'home' ? ['objects','landscapes'] : key === 'gear' ? ['wear','appearance'] :
      key === 'awards' ? ['badges','book'] : [])
    for (const id of sections) tab(id).setAttribute('aria-pressed', String(id === key))
    if (key === 'food') foodShop()
    else if (key === 'tricks') showTricks()
    else if (key === 'awards') showAwards()
    else outfit(key === 'gear')
    el('shelf').scrollTop = 0
  }
  for (const id of sections) tab(id).onclick = () => select(id)
  el('objects').onclick = () => outfit(false)
  el('wear').onclick = () => select('gear')
  el('appearance').onclick = () => {
    stopPreview?.()
    tabs(['appearance','wear'])
    el('shelf').scrollTop = 0
    stopPreview = dressing(pet, learned, stage, () => { save(); scene.refresh() })
  }
  el('badges').onclick = () => select('awards')
  el('book').onclick = () => {
    tabs(['book','badges'])
    const found = discoveries.filter(id => life.discoveries[id] === 3)
    receipt.textContent = found.length + ' von ' + discoveries.length + ' entdeckt. Löse mit der passenden Kombination drei Aufgaben richtig. Fehler kosten keinen Fortschritt.'
    goods.innerHTML = '<div class="trick-list">' + discoveries.map(id => {
      const entry = sceneFor(id)
      const known = found.includes(id)
      return `<button id="story-${id}" ${known ? '' : 'disabled'}>
        ${pixels(entry.prop ?? 'spark')}<span><strong>${known ? entry.name : 'Unentdeckt'}</strong>
        <small>${entry.hint}</small></span><span>${known ? 'Abspielen' : (life.discoveries[id] ?? 0) + ' / 3'}</span></button>`
    }).join('') + '</div>'
    el('shelf').scrollTop = 0
    for (const id of found) el('story-' + id).onclick = () => {
      scene.replay(id)
      el('clearing').scrollIntoView({ block: 'nearest' })
    }
  }
  el('landscapes').onclick = () => outfit(false, true)
  el('growth').onclick = () => select('tricks')
  el('homeAwards').onclick = () => {
    select('awards')
    tab('awards').focus({ preventScroll: true })
  }
  refresh()
  select('food')
  let active = pet.transformation
  return () => {
    if (!active) return
    active = pet.transformation
    if (!active) scene.refresh()
    updateFood?.()
  }
}
