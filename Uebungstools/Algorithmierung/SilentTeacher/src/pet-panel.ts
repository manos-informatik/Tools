import { companion } from './companion'
import type { Progress } from './learning'
import { close, panel } from './panels'
import { animals, transformations, type Animal, type Food, type Pet } from './pet'
import { petProgress } from './pet-items'
import { balance, petStore } from './pet-store'
import { drawPet, pixels } from './pet-art'
import { el, escape, icon } from './view'

const preview = '<canvas width="32" height="26" aria-hidden="true"></canvas>'

export function petPanel(progress: () => Progress, persist: () => void, setScenery: (food?: Food) => void) {
  const friend = companion()
  const open = el('petMenu')
  const purse = el('purse')
  const magic = document.createElement('span')
  magic.id = 'activeMagic'
  open.append(magic)
  const kitten = el<HTMLCanvasElement>('kitten')
  drawPet(kitten, 'cat', 'idle')
  let current: Pet | undefined

  function sync(hard?: boolean) {
    const { pet } = progress()
    const { stage } = petProgress(progress())
    const effect = pet.transformation
    setScenery(pet.hidden ? undefined : effect?.food)
    const look = { stage, active: pet.life.active, effect: effect?.food }
    const changed = pet !== current
    if (changed) {
      current = pet
      kitten.hidden = !!pet.kind || pet.hidden
      open.setAttribute('aria-haspopup', pet.hidden && pet.kind ? 'false' : 'dialog')
      friend.show(pet.hidden ? null : pet.kind, pet.name, look)
    } else friend.update(look)
    magic.hidden = !effect || pet.hidden
    if (effect && !pet.hidden) {
      magic.title = transformations[effect.food].name + ' · Noch ' + effect.left + (effect.left === 1 ? ' Aufgabe' : ' Aufgaben')
      magic.innerHTML = pixels(effect.food) + effect.left + '<span class="sr-only"> · ' + magic.title + '</span>'
    }
    if (hard !== undefined) friend.difficulty(hard)
    if (changed) el('petLabel').innerHTML = !pet.kind ? 'Haustier wählen'
      : icon('paw') + (pet.hidden ? 'Haustier zeigen' : 'Mein Tier')
    el('trail').style.setProperty('--pet-size', [72, 77, 82, 87, 92, 96][stage] + 'px')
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
    petStore(progress(), () => { persist(); sync() }, friend.interact, () => choose(pet), () => {
      pet.hidden = true
      apply()
    })
  }

  open.onclick = () => {
    const { pet } = progress()
    if (!pet.kind) choose(pet)
    else if (pet.hidden) {
      pet.hidden = false
      apply()
    } else shop(pet)
  }
  return { sync, react: friend.react }
}
