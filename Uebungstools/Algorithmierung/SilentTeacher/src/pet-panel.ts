import { meadow } from './meadow'
import { slot, type Item } from './pet-items'
import { companion } from './companion'
import type { Progress } from './learning'
import { close, panel } from './panels'
import { animals, minute, minutesLeft, transformations, type Animal, type Pet } from './pet'
import { petProgress } from './pet-items'
import { petStore, showChange, updateBalance } from './pet-store'
import { drawPet, pixels } from './pet-art'
import { el, escape, icon } from './view'

const preview = '<canvas width="32" height="26" aria-hidden="true"></canvas>'

export function petPanel(progress: () => Progress, persist: () => void, setScenery: (effect: Pet['transformation'], sky?: Item) => void) {
  const friend = companion(() => petProgress(progress()).known)
  const yard = meadow(persist, friend)
  const open = el('petMenu')
  const purse = el('purse')
  const modal = el<HTMLDialogElement>('modal')
  const magic = document.createElement('span')
  magic.id = 'activeMagic'
  open.append(magic)
  const kitten = el<HTMLCanvasElement>('kitten')
  drawPet(kitten, 'cat', 'idle')
  let current: Pet | undefined
  let timer: number | undefined
  let refreshShop: (() => void) | undefined

  function tick() {
    sync()
    refreshShop?.()
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick()
  })
  window.addEventListener('pageshow', tick)

  function sync(hard?: boolean) {
    const { pet } = progress()
    const { stage } = petProgress(progress())
    const now = Date.now()
    const minutes = minutesLeft(pet.transformation, now)
    window.clearTimeout(timer)
    if (pet.transformation && !minutes) {
      pet.transformation = null
      persist()
    }
    const effect = pet.transformation
    // Only wake the clock at the next visible minute boundary, including expiry.
    if (effect) timer = window.setTimeout(tick, effect.expiresAt - now - (minutes - 1) * minute)
    setScenery(pet.hidden ? null : effect, pet.hidden ? undefined : pet.life.active.find(key => slot(key) === 'sky'))
    const look = { stage, active: pet.life.active, effect: effect?.food, style: pet.kind ? pet.life.styles[pet.kind] : undefined }
    const changed = pet !== current
    if (changed) {
      current = pet
      kitten.hidden = !!pet.kind || pet.hidden
      open.setAttribute('aria-haspopup', pet.hidden && pet.kind ? 'false' : 'dialog')
      friend.show(pet.hidden ? null : pet.kind, pet.name, look)
    } else friend.update(look)
    magic.hidden = !effect || pet.hidden
    if (effect && !pet.hidden) {
      magic.title = transformations[effect.food].name + ' · Noch ' + minutes + (minutes === 1 ? ' Minute' : ' Minuten')
      magic.innerHTML = pixels(effect.food) + minutes + ' Min.'
      magic.setAttribute('aria-label', magic.title)
    } else {
      magic.replaceChildren()
      magic.removeAttribute('title')
      magic.removeAttribute('aria-label')
    }
    if (hard !== undefined) friend.difficulty(hard)
    if (changed) el('petLabel').innerHTML = !pet.kind ? 'Haustier wählen'
      : icon('paw') + (pet.hidden ? 'Haustier zeigen' : 'Haustier')
    el('trail').style.setProperty('--pet-size', [72, 77, 82, 87, 92, 96][stage] + 'px')
    yard.sync(pet)
    purse.hidden = pet.hidden || (!pet.kind && !pet.coins)
    updateBalance(purse, pet.coins, !changed && !modal.open)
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
        <div class="animals" role="group" aria-label="Haustier auswählen">
          ${Object.entries(animals).map(([id, label]) => `
            <button type="button" data-animal="${id}" aria-pressed="${selected === id}">${preview}${label}</button>`).join('')}
        </div>
        <label for="nickname">Name deines Haustiers</label>
        <input id="nickname" autocomplete="off" maxlength="20" value="${escape(pet.name)}" />
        <p>Tippe dein Haustier an, um es zu streicheln. Nach 15 Sekunden ohne Kontakt schläft es wieder ein.</p>
        <div class="actions">
          <button type="button" id="later">${pet.kind ? 'Zurück' : 'Ohne Haustier'}</button>
          <button class="primary">${pet.kind ? 'Übernehmen' : 'Auswählen'}</button>
        </div>
      </form>`)
    const name = el<HTMLInputElement>('nickname')
    if (pet.kind && pet.name === animals[pet.kind]) name.value = ''
    const buttons = el('adopt').querySelectorAll<HTMLButtonElement>('[data-animal]')
    name.placeholder = animals[selected]
    for (const button of buttons) {
      const kind = button.dataset.animal as Animal
      drawPet(button.querySelector('canvas')!, kind, 'idle', 0, { stage: 0, active: [], style: pet.life.styles[kind] })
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
    sync()
    // The backdrop covers the lower counter. Recap the whole visit once, including trips to the name editor.
    if (!modal.open) {
      const before = pet.coins
      modal.addEventListener('close', () => {
        refreshShop = undefined
        if (pet === current) showChange(purse, pet.coins - before)
      }, { once: true })
    }
    refreshShop = petStore(progress(), () => { persist(); sync() }, friend.interact, yard.arrange, () => {
      refreshShop = undefined
      choose(pet)
    }, () => {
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
