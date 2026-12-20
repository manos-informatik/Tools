import { items, movable, places, type Place } from './pet-items'
import { pixels } from './pet-art'
import type { Pet } from './pet'
import type { companion } from './companion'
import { el } from './view'

const beds: Place[] = ['basket', 'pillow', 'quilt']
const widths = { hut: 72, arcade: 50, lantern: 29, plant: 42, fire: 48, ball: 29, car: 64 }
const limit = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x))

type Piece = { id?: Place; x: number; w: number }
// Reserve each footprint, including the sleeping pet. Two passes let a row
// slide up to either edge without changing the order or stacking objects.
export function fitRow(list: Piece[], width: number) {
  list.sort((a, b) => a.x - b.x)
  const total = list.reduce((sum, item) => sum + item.w + 8, 0)
  // The actual sleeping animal doesn't shrink with the furniture.
  const bed = list.find(item => !item.id || beds.includes(item.id))
  const reserve = bed && width >= bed.w + 8 ? bed.w + 8 : 0
  const scale = total > width ? Math.max(0, width - reserve) / (total - reserve) : 1
  let edge = 0
  for (const piece of list) {
    piece.w = (piece.w + 8) * (reserve && piece === bed ? 1 : scale)
    piece.x = Math.max(edge, piece.x - piece.w / 2)
    edge = piece.x + piece.w
  }
  edge = width
  for (let i = list.length - 1; i >= 0; i--) {
    const piece = list[i]
    edge = Math.min(piece.x, edge - piece.w)
    piece.x = edge + piece.w / 2
    piece.w -= 6 * (reserve && piece === bed ? 1 : scale)
  }
  return list
}

type Friend = Pick<ReturnType<typeof companion>, 'visit' | 'interruptVisit' | 'bed' | 'firelight'>

