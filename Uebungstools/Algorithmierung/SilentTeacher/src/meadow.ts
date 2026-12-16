import { items, movable, places, type Place } from './pet-items'
import { pixels } from './pet-art'
import type { Pet } from './pet'
import { el } from './view'

const beds: Place[] = ['basket', 'pillow', 'quilt']
const widths = { hut: 72, arcade: 50, lantern: 29, plant: 42, fire: 48, ball: 29, car: 64 }

export function meadow(save: () => void, rest: (center: number | null) => void, play: () => void) {
  const trail = el('trail')
  const field = el('meadow')
  const controls = el('arrange')
  let pet: Pet
  let signature = ''
  let editing = false
  let bed: Place | undefined
  let pieces: Place[] = []
  const position = (id: Place) => pet.life.spots[id] ?? places[id]
  const element = (id: Place) => el('place-' + id)

  // Keep the sleeping place free, even when two saved positions meet on a narrower screen.
  function layout() {
    const width = field.clientWidth
    if (!pieces.length || !width) return
    const list: { id?: Place; x: number; w: number }[] = pieces.map(id => ({
      id, x: position(id) * width / 100, w: id === bed ? 76 : widths[id as keyof typeof widths],
    }))
    if (!bed) list.push({ x: width * .31, w: 76 })
    list.sort((a, b) => a.x - b.x)
    const total = list.reduce((sum, item) => sum + item.w + 8, 0)
    const scale = Math.min(1, width / total)
    let edge = 0
    for (const piece of list) {
      piece.w = (piece.w + 8) * scale
      piece.x = Math.max(edge, piece.x - piece.w / 2)
      edge = piece.x + piece.w
    }
    edge = width
    for (const piece of list.reverse()) {
      edge = Math.min(piece.x, edge - piece.w)
      const center = edge + piece.w / 2
      if (piece.id === bed) rest(center)
      if (!piece.id) continue
      const node = element(piece.id)
      node.style.left = center + 'px'
      node.style.width = piece.w - 6 * scale + 'px'
    }
  }
  new ResizeObserver(layout).observe(field)
  function piece(id: Place) {
    const node = document.createElement('button')
    node.id = 'place-' + id
    node.className = 'prop' + (id === bed ? ' bedding' : '')
    node.innerHTML = pixels(id)
    node.title = items[id].name + ' · Ziehen oder mit den Pfeiltasten verschieben'
    node.setAttribute('aria-label', node.title)
    let origin: number | undefined
    let dragged = false
    const move = (value: number) => {
      pet.life.spots[id] = Math.max(0, Math.min(100, Math.round(value)))
      layout()
    }
    node.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return
      node.setPointerCapture(e.pointerId)
      origin = e.clientX
      dragged = false
    }
    node.onpointermove = e => {
      if (origin === undefined || !node.hasPointerCapture(e.pointerId)) return
      if (!dragged && Math.abs(e.clientX - origin) < 4) return
      dragged = true
      move((e.clientX - field.getBoundingClientRect().left) * 100 / field.clientWidth)
    }
    node.onlostpointercapture = () => {
      origin = undefined
      if (dragged) save()
    }
    node.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      move(position(id) + (e.key === 'ArrowLeft' ? -5 : 5))
      save()
    }
    node.onclick = e => {
      if (editing || (e.detail && dragged)) return
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const path = id === 'car' ? ['translateX(0)', 'translateX(-22px)', 'translateX(0)']
          : id === 'ball' ? ['translateY(0)', 'translateY(-28px) rotate(140deg)', 'translateY(0) rotate(360deg)']
          : ['scale(1)', 'scale(1.13)', 'scale(1)']
        node.querySelector('svg')!.animate(path.map(transform => ({ transform })), { duration: 700, easing: 'ease-in-out' })
      }
      play()
    }
    return node
  }
  function edit(on: boolean) {
    editing = on
    trail.classList.toggle('editing', on)
    controls.hidden = !on
    if (on) {
      field.querySelector('button')?.focus()
      el('petBar').scrollIntoView({ block: 'nearest' })
    } else el('petMenu').focus({ preventScroll: true })
  }
  el('arrangeDone').onclick = () => edit(false)
  el('arrangeReset').onclick = () => {
    pet.life.spots = {}
    layout()
    save()
  }
  document.addEventListener('keydown', e => {
    if (editing && e.key === 'Escape' && !document.querySelector('dialog[open]')) edit(false)
  })
  function sync(next: Pet) {
    const active = next.hidden || !next.kind ? [] : next.life.active
    const key = active.join(',')
    if (pet === next && key === signature) return
    if (editing) edit(false)
    pet = next
    signature = key
    bed = beds.find(k => active.includes(k))
    pieces = active.filter(movable).filter(k => !beds.includes(k) || k === bed)
    field.replaceChildren(...pieces.map(piece))
    if (active.includes('lights')) {
      const lights = document.createElement('div')
      lights.className = 'garland'
      lights.innerHTML = pixels('lights').repeat(4)
      field.append(lights)
    }
    trail.classList.toggle('decorated', !!field.childElementCount)
    if (!pieces.length) rest(null)
    else layout()
  }
  return { sync, arrange: () => edit(true) }
}
