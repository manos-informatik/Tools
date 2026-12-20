import { vista } from './vista'
import { sceneFor, type Discovery } from './secrets'
import { showDiscovery } from './story'
import type { Food, Pet } from './pet'
import { lanternProjection } from './lantern'
import { drawPet, paint, type Pose, type Sprite } from './pet-art'
import { activities, ballKick, frameMs, pastimes, performances, recline, sequence, settleFrames, type Pastime } from './pet-motion'
import { items, tricks, type Item, type Trick } from './pet-items'

type Action = Pastime | Trick | Item
const width = 192, height = 54
const bedding: Item[] = ['pillow', 'basket', 'quilt']
const napAction = (action?: Action) => action === 'hut' || bedding.some(key => action === key)
const targets: Partial<Record<Item, [number, number, number]>> = {
  arcade: [34, 30, 14], car: [130, 42, 10],
  hut: [32, 30, 16], lantern: [56, 38, 7], basket: [73, 40, 10], pillow: [73, 40, 10],
  quilt: [72, 43, 10], ball: [130, 42, 9], plant: [150, 38, 8], fire: [166, 39, 9],
}

// Paint the still scenery once. The pet and its props move in front of this layer.
function clearing(g: CanvasRenderingContext2D, active: Item[], effect?: Food) {
  const dusk = active.includes('dusk'), snow = active.includes('snow'), city = active.includes('city')
  let seed = 113
  const rand = (max: number) => Math.floor(((seed = seed * 16807 % 2147483647) / 2147483647) * max)
  const rect = (x: number, y: number, w: number, h: number, fill: string | CanvasGradient) => {
    g.fillStyle = fill
    g.fillRect(x, y, w, h)
  }
  const sky = g.createLinearGradient(0, 0, 0, 38)
  const coast = active.includes('coast'), orbit = active.includes('orbit')
  const colors = orbit ? ['#100d32','#483178','#ffb3cf'] : coast ? ['#1e2b50','#ba5e82','#ffca7c']
    : city ? ['#120f36', '#62249a', '#ff69ab'] : dusk ? ['#543969', '#d66972', '#ffbc6e']
    : snow ? ['#18244d', '#2c6888', '#95e5f7'] : ['#111e48', '#344986', '#f69492']
  colors.forEach((c, i) => sky.addColorStop(i / 2, c))
  rect(0, 0, width, height, sky)
  if (snow) for (let x = 0; x < width; x++) {
    const y = Math.round(8 + 4 * Math.sin(x / 14) + 2 * Math.cos(x / 7))
    for (let j = 0; j < 11; j++) rect(x, y - j, 1, 1, `rgba(79,255,190,${(11 - j) / 22})`)
  }
  for (let i = 0; i < 56; i++) rect(rand(width), rand(22), 1, 1, i % 4 ? '#dbf0ff65' : '#fdfbf4')
  if (coast || orbit) vista(g, orbit, width, 34, 42)
  else {
    const mx = 139
    const halo = g.createRadialGradient(mx, 11, 1, mx, 11, 17)
    halo.addColorStop(0, dusk ? '#ffda80b0' : '#84d8ff80')
    halo.addColorStop(1, '#ffffff00')
    rect(mx - 17, -6, 34, 34, halo)
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
      if (x*x + y*y < 38 && (dusk || (x-3)**2 + (y+2)**2 >= 32)) rect(mx+x, 11+y, 1, 1, dusk ? '#ffed91' : '#fffad6')
    }
    function pine(x: number, y: number, h: number, color: string) {
      rect(x, y - h, 1, h, color)
      for (let i = 1; i < h - 2; i++) {
        const w = Math.floor(i * .21 + i % 5 * .35)
        rect(x - w, y - h + i, 2*w + 1, 1, color)
      }
    }
    for (let x = 0; x < width; x++) {
      const y = Math.floor(21 + 5 * Math.sin(x/12) + 2 * Math.cos(x/4)) + rand(2)
      rect(x, y, 1, 38-y, dusk ? '#944567' : snow ? '#5786ac' : '#33406e')
      if (snow) rect(x, y, 1, 1 + rand(3), '#c3ebff')
      const edge = Math.floor(29 + 3 * Math.cos(x / 18))
      rect(x, edge, 1, 38-edge, dusk ? '#613258' : '#193359')
      if (rand(3) === 0) pine(x, edge + 1, 3 + rand(7), dusk ? '#613258' : '#193359')
    }
    if (city) {
      for (let x = 0; x < width; x += 10) {
        const top = 10 + rand(16)
        const light = ['#62e3ff', '#ff809b', '#a88eff'][rand(3)]
        rect(x, top, 9, 34 - top, '#211747')
        rect(x, top, 9, 1, light)
        rect(x+7, top, 1, 34-top, '#413574')
        for (let y = top+3; y < 33; y += 3)
          for (let i = 1; i < 7; i += 3) if (rand(3)) rect(x+i, y, 2, 1, light)
      }
    }
    rect(0, 34, width, 8, city ? '#51277a' : dusk ? '#a85678' : '#346a97')
    for (let i = 0; i < 74; i++) rect(rand(width), 34+rand(8), rand(8)+1, 1, '#ffffff28')
    for (let i = 0; i < 10; i++) rect(mx-6+rand(10), 34+rand(8), rand(6)+1, 1, '#fff3ba78')
    for (let i = 0; i < 28; i++) {
      const x = rand(52)
      pine(i % 2 ? x : width-x, 42, rand(12) + Math.floor((52-x)/2), dusk ? '#3d2547' : '#0e2842')
    }
  }
  rect(0, 41, width, 13, snow ? '#92bfda' : dusk ? '#80415a' : '#155560')
  rect(0, 47, width, 7, snow ? '#597fa9' : dusk ? '#572c47' : '#123447')
  for (let x = 0; x < width; x++) {
    rect(x, 41 - rand(3), 1, 2 + rand(2), snow ? '#e5faff' : dusk ? '#f59657' : '#57be91')
    rect(x, 46 - rand(2), 1, rand(2)+1, '#192f4e62')
    if (rand(4) === 0) rect(x, 43 + rand(10), 2, 1, '#bde7fb4d')
    if (rand(6) === 0) {
      const h = 2 + rand(4)
      rect(x, 54-h, 1, h, '#13283b')
      rect(x, 54-h, 1, 1, ['#ffcc6a','#ff8994','#a5f7ff'][rand(3)])
    }
  }
  // Keep the enchantment in the sky, behind the lights and clear of the furniture.
  if (effect === 'rainbow') {
    const bands = ['#ff96caaa', '#ffcc76bb', '#96ffccbb', '#8cbeffaa']
    for (let x = 0; x < width; x++) {
      const top = Math.round(6 + 4*Math.sin(x/17))
      bands.forEach((color, i) => rect(x, top+i, 1, 1, color))
    }
  } else if (effect) {
    for (const [x, y] of [[11, 6], [60, 9], [83, 4], [113, 8], [165, 6], [181, 11]]) {
      if (effect === 'cloud') {
        rect(x-6, y+1, 14, 3, '#def7ff')
        rect(x-3, y-1, 7, 3, '#fff')
        rect(x-4, y+4, 10, 1, '#a3c8ed')
      } else if (effect === 'magicBerry') {
        rect(x-2, y-2, 5, 5, '#eb80ff66')
        rect(x-1, y-1, 3, 3, '#f790ff')
        rect(x, y, 1, 1, '#fff')
      } else paint(g, effect === 'ice' ? 'flake' : 'spark', x-3, y-3)
    }
  }
  if (active.includes('hut')) paint(g, 'hut', 18, 14, 2)
  if (active.includes('arcade')) paint(g, 'arcade', 21, 6, 2)
  if (active.includes('plant')) paint(g, 'plant', 143, 30)
  if (active.includes('lantern')) paint(g, 'lantern', 52, 32)
  if (active.includes('lights')) for (let x = 1; x < width; x += 16) paint(g, 'lights', x, 0)
}