export function meadow(save: () => void, friend: Friend) {
  const trail = el('trail')
  const field = el('meadow')
  const landing = el('landing')
  const controls = el('arrange')
  const menu = el('petMenu')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let pet: Pet
  let signature = ''
  let editing = false
  let bed: Place | undefined
  let pieces: Place[] = []
  let held: HTMLElement | undefined
  let cancelDrag: (() => void) | undefined
  let finishFlight: (() => void) | undefined
  const position = (id: Place) => pet.life.spots[id] ?? places[id]
  const element = (id: Place) => el('place-' + id)
  // On narrow screens the menu is above the meadow. Keep airborne objects
  // below it too, including the small enlargement while dragging.
  function ceiling() {
    const bar = menu.getBoundingClientRect()
    return bar.bottom <= field.getBoundingClientRect().top ? bar.bottom + 5 : 4
  }

  function layout() {
    const width = field.clientWidth
    if (!width || !pieces.length) return
    const list: Piece[] = []
    const size = Math.max(76, el('companion').offsetWidth)
    for (const id of pieces) {
      const x = position(id) * width / 100
      if (id === 'lights') {
        const node = element(id)
        const r = node.offsetWidth / 2
        if (held !== node) node.style.left = limit(x, r, width-r) + 'px'
      } else list.push({ id, x, w: id === bed ? size : widths[id as keyof typeof widths] })
    }
    if (!bed) list.push({ x: width * .31, w: size })
    for (const piece of fitRow(list, width)) {
      if (piece.id === bed) friend.bed(piece.x)
      if (!piece.id) continue
      const node = element(piece.id)
      if (node === held || node.classList.contains('airborne')) {
        landing.style.left = piece.x + 'px'
        landing.style.width = piece.w + 'px'
        continue
      }
      node.style.left = piece.x + 'px'
      node.style.width = piece.w + 'px'
    }
    friend.firelight()
  }
  const observer = new ResizeObserver(layout)
  observer.observe(field)
  observer.observe(el('companion'))

  function park(id: Place, center: number) {
    if (!field.clientWidth) return
    pet.life.spots[id] = limit(Math.round(center * 100 / field.clientWidth), 0, 100)
    layout()
    save()
  }
  function play(id: Place, node: HTMLElement) {
    friend.visit({ id, node, airborne: () => node.classList.contains('airborne'), park: x => park(id, x) })
  }

  // The throw uses the recent pointer velocity. Small integration steps keep
  // gravity, friction and rebounds stable across different display refresh rates.
  function toss(node: HTMLElement, x: number, height: number, vx: number, vy: number) {
    const radius = node.offsetWidth / 2
    const maxY = Math.max(0, node.getBoundingClientRect().top - ceiling() - radius * .42)
    let rotation = 0, animation = 0
    const start = performance.now()
    let last = start
    node.classList.add('airborne')
    function land() {
      cancelAnimationFrame(animation)
      node.classList.remove('airborne')
      node.style.translate = ''
      node.style.removeProperty('--angle')
      finishFlight = undefined
      park('ball', x)
    }
    finishFlight = land
    function step(now: number) {
      let dt = Math.max(0, now - last)
      last = now
      if (now - start > 2400 || !field.clientWidth) return land()
      while (dt > 0) {
        const ms = Math.min(10, dt)
        dt -= ms
        vy -= .0026*ms
        x += vx*ms
        height += vy*ms
        const wall = field.clientWidth - radius
        if (x < radius || x > wall) {
          x = limit(x, radius, wall)
          vx = 0
        }
        if (height > maxY) {
          height = maxY
          vy *= -.38
        }
        if (height <= 0) {
          height = 0
          vy = Math.abs(vy) < .12 ? 0 : -vy*.52
          vx *= vy ? .8 : Math.pow(.987, ms)
        }
        rotation += vx*ms/radius
      }
      if (!height && !vy && Math.abs(vx) < .025) return land()
      node.style.left = x + 'px'
      node.style.translate = '0 ' + -height + 'px'
      node.style.setProperty('--angle', rotation + 'rad')
      animation = requestAnimationFrame(step)
    }
    animation = requestAnimationFrame(step)
    play('ball', node)
  }

  function piece(id: Place) {
    const node = document.createElement('button')
    const lights = id === 'lights'
    node.id = 'place-' + id
    node.className = lights ? 'garland' : 'prop' + (id === bed ? ' bedding' : '')
    node.innerHTML = pixels(id).repeat(lights ? 4 : 1)
    if (id === 'fire') node.innerHTML += pixels('fire',1) + pixels('fire',2)
    node.setAttribute('aria-label', items[id].name + ' · Zum Spielen antippen · ' +
      (id === 'ball' ? 'Mit Schwung werfen' : 'Zum Verschieben anheben') + ' oder mit ← und → verschieben')
    let origin: { x: number; y: number; center: number; top: number; saved?: number } | undefined
    let history: { x: number; y: number; time: number }[] = []
    let x = 0, lift = 0, dragged = false

    node.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0 || held) return
      node.setPointerCapture(e.pointerId)
      const box = node.getBoundingClientRect()
      origin = { x: e.clientX, y: e.clientY, center: node.offsetLeft, top: box.top, saved: pet.life.spots[id] }
      dragged = false
      history = [{ x: e.clientX, y: e.clientY, time: e.timeStamp }]
    }
    node.onpointermove = e => {
      if (!origin || !node.hasPointerCapture(e.pointerId)) return
      const dx = e.clientX - origin.x, dy = origin.y - e.clientY
      if (!dragged) {
        if (Math.hypot(dx, dy) < 5) return
        finishFlight?.()
        friend.interruptVisit()
        dragged = true
        held = node
        cancelDrag = () => drop(true)
        node.getAnimations().forEach(a => a.cancel())
        node.classList.add('lifted')
        landing.hidden = lights
      }
      const radius = node.offsetWidth * .535
      x = limit(origin.center + dx, radius, field.clientWidth - radius)
      lift = limit(dy, 0, Math.max(0, origin.top - ceiling() - node.offsetHeight * .04))
      node.style.left = x + 'px'
      node.style.translate = '0 ' + -lift + 'px'
      pet.life.spots[id] = limit(Math.round(x * 100 / field.clientWidth), 0, 100)
      layout()
      history.push({ x: e.clientX, y: e.clientY, time: e.timeStamp })
      while (history.length > 2 && e.timeStamp - history[0].time > 110) history.shift()
    }
    function drop(cancel: boolean, event?: PointerEvent) {
      if (!origin) return
      const before = origin
      origin = undefined
      if (!dragged) return
      held = cancelDrag = undefined
      node.classList.remove('lifted')
      landing.hidden = true
      node.style.translate = ''
      if (cancel) {
        if (before.saved === undefined) delete pet.life.spots[id]
        else pet.life.spots[id] = before.saved
        layout()
        return
      }
      if (event && !editing && id === 'ball') {
        const from = history[0]
        const ms = Math.max(38, event.timeStamp-from.time)
        const quick = event.timeStamp - history[history.length-1].time < 100
        const vx = quick ? limit((event.clientX-from.x)/ms, -1.32, 1.32) : 0
        const vy = quick ? limit((from.y-event.clientY)/ms, -.85, .95) : 0
        if (lift > 12 || Math.hypot(vx, vy) > .27) {
          if (reduced.matches) {
            park(id, x)
            play(id, node)
          } else toss(node, x, lift, vx, vy)
          return
        }
      }
      park(id, x)
      if (!reduced.matches && lift > 0) {
        node.animate([{ translate: (x - node.offsetLeft) + 'px ' + -lift + 'px' }, { translate: '0 0' }],
          { duration: Math.min(520, Math.sqrt(lift) * 26), easing: 'cubic-bezier(.45,0,.9,.55)' })
      }
    }
    node.onpointerup = e => drop(false, e)
    node.onpointercancel = node.onlostpointercapture = () => drop(true)
    node.onkeydown = e => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      finishFlight?.()
      friend.interruptVisit()
      park(id, (position(id) + (e.key === 'ArrowLeft' ? -5 : 5)) * field.clientWidth / 100)
    }
    node.onclick = e => {
      if (editing || (e.detail && dragged)) return
      finishFlight?.()
      play(id, node)
    }
    return node
  }
  function edit(on: boolean) {
    cancelDrag?.()
    finishFlight?.()
    friend.interruptVisit()
    editing = on
    menu.inert = on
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
    if (e.key !== 'Escape') return
    if (cancelDrag) cancelDrag()
    else if (editing && !document.querySelector('dialog[open]')) edit(false)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelDrag?.()
      finishFlight?.()
    }
  })
  function sync(next: Pet) {
    const active = next.hidden || !next.kind ? [] : next.life.active
    const key = active.join(',')
    if (pet === next && key === signature) return
    cancelDrag?.()
    finishFlight?.()
    if (editing) edit(false)
    friend.interruptVisit()
    pet = next
    signature = key
    bed = beds.find(k => active.includes(k))
    pieces = active.filter(movable).filter(k => !beds.includes(k) || k === bed)
    field.replaceChildren(...pieces.map(piece))
    friend.firelight()
    trail.classList.toggle('decorated', !!field.childElementCount)
    if (!pieces.length) friend.bed(null)
    else layout()
  }
  return { sync, arrange: () => edit(true) }
}
