import { drawPet, paint, type Pose } from './pet-art'
import { items, type Look, type Place } from './pet-items'
import type { Animal } from './pet'
import { el } from './view'
import { ballKick } from './pet-motion'

export type Visit = {
  id: Place
  node: HTMLElement
  airborne: () => boolean
  park: (center: number) => void
}
type Actor = { kind: Animal; look: Look; center: number; size: number; direction: number }
type Frame = { pose: Pose; scale?: number; shift?: number }
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const ease = (n: number) => (1 - Math.cos(Math.PI * clamp(n))) / 2
const actions: Record<Place, string> = {
  ball: 'schießt den Ball', car: 'startet den Rennwagen', arcade: 'spielt am Automaten',
  plant: 'schnuppert an der Sonnenblume', lantern: 'macht ein Schattenspiel',
  fire: 'röstet einen Marshmallow', lights: 'lässt die Lichter tanzen', hut: 'schaut aus der Waldhütte',
  basket: 'kuschelt sich ins Körbchen', pillow: 'kuschelt sich ins Kissen', quilt: 'kuschelt sich in die Decke',
}

// Prefer the near side of a toy, unless that would cover a neighbouring item.
// Under the garland the pet can choose any clear spot between the bulbs.
export function approach(target: Visit, from: number, size: number, width: number) {
  const { node, id } = target
  const center = node.offsetLeft, w = node.offsetWidth
  const sign = center >= from + size/2 ? 1 : -1
  const gap = sign * (size*.4 + w*.44)
  const offsets = id === 'lights' ? [0, w*.2, -w*.2, w*.36, -w*.36]
    : node.classList.contains('bedding') ? [0] : [-gap, gap]
  const others = target.airborne() ? [] : [...node.parentElement!.querySelectorAll<HTMLElement>('.prop:not(.bedding)')]
  let best = Infinity, goal = from, facing = sign
  for (const dx of offsets) {
    const left = center + dx - size/2
    const clipped = Math.max(0, Math.min(width - size, left))
    let penalty = 2 * Math.abs(clipped - left)
    for (const other of others) {
      if (other === node) continue
      const distance = Math.abs(other.offsetLeft - (clipped + size/2))
      penalty += Math.max(0, (other.offsetWidth + size)/2 - distance)
    }
    if (penalty < best) {
      goal = clipped
      best = penalty
      facing = dx ? -Math.sign(dx) : sign
      if (!penalty) break
    }
  }
  return { goal, facing, center, size, width }
}