// Both scenes use the same positions, measured from the pet's starting point (96, 46).
export function drawTrick(g: CanvasRenderingContext2D, action: Trick, tick: number) {
  const t = tick / (performances[action].length - 1)
  const arc = Math.sin(t * Math.PI)
  let x = 96, flip = false
  const show = (id: Sprite, x: number, y: number, scale = 1) => paint(g, id, x, y, scale)
  switch (action) {
    case 'hello': case 'paw': show('heart', 110, 15-6*arc); break
    case 'hide':
      if (t<.22 || t>.68) show('ruby', 117, t<.22 ? 31 : 31-20*arc)
      show('grass', 115, 38)
      break
    case 'transform': show(t<.35?'apple':t<.65?'crystal':'butterfly',113,24-14*arc); break
    case 'compare':
      show('ball',65,38)
      show('ball',125,30,2)
      if (t > .38) {
        x += 12 * Math.min(1, arc * 1.8)
        flip = t > .8
      }
      break
    case 'switch': {
      const lit = tick % 8 >= 4
      if (lit) {
        const light = g.createRadialGradient(120, 32, 1, 120, 32, 18)
        light.addColorStop(0, '#ffdb69')
        light.addColorStop(1, '#ffdb6900')
        g.fillStyle = light
        g.fillRect(102, 14, 36, 36)
      }
      show('lantern', 115, 24)
      if (!lit) {
        g.fillStyle = '#283454'
        g.fillRect(117, 29, 5, 6)
      }
      break
    }
    case 'choose': show(t<.48?'apple':'ball',115, t<.48 ? 30 : 36 - 20*arc); break
    case 'jump': show('spark', 72, 15); if(t>=1/3)show('spark',92,9); if(t>=2/3)show('spark',112,15); break
    case 'collect':
      x -= 38*Math.sin(2*Math.PI*t)
      flip = t < .2 || t > .8
      for (let i = 0; i < 3; i++) if (t < .36 + i*.15) show('spark', 68+i*29, 37)
      break
    case 'route': {
      // Trace a decision and follow its right branch to the star.
      g.fillStyle = '#ffcb52'
      for (let i = 0; i <= 5; i++) for (const side of [-1, 1]) {
        g.fillRect(96 + side*i, 5+i, 2, 2)
        g.fillRect(96 + side*i, 15-i, 2, 2)
      }
      for (const side of [-1, 1]) {
        g.fillStyle = side > 0 && t > .32 ? '#99f3ad' : '#8298af'
        g.fillRect(side > 0 ? 103 : 64, 10, 27, 1)
        g.fillRect(side > 0 ? 129 : 64, 10, 1, 8)
      }
      show('spark', 127, 19 - 5*arc)
      if (t > .32) {
        x += 31*Math.sin((t-.32)/.68*Math.PI)
        flip = t > .66 && t < .97
      }
      break
    }
    case 'dance': case 'finale':
      x += 14*Math.sin(t*12)
      for(let i=0;i<(action==='dance'?3:14);i++) show(i%3?'spark':'note', 93 + 45*Math.cos(i*2+t*7), 16+10*Math.sin(i*3+t*10))
      break
  }
  return { x, flip }
}

