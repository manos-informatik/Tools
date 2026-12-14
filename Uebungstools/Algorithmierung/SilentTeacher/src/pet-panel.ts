import { companion } from './companion'
import type { Progress } from './learning'
import { close, panel } from './panels'
import { animals, buy, coinUnit, feed, foods, menu, reward, roundSize, type Animal, type Pet } from './pet'
import { drawPet, pixels } from './pet-art'
import { el, escape, icon } from './view'

const coin = pixels('coin')
const balance = (amount: number) => `${coin} ${amount}<span class="sr-only"> ${coinUnit(amount)}</span>`
const preview = '<canvas width="32" height="26" aria-hidden="true"></canvas>'

export function petPanel(progress: () => Progress, persist: () => void) {
  const friend = companion()
  const open = el('petMenu')
  const purse = el('purse')
  const kitten = el<HTMLCanvasElement>('kitten')
  drawPet(kitten, 'cat', 'idle')
  let current: Pet | undefined

  function sync() {
    const { pet, stats } = progress()
    if (pet !== current) {
      current = pet
      kitten.hidden = !!pet.kind || pet.hidden
      open.setAttribute('aria-haspopup', pet.hidden && pet.kind ? 'false' : 'dialog')
      el('petLabel').innerHTML = !pet.kind ? 'Haustier wählen'
        : icon('paw') + (pet.hidden ? 'Haustier zeigen' : 'Futterladen')
      friend.show(pet.hidden ? null : pet.kind, pet.name)
    }
    const learned = Object.values(stats).filter((s) => s.interval > 0).length
    el('trail').style.setProperty('--pet-size', Math.min(96, 72 + learned) + 'px')
    purse.hidden = pet.hidden || (!pet.kind && !pet.coins)
    if (purse.dataset.value !== String(pet.coins)) {
      purse.dataset.value = String(pet.coins)
      purse.innerHTML = balance(pet.coins)
    }
  }

  function apply() {
    persist()
    current = undefined
    sync()
    close()
    open.focus({ preventScroll: true })
  }

  function choose(pet: Pet) {
    let selected = pet.kind ?? 'cat'
    panel(pet.kind ? 'Haustier ändern' : 'Wähle dein Haustier', `
      <form id="adopt">
        <div class="animals" role="group" aria-label="Tier auswählen">
          ${Object.entries(animals).map(([id, label]) => `
            <button type="button" data-animal="${id}" aria-pressed="${selected === id}">${preview}${label}</button>`).join('')}
        </div>
        <label for="nickname">Name deines Haustiers</label>
        <input id="nickname" autocomplete="off" maxlength="20" value="${escape(pet.name)}" />
        <p>Tippe dein Tier an, um es zu streicheln. Nach 15 Sekunden ohne Kontakt schläft es wieder ein.</p>
        <div class="actions">
          <button type="button" id="later">${pet.kind ? 'Zurück' : 'Ohne Tier'}</button>
          <button class="primary">${pet.kind ? 'Übernehmen' : 'Auswählen'}</button>
        </div>
      </form>`)
    const name = el<HTMLInputElement>('nickname')
    if (pet.kind && pet.name === animals[pet.kind]) name.value = ''
    const buttons = el('adopt').querySelectorAll<HTMLButtonElement>('[data-animal]')
    name.placeholder = animals[selected]
    for (const button of buttons) {
      const kind = button.dataset.animal as Animal
      drawPet(button.querySelector('canvas')!, kind, 'idle')
      button.onclick = () => {
        selected = kind
        for (const b of buttons) b.setAttribute('aria-pressed', String(b === button))
        name.placeholder = animals[kind]
      }
    }
    el('later').onclick = () => {
      if (pet.kind) return shop(pet)
      pet.hidden = true
      apply()
    }
    el('adopt').onsubmit = (e) => {
      e.preventDefault()
      pet.name = name.value.trim() || animals[selected]
      pet.kind = selected
      pet.hidden = false
      apply()
    }
  }

  function shop(pet: Pet) {
    if (!pet.kind) return
    panel('Futterladen', `
      <div id="store">
        <div class="portrait">
          ${preview}
          <div><b>${escape(pet.name)}</b><small>${animals[pet.kind]}</small></div>
          <span class="coins" id="wallet"></span>
        </div>
        <p id="receipt" role="status">Kaufe Futter für dein Tier. Du kannst es auch später füttern.</p>
        ${menu.map((key) => {
          const food = foods[key]
          return `<div class="food" role="group" aria-label="${food.name}">
            ${pixels(key)}
            <div class="flavour">${food.name}<span aria-label="Freude ${food.joy} von 5" role="img">${pixels('heart').repeat(food.joy)}</span></div>
            <button class="secondary" id="buy-${key}" aria-label="${food.name} kaufen für ${food.price} Münzen">
              <span>Kaufen</span>${coin} ${food.price}
            </button>
            <button class="primary" id="feed-${key}"></button>
          </div>`
        }).join('')}
        <details>
          <summary>Wie verdiene ich Münzen?</summary>
          <p>Jede richtige Antwort bringt ${reward.correct} ${coinUnit(reward.correct)}. Sobald du ein Thema zum ersten Mal sicher beherrschst, bekommst du ${reward.topic} Münzen extra.</p>
          <p>Im freien Üben gibt es nach ${roundSize} richtigen Antworten ${reward.practice} Münzen zusätzlich. Du hast ${pet.practiceHits} von ${roundSize} geschafft.</p>
          <p>Fehler kosten keine Münzen. Dein Tier wächst mit deinem Fortschritt und kann jederzeit ohne Futter schlafen.</p>
        </details>
        <div class="actions">
          <button id="editPet" class="secondary">Haustier ändern</button>
          <button id="hidePet">Ausblenden</button>
        </div>
      </div>`)
    drawPet(el('store').querySelector('canvas')!, pet.kind, 'idle')
    function refresh() {
      el('wallet').innerHTML = balance(pet.coins)
      for (const key of menu) {
        el<HTMLButtonElement>('buy-' + key).disabled = pet.coins < foods[key].price
        const button = el<HTMLButtonElement>('feed-' + key)
        const count = pet.inventory[key]
        button.textContent = `Füttern (${count})`
        button.disabled = !count
        button.setAttribute('aria-label', `${foods[key].name} füttern, ${count} im Vorrat`)
      }
    }
    refresh()
    for (const key of menu) {
      el('buy-' + key).onclick = () => {
        if (!buy(pet, key)) return
        persist()
        sync()
        refresh()
        el('receipt').textContent = `${foods[key].name} gekauft. Du hast jetzt ${pet.inventory[key]} im Vorrat.`
        if (el<HTMLButtonElement>('buy-' + key).disabled) el('feed-' + key).focus()
      }
      el('feed-' + key).onclick = () => {
        if (!feed(pet, key)) return
        persist()
        close()
        friend.interact(key)
        el('companion').scrollIntoView({ block: 'nearest' })
      }
    }
    el('editPet').onclick = () => choose(pet)
    el('hidePet').onclick = () => {
      pet.hidden = true
      apply()
    }
  }

  open.onclick = () => {
    const { pet } = progress()
    if (!pet.kind) choose(pet)
    else if (pet.hidden) {
      pet.hidden = false
      apply()
    } else shop(pet)
  }
  return sync
}