// One transparent stage above the meadow, shared by all interactions. Coordinates
// are in CSS pixels, measured from the left edge and up from the grass.
export function yardPlay() {
  const stage = el<HTMLCanvasElement>('yardEffects')
  const g = stage.getContext('2d')!
  const trail = el('trail')
  const roast = el<HTMLButtonElement>('roast')
  const label = roast.querySelector('span')!
  const status = el('petStatus')
  const light = el('skyGlow')
  const sprite = document.createElement('canvas')
  sprite.width = 32
  sprite.height = 34
  let visit: Visit | undefined
  let since = 0, taken = -1, parked = false
  let still = false
  let carFrom = 0, carTo = 0
  let kickFrom: number | undefined

  function stop() {
    if (!visit) return
    const node = visit.node
    node.style.removeProperty('translate')
    node.style.removeProperty('--angle')
    node.style.removeProperty('filter')
    node.classList.remove('playing')
    delete node.dataset.phase
    node.removeAttribute('aria-describedby')
    light.style.opacity = ''
    stage.hidden = roast.hidden = true
    delete trail.dataset.play
    visit = undefined
  }
  function take() {
    if (visit?.id !== 'fire' || roast.hidden || taken >= 0) return false
    const time = performance.now() - since
    if (time >= 5600) return false
    taken = time
    roast.hidden = true
    if (document.activeElement === document.body) visit.node.focus({ preventScroll: true })
    return true
  }
  roast.onclick = take

  function start(next: Visit, name: string, reduced: boolean) {
    stop()
    visit = next
    still = reduced
    const { id, node } = next
    since = performance.now()
    taken = -1
    parked = false
    kickFrom = undefined
    trail.dataset.play = id
    node.classList.add('playing')
    status.textContent = name + ' ' + actions[id] + '.'
    stage.hidden = false
    stage.width = trail.clientWidth
    stage.height = 164
    if (id === 'car') {
      carFrom = node.offsetLeft
      const dir = carFrom > stage.width * .67 ? -1 : 1
      node.classList.toggle('reverse', dir < 0)
      carTo = carFrom + dir * Math.min(stage.width * .32, 280)
    }
    if (id === 'fire') node.setAttribute('aria-describedby', 'roast')
  }
  function spot(x: number, y: number, radius: number, color: string) {
    const glow = g.createRadialGradient(x, -y, 0, x, -y, radius)
    glow.addColorStop(0, color)
    glow.addColorStop(1, color.slice(0, 7) + '00')
    g.fillStyle = glow
    g.fillRect(x - radius, -y - radius, radius * 2, radius * 2)
  }
  function box(x: number, y: number, width: number, height: number, color: string) {
    g.fillStyle = color
    g.fillRect(Math.round(x), -Math.round(y) - height, width, height)
  }
  function spark(x: number, y: number, n: number, color = '#ffefae') {
    box(x - n, y, 2*n+2, 2, color)
    box(x, y - n, 2, 2*n+2, color)
    box(x, y, 2, 2, '#fff')
  }
  function frame(actor: Actor): Frame | undefined {
    if (!visit) return
    const { node, id } = visit
    const elapsed = performance.now() - since
    const { kind, look, size, center, direction } = actor
    if (stage.width !== trail.clientWidth) stage.width = trail.clientWidth
    const width = stage.width
    g.setTransform(1, 0, 0, 1, 0, stage.height)
    g.imageSmoothingEnabled = false
    g.clearRect(0, -stage.height, width, stage.height)
    const x = node.offsetLeft, w = node.offsetWidth
    const t = still ? 1100 : elapsed
    const tick = Math.floor(t / 100)
    const phase = (value: string) => {
      if (node.dataset.phase === value) return
      node.dataset.phase = value
      if (id === 'fire') {
        const text = value === 'raw' ? 'Marshmallow · Nehmen' : value === 'golden' ? 'Goldbraun · Nehmen!'
          : value === 'burnt' ? 'Verbrannt' : 'Lecker!'
        label.textContent = text
        status.textContent = items.fire.name + ' · ' + text
        roast.disabled = value === 'burnt'
        roast.hidden = value === 'eating'
      }
    }
    const cheer: Pose = { face: 'bright', paw: 1, sparkle: true, rise: still ? 0 : tick % 3 }
    if (id === 'ball') {
      if (elapsed > 3100) return
      phase('playing')
      if (!still && elapsed < 180) return { pose: { paw: 2, face: 'open' } }
      if (kickFrom === undefined) {
        kickFrom = x / width
        const room = direction > 0 ? width - x : x
        const dir = room < Math.min(125, width*.3) ? -direction : direction
        // Reserve the actual free spot first, so clearing the animation cannot rewind the ball.
        visit.park(x + dir * Math.min(320, width*.34))
      }
      const progress = still ? 1 : clamp((elapsed - 180) / 1350)
      const kick = ballKick(progress)
      const offset = (kickFrom * width - node.offsetLeft) * (1-kick.distance)
      const height = kick.height * Math.min(86, width*.16)
      node.style.translate = offset + 'px ' + -height + 'px'
      node.style.setProperty('--angle', (2 * offset / w) + 'rad')
      if (progress < .1) spark(kickFrom * width, w + 3, 3)
      if (progress === 1) return { pose: cheer }
      return { pose: { paw: 1, reach: progress < .24 ? 3 : 1, face: 'bright' } }
    }
    if (id === 'car') {
      if (elapsed > 2150) return
      const dir = Math.sign(carTo - carFrom)
      const speed = clamp((elapsed - 450) / 850)
      const at = carFrom + (carTo - carFrom) * ease(speed)
      phase(speed === 1 ? 'parked' : speed ? 'driving' : 'revving')
      if (speed === 1 && !parked) {
        parked = true
        node.style.translate = ''
        visit.park(carTo)
      }
      if (!parked) {
        if (!still) node.style.translate = (at - x) + 'px ' + (speed ? 0 : -tick % 2 * 2) + 'px'
        for (let i = 0; i < 5; i++) {
          const length = 8 + (tick * 5 + i * 7) % 31
          box((still ? x : at) - dir * (w*.4 + 4*i) - (dir > 0 ? length : 0), 5+i*4, length, 2, i%2 ? '#ff7755' : '#ffe584')
        }
      } else spark(x, w*.6, 4)
      return { pose: parked ? cheer : { paw: 2, reach: 2, face: 'open' } }
    }
    if (id === 'arcade') {
      if (elapsed > 3450) return
      phase('arcade')
      const icons = ['meteor', 'cometBot', 'jewel', 'starFerry', 'meteor', 'cometBot'] as const
      spot(x, w, 52, '#76e5fa80')
      for (const [i, sprite] of icons.entries()) {
        const a = still ? .45 : (t - i*320) / 1740
        if (a < 0 || a >= 1) continue
        const dx = (i%2 ? -1 : 1) * (26 + (i%3)*36)
        const px = Math.max(14, Math.min(width-14, x + dx * (still ? 1 : a*1.6)))
        const y = w*.96 + (300 + i%3*42)*a*(1-a) - 25*a
        g.save()
        g.translate(Math.round(px), -Math.round(y))
        if (sprite === 'meteor') g.rotate(a * Math.PI * 2)
        paint(g, sprite, -10, -10, 2)
        g.restore()
        spark(px - 8, y - 14, tick % 3)
      }
      return { pose: { paw: tick%4 < 2 ? 1 : 2, reach: 2, face: 'bright', sway: tick%2 ? 1 : -1 } }
    }
    if (id === 'plant') {
      if (elapsed > 2800) return
      phase('sniff')
      const breath = Math.sin(t / 145)
      light.style.opacity = String(Math.sin(Math.PI * clamp(t / 2800)) ** 2)
      node.style.setProperty('--angle', (breath * 5) + 'deg')
      spot(x, w, 37, '#ffdc6088')
      for (let i = 0; i < 7; i++) {
        const a = (t / 1300 + i / 7) % 1
        spark(x + Math.sin(i*12 + a*3)*23, w + 60*a, i%3, '#ffdb4f')
      }
      return { pose: { face: breath > 0 ? 'closed' : 'wink', head: 9 + Math.round(2*breath), look: 1, reach: 2 } }
    }
    if (id === 'lantern') {
      if (elapsed > 3350) return
      phase('shadow')
      // Project a silhouette of this animal and its current accessories into the beam.
      const dir = x < width/2 ? 1 : -1
      const wall = x + dir * 65
      spot(x, w*.7, 42, '#ffcd67e0')
      spot(wall, 90, 72, '#ffe090d0')
      g.fillStyle = '#ffde8d4a'
      g.beginPath()
      g.moveTo(x, -w*.7)
      g.lineTo(wall - 41, -128)
      g.lineTo(wall + 41, -128)
      g.fill()
      const leap = Math.max(0, Math.sin(t/195))
      const paw = tick%5 < 3 ? 1 : 2
      drawPet(sprite, kind, { paw, rise: Math.round(5*leap), sway: tick%2 ? 1 : -1 }, tick, look)
      const shadow = sprite.getContext('2d')!
      shadow.save()
      shadow.globalCompositeOperation = 'source-in'
      shadow.fillStyle = '#170f29'
      shadow.fillRect(0,0,32,34)
      shadow.restore()
      g.drawImage(sprite, Math.round(wall-32), -127, 64, 68)
      return { pose: { paw, rise: Math.round(4*leap), face: 'open' } }
    }
    if (id === 'lights') {
      if (elapsed > 3200) return
      phase('sparkle')
      const wave = Math.sin(t/220)
      node.style.translate = '0 ' + wave*5 + 'px'
      node.style.setProperty('--angle', wave*3 + 'deg')
      for (let i = 0; i < 12; i++) {
        const px = x-w*.5 + (i+.5)*w/12
        const y = 75 + w*(i%3 === 1 ? .018 : .05) - wave*(5+(px-x)*.05)
        if ((i+tick)%4 !== 0) continue
        spot(px, y, 20, ['#ff96c8ef','#fff88af0','#59f7ffe0'][i%3])
        spark(px, y, 4)
      }
      return { pose: { face: 'bright', paw: 1, rise: Math.round(4 + 4*wave), sparkle: true } }
    }
    if (id === 'hut') {
      if (elapsed > 3750) return
      const fraction = Math.min(ease(t/640), ease((3600-t)/720))
      const door = x + w*.09
      phase(fraction >= 1 ? 'window' : t < 640 ? 'entering' : 'leaving')
      if (fraction >= 1) {
        const window = Math.max(18, Math.round(w*.36))
        const left = Math.round(x-w*.25-window/2)
        const bottom = Math.round(w*.135)
        spot(x-w*.25, bottom+window*.5, window, '#ffda64b0')
        box(left-2, bottom-2, window+4, window+4, '#a4592a')
        box(left, bottom, window, window, '#482748')
        drawPet(sprite, kind, { face: tick%9 === 1 ? 'wink' : 'open', paw: tick%2 ? 1 : 2, head: 10 }, tick, look)
        g.drawImage(sprite, kind === 'penguin' ? 6 : 10, 9 + tick%2, 22, 21, left, -bottom-window, window, window)
        box(left-3, bottom-3, window+6, 3, '#ffcc78')
      }
      return { pose: 'walk', scale: 1 - fraction, shift: (door-center) * fraction }
    }
    if (id === 'fire') {
      const result = Math.min(taken < 0 ? 5600 : taken, 5600)
      const finish = elapsed - result
      if (finish > 1650) return
      const burnt = taken < 0 && elapsed >= 5600
      const cooked = Math.min(elapsed, result) >= 1800
      phase(burnt ? 'burnt' : taken >= 0 ? 'eating' : cooked ? 'golden' : 'raw')
      const remove = taken < 0 ? 0 : still ? 1 : ease(finish / 520)
      const lower = still ? 1 : ease(t/440)
      const hand = center + direction * size*.33, mouth = size*.38 + (look.effect === 'cloud' ? 12 : 0)
      const foot = x - direction*w*.59
      const mx = x + (hand-x) * remove
      const my = w*.94 + (1-lower)*23 + (mouth-w*.94)*remove + Math.sin(remove*Math.PI)*18
      spot(x, w*.65, 43, '#ff90328c')
      for (let i=0; i<6; i++) {
        const f = (t/920 + i/6)%1
        box(x + Math.sin(i*5 + f*4)*w*.26, w*.68+f*46, 2, 3, f>.72 ? '#fa6436' : '#ffda77')
      }
      if (remove < 1) {
        for (let j=0; j<38; j++) {
          const a = j/37
          box(foot + (mx-foot)*a - 2, my*a, 4, 3, '#79321c')
          box(foot + (mx-foot)*a, my*a, 2, 2, '#d78b51')
        }
        box(mx-9, my-5, 18, 12, burnt ? '#171727' : '#a45427')
        box(mx-7, my-4, 14, 12, burnt ? '#342938' : cooked ? '#f49a39' : '#fff3df')
        box(mx-5, my+3, 10, 4, burnt ? '#664856' : cooked ? '#ffdb77' : '#ffffff')
      }
      if (!roast.hidden) {
        roast.style.left = Math.max(1, Math.min(width - roast.offsetWidth, x - roast.offsetWidth/2)) + 'px'
        roast.style.setProperty('--ready', clamp(elapsed / 5600)*100 + '%')
      }
      if (burnt) {
        for (let i=0; i<3; i++) {
          const a = (t / 960 + i / 3) % 1
          box(mx + 3*Math.sin(a*7), my + 8 + a*17, 4, 4, '#95888dcc')
        }
        return { pose: { face: 'drowsy', head: 13 } }
      }
      if (taken >= 0 && finish > 780) {
        paint(g, 'heart', center-8, -size-15, 2)
        if (cooked) for (const side of [-1, 1]) paint(g, 'heart', center-4 + side*17, -size-6)
        return { pose: cheer }
      }
      return { pose: taken >= 0 ? 'eat' : { paw: 2, reach: 2, face: 'open' } }
    }
    if (elapsed > 2100) return
    phase('nest')
    return { pose: { head: 13, back: 16, face: 'closed', sway: tick%2 ? 1 : -1 } }
  }
  return { start, frame, take, stop }
}