export function petScene(canvas: HTMLCanvasElement, pet: Pet, stage: number, label: HTMLElement) {
  const kind = pet.kind!
  const g = canvas.getContext('2d')!
  const bg = document.createElement('canvas'), sprite = document.createElement('canvas')
  canvas.width = bg.width = width
  canvas.height = bg.height = height
  sprite.width = 32
  sprite.height = 34
  g.imageSmoothingEnabled = false
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const project = lanternProjection()
  let timer = 0
  let ballX = 130, kickStart = ballX
  let last: Pastime | undefined
  let remaining: Pastime[] = []
  const live = () => canvas.isConnected && !!canvas.closest('dialog[open]') && !document.hidden

  function draw(pose: Pose, tick: number, action?: Action, t = 0) {
    const { active } = pet.life
    g.drawImage(bg, 0, 0)
    const has = (id: Item) => active.includes(id)
    const arc = Math.sin(t * Math.PI)
    let x = 96, flip = false
    const to = (destination: number) => {
      x += (destination - x) * Math.min(1, arc * 1.8)
      flip = (destination < 96) !== (t > .8)
    }
    const show = (id: Sprite, x: number, y: number, scale = 1) => paint(g, id, x, y, scale)
    if (has('fire')) {
      const n = reduced.matches || pet.life.quiet ? 0 : Math.floor(Date.now()/410)
      const heat = g.createRadialGradient(165,41,0,165,41,20)
      heat.addColorStop(0, n%3 ? '#ff9c4270' : '#ffae5580')
      heat.addColorStop(1,'#ff912300')
      g.fillStyle = heat
      g.fillRect(145,21,40,33)
      paint(g,'fire',159,33,1,n)
      if (n%19>15) {
        g.fillStyle='#ffcb6e'
        g.fillRect(164+n%2,32-(n%19-15)*2,1,1)
      }
    }
    if (has('ball') && action !== 'ball' && action !== 'compare') show('ball', ballX-5, 38)
    if (has('car')) {
      const drive = action === 'car' ? 45 * Math.sin(t*2*Math.PI) : 0
      show('car', 121 + drive, 37 + (action === 'car' ? 6*arc : 0))
    }
    const usingBed = bedding.some(key => action === key)
    if (!usingBed || !(pose === 'sleep' || (typeof pose === 'object' && pose.back === 17))) {
      if (has('basket')) show('basket', 64, 37)
      if (has('pillow')) show('pillow', 65, 39)
      if (has('quilt')) show('quilt', 62, 41)
    }
    switch (action) {
      case 'truffle':
        for (let j=0;j<4;j++) {
          g.fillStyle = '#bf7745'
          g.fillRect(107+j*2, 45-(tick+j)%5, 2, 1)
        }
        if (t > .48) show('truffle', 112, 40-9*arc)
        break
      case 'appleToss': show('apple', 108+3*arc, 34-28*arc); break
      case 'scout': show('butterfly', 115+9*arc, 15+4*Math.sin(t*7)); break
      case 'pounce': x += 24*arc; show('mouse', 114+t*36, 39); break
      case 'sprint': x += 28*Math.sin(t*2*Math.PI); flip = t > .25 && t < .75; break
      case 'arcade':
        to(63)
        show('spark', 31 + 6*Math.sin(t*10), 18 + 4*Math.cos(t*10))
        show('note', 49, 18 - 12*arc)
        break
      case 'car': x += 12*arc; flip = t > .5; break
      case 'basket': case 'quilt': case 'pillow': to(72); break
      case 'hut': to(38); break
      case 'lantern':
        to(76)
        if (arc > .5) pose = { paw: tick%4 < 2 ? 1 : 2, sway: tick%6 < 3 ? 2 : -2,
          head: 9 + Math.round(2*Math.sin(tick/2)), rise: Math.max(0, Math.round(3*Math.sin(tick/2))) }
        break
      case 'plant': to(130); break
      case 'fire': to(145); break
      case 'ball': {
        const left = kickStart > 96
        to(left ? kickStart + 13 : 16)
        const progress = reduced.matches ? 1 : Math.max(0, Math.min(1, (t-.28)/.56))
        const kick = ballKick(progress)
        ballX = kickStart + ((left ? 9 : 130) - kickStart) * kick.distance
        if (t >= .25 && t < .8) flip = left
        show('ball', ballX-5, 38 - 26*kick.height)
        break
      }
      case 'yarn':
        x += 14 * arc
        show(action, x + 14 + 14 * Math.abs(Math.cos(t*9)), 38 - 9 * Math.abs(Math.sin(t*9)))
        break
      case 'butterfly':
        x += 25 * arc
        show('butterfly', x+14+Math.sin(10*t)*7, 15+Math.cos(14*t)*5)
        break
      case 'chase': x += 15*Math.sin(13*t); flip = Math.cos(13*t)<0; break
      case 'dig':
        g.fillStyle = '#d99863'
        for (let i = 0; i < 5; i++) g.fillRect(80-i*2, 44-(i+tick)%5, 2, 1)
        if (t > .54) show('bone', 110, 39-12*arc)
        break
      case 'listen': show('note', 114, 22-7*arc); break
      case 'sniff': show('plant', 112, 31); break
      case 'stalk': x += 18*arc; show('butterfly', 130+3*arc, 24-11*t); break
      case 'slide':
        x -= 35*Math.sin(2*Math.PI*t)
        flip = t < .2 || t > .8
        break
      case 'trip': x += 20*arc; break
      case 'grass': x += 14*arc; break
      case 'juggle':
        for (const sign of [-1,1]) show('fish', 89+20*sign*Math.cos(t*10), 23-19*Math.abs(Math.sin(t*10)))
        break
      case 'sneeze': if (t>.36) for(let j=0;j<3;j++) show('spark',108+30*t+j*4,25-j*6+tick%3); break
      case 'rings': for(let j=0;j<3;j++) {
        const d = (t + j/3)%1
        show('puff', 110+32*d, 32-27*d)
      } break
      case 'fly': x += 24*arc; break
      default:
        if (action && Object.hasOwn(tricks, action)) {
          const movement = drawTrick(g, action as Trick, tick)
          x = movement.x
          flip = movement.flip
        }
    }
    if (kind === 'penguin' && typeof pose === 'object' && pose.paw) pose = { ...pose, clap: pose.paw === 1, sway: 2 }
    const effect = pet.transformation?.food
    if (effect === 'ice' && pose === 'sleep') show('winter', x - 12, 4)
    if (effect === 'star' && action && tick > 0) {
      for (let i = 0; i < 3; i++) show('spark', x + (flip ? 1 : -1) * (19 + i * 7), 36 - (tick + i * 4) % 9)
    }
    if (effect === 'cloud' && (!action || action === 'lantern')) pose = recline(typeof pose === 'object' ? pose : undefined)
    drawPet(sprite, kind, pose, tick, { stage, effect, style: pet.life.styles[kind], active: usingBed ? active : active.filter(k => !bedding.includes(k)) })
    const size = 30 + 2*stage
    g.save()
    const lift = effect === 'cloud' && !napAction(action) ? 2 + Math.round(3 * arc) : 0
    if (effect === 'cloud') {
      g.fillStyle = '#08122c88'
      g.fillRect(Math.round(x-size*.4), 45, Math.round(size*.8), 2)
    }
    if (action === 'lantern' && arc > .5) {
      g.save()
      g.translate(0, 46)
      project(g, sprite, flip ? -1 : 1, 56, 8, x, size, lift, 42)
      g.restore()
    }
    g.translate(Math.round(x), 46 - lift)
    if (flip) g.scale(-1,1)
    g.drawImage(sprite, -size/2, -size-2, size, size+2)
    g.restore()
    if (action === 'grass') for(let i=0;i<3;i++) show('grass',94+i*13,39)
  }

  function rest() {
    window.clearTimeout(timer)
    label.textContent = 'Spielen'
    const start = Date.now(), wait = 9500 + Math.random()*5000
    function idle() {
      if (!live()) return
      draw('idle', 0)
      if (reduced.matches || pet.life.quiet) return
      const canPlay = pet.transformation?.food !== 'cloud'
      if (canPlay && Date.now()-start >= wait) return idlePlay()
      if (pet.life.active.includes('fire')) timer = window.setTimeout(idle,410)
      else if (canPlay) timer = window.setTimeout(idlePlay, wait)
    }
    idle()
  }
  function play(action: Action) {
    window.clearTimeout(timer)
    if (action === 'ball') kickStart = ballX
    const activity = Object.hasOwn(activities, action) ? activities[action as Pastime] : undefined
    const trick = Object.hasOwn(tricks, action) ? action as Trick : undefined
    if (activity) label.textContent = activity.label
    if (trick) label.textContent = tricks[trick].name
    if (Object.hasOwn(items, action)) label.textContent = items[action as Item].name
    const nap = napAction(action)
    const moves = activity?.moves ?? (trick ? performances[trick]
      : nap ? [...sequence('tiptoe'), ...settleFrames, ...Array<Pose>(8).fill('sleep'),
          ...sequence('peek','tiptoe')]
      : action === 'car' ? sequence('right','leap','left','hop','wink')
      : action === 'arcade' ? sequence('tiptoe','knead','hop','glow')
      : action === 'ball' ? sequence('knead','hop','leap','wave')
      : action === 'fire' ? sequence('left','wash','nod','wink')
      : sequence('nod','peek','glow','wink'))
    let i = reduced.matches ? Math.floor(moves.length*.6) : 0
    function step() {
      if (!live()) return
      draw(moves[i], i, action, i/(moves.length-1))
      if (!reduced.matches) timer = window.setTimeout(++i < moves.length ? step : rest, frameMs)
    }
    step()
  }
  function nextActivity() {
    if (!remaining.length) remaining = [...pastimes[kind]]
    const options = remaining.filter(key => key !== last)
    last = options[Math.floor(Math.random()*options.length)]
    remaining = remaining.filter(key => key !== last)
    play(last)
  }
  function replay(id: Discovery) {
    window.clearTimeout(timer)
    const secret = sceneFor(id)
    const backdrop = document.createElement('canvas')
    backdrop.width = width
    backdrop.height = height
    clearing(backdrop.getContext('2d')!, secret.sky && secret.sky !== 'lake' ? [secret.sky] : [])
    label.textContent = secret.name
    let tick = 0
    function step() {
      if (!live()) return
      g.drawImage(backdrop,0,0)
      const still = reduced.matches
      showDiscovery(g, sprite, pet, stage, id, still ? .56 : tick/40)
      if (still || ++tick > 40) timer = window.setTimeout(rest, still ? 4000 : 500)
      else timer = window.setTimeout(step,100)
    }
    step()
  }
  function idlePlay() {
    if (!live()) return
    const objects = pet.life.active.filter(key => targets[key])
    if (objects.length && Math.random() < .35) play(objects[Math.floor(Math.random()*objects.length)])
    else nextActivity()
  }
  function interact(event: MouseEvent) {
    if (event.detail) {
      const box = canvas.getBoundingClientRect()
      const x = (event.clientX - box.left) * width / box.width
      const y = (event.clientY - box.top) * height / box.height
      for (const key of pet.life.active) {
        const target = targets[key]
        if (target && Math.hypot(x - (key === 'ball' ? ballX : target[0]), y - target[1]) <= target[2]) return play(key)
      }
    }
    nextActivity()
  }
  function refresh() {
    clearing(bg.getContext('2d')!, pet.life.active, pet.transformation?.food)
    rest()
  }
  function pause() {
    window.clearTimeout(timer)
    if (live()) rest()
  }
  function stop() {
    window.clearTimeout(timer)
    reduced.removeEventListener('change', pause)
    document.removeEventListener('visibilitychange', pause)
  }
  reduced.addEventListener('change', pause)
  document.addEventListener('visibilitychange', pause)
  refresh()
  return { play, replay, interact, refresh, stop }
}
