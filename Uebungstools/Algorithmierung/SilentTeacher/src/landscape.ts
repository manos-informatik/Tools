import { vista } from './vista'
import type { Item } from './pet-items'
import { paint } from './pet-art'
import { durationMinutes, minute, type Pet } from './pet'

// Keep the scenery and the decorative details on independent random sequences.
function generator(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// The near bank follows the pet's feet even if a long exercise scrolls past the lake.
function shoreline(canvas: HTMLCanvasElement) {
  let snowy = false
  const draw = () => {
    if (!canvas.clientWidth) return
    const w = canvas.width = Math.ceil(canvas.clientWidth / 2)
    canvas.height = 18
    const g = canvas.getContext('2d')
    if (!g) return
    const rand = generator(58)
    const mark = (x: number, y: number, width: number, height: number, color: string) => {
      g.fillStyle = color
      g.fillRect(x, y, width, height)
    }
    mark(0, 6, w, 12, '#050f22')
    if (snowy) {
      // One continuous strip of snow, with a bright rim and a shaded edge.
      for (let x = 0; x < w; x++) {
        const top = Math.floor(4 + Math.sin(x / 14) + .6*Math.cos(x / 5))
        const edge = Math.floor(11 + .7*Math.sin(x / 8) + rand())
        mark(x, top, 1, edge - top, '#accde8')
        mark(x, top, 1, 2, '#deeffc')
        mark(x, edge, 1, 2, '#527da7')
        mark(x, edge + 2, 1, 2, '#203e60')
        if (rand() < .08) mark(x, 8, 2, 1, '#cde6f8')
      }
      return
    }
    mark(0, 7, w, 5, '#153149')
    for (let x = 0; x < w; x++) {
      const y = Math.floor(4 + Math.sin(x / 16) + rand() * 2)
      mark(x, y, 1, 8 - y, '#15414a')
      mark(x, y, 1, 1, '#296164')
      if (rand() < .24) mark(x, y-2, 1, 3, '#235458')
      if (rand() < .035) mark(x, y-2, 1, 1, '#c2b176')
      if (rand() < .21) mark(x, 8 + Math.floor(rand()*3), 2, 1, '#335168')
      mark(x, 11 + Math.floor(rand()*3), 1, 3, '#0b2036')
    }
  }
  canvas.addEventListener('contextrestored', draw)
  new ResizeObserver(draw).observe(canvas)
  draw()
  return (snow: boolean) => {
    if (snow === snowy) return
    snowy = snow
    draw()
  }
}

const santa = [
  '.....wrrr........', '......rrrr.......', '......wwwww......', '......wpwkp......',
  '...oo.wwwww......', '..oooo.rrww......', '.ooooorrwrrw.....', 'roooorrrkrr..rr..',
  'rryyyyyyyyyyyr...', '.rrrrrrrrrrrr....', '..dddddddddd....y', '....y....y.....y.',
  '.yyyyyyyyyyyyyy..',
]
const deer = [
  '.......b.b..', '......bb.b..', '.......bbb..', '.......booor',
  'w.....oo....', '.ooooooo....', '..bbbb......', '..b..b......', '.b....b.....',
]
function sleigh(g: CanvasRenderingContext2D, x: number, y: number) {
  const colors: Record<string, string> = {
    w: '#f1f8ff', r: '#ee5863', p: '#f8aa81', k: '#251f38', d: '#932847',
    y: '#ffcf6d', o: '#c98858', b: '#78453a',
  }
  const paint = (rows: string[], dx: number, dy: number) => rows.forEach((row, j) =>
    [...row].forEach((key, i) => {
      if (key === '.') return
      g.fillStyle = colors[key]
      g.fillRect(Math.round(x)+dx+i, Math.round(y)+dy+j, 1, 1)
    }))
  g.fillStyle = '#e2c079aa'
  g.fillRect(Math.round(x)+14, Math.round(y)+6, 24, 1)
  paint(santa, 0, 0)
  paint(deer, 19, 1)
  paint(deer, 33, -1)
}

// Keep the expensive terrain in a still layer. Only the sky effects need a clock.
export function landscape(canvas: HTMLCanvasElement) {
  const setSnow = shoreline(document.querySelector<HTMLCanvasElement>('#shore')!)
  const context = canvas.getContext('2d')
  if (!context) return () => {}
  const screen = context
  let theme: Item | undefined
  let quiet = false
  const opened = Date.now()
  const still = document.createElement('canvas')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let timer: number | undefined
  let active: Pet['transformation'] = null
  const flightStart = 22, flightEnd = 40
  const draw = () => {
    clearTimeout(timer)
    const effect = active?.food
    // Derive the flight window from the saved portion so restoring it never replays the sleigh.
    const start = active ? active.expiresAt - durationMinutes * minute : opened
    const width = canvas.clientWidth,
      height = canvas.clientHeight
    if (!width || !height || screen.isContextLost?.()) return
    const autumn = theme === 'dusk', city = theme === 'city', snow = theme === 'snow'
    const coast = theme === 'coast', orbit = theme === 'orbit'
    const scale = Math.max(2, Math.round(width / 540))
    const w = (canvas.width = Math.ceil(width / scale)),
      h = (canvas.height = Math.ceil(height / scale))
    still.width = w
    still.height = h
    const layerContext = still.getContext('2d')
    if (!layerContext) return
    const background = layerContext
    let g = background
    const layers: ((time: number) => void)[] = []
    const ambient: ((time:number, ctx:CanvasRenderingContext2D) => void)[] = []
    const animateEdges = !effect && !quiet && !reduced.matches && width > 900
    const edgeWidth = Math.floor((width - 830)/2/scale)
    const lake = Math.floor(h * 0.815)
    const rand = generator(341)
    const detail = generator(71)
    const int = (n: number) => Math.floor(rand() * n)
    function box(x: number, y: number, b: number, d: number, c: string | CanvasGradient) {
      g.fillStyle = c
      g.fillRect(Math.floor(x), Math.floor(y), Math.ceil(b), Math.ceil(d))
    }
    function glow(x: number, y: number, r: number, c: string) {
      const grad = g.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, c)
      grad.addColorStop(1, c.slice(0, 7) + '00')
      box(x - r, y - r, 2 * r, 2 * r, grad)
    }
    const sky = g.createLinearGradient(0, 0, 0, lake)
    const palette = orbit ? ['#0c0a23','#201443','#423378','#6955a8','#d686cb','#ffbfcd']
      : coast ? ['#101736','#243961','#865181','#e27477','#ffab73','#ffe3aa']
      : city ? ['#100e29','#201540','#46246d','#834897','#ea6699','#ffafae']
      : autumn ? ['#1f1938','#432753','#814260','#b95856','#ec9259','#ffd792']
      : snow ? ['#101734','#192b53','#18536e','#297a8a','#59b8c5','#cdf3ff']
      : ['#090f23', '#101b39', '#142b50', '#214978', '#407e9d', '#71bace']
    palette.forEach((c, i) =>
      sky.addColorStop([0, 0.27, 0.54, 0.75, 0.91, 1][i], c),
    )
    box(0, 0, w, h, sky)
    glow(w * 0.2, h * 0.55, w * 0.43, '#1461ac30')

    // Narrow screens leave less sky above the exercise.
    const high = width < 800 ? 0.135 : 0.23
    if (snow) for (let x = 0; x < w; x++) {
      const y = h * (.22 + .06 * Math.sin(x * 13/w) + .025 * Math.cos(x * 28/w))
      const light = g.createLinearGradient(0, y - h*.18, 0, y + h*.08)
      light.addColorStop(0, '#39ebb800')
      light.addColorStop(.64, '#74ffc575')
      light.addColorStop(1, '#81a9fd00')
      box(x, y - h*.18, 1, h*.26, light)
    }
    if (effect === 'rainbow') {
      const ribbon = document.createElement('canvas')
      ribbon.width = w
      ribbon.height = Math.ceil(h * .48)
      g = ribbon.getContext('2d')!
      for (let x = 0; x < w; x++) {
        const t = x / w
        const curve = Math.sin(t * 11) * .065 + Math.cos(t * 21) * .024
        const y = h * (high + .06) + Math.min(h, w) * curve
        const length = h * (.16 + .045 * Math.sin(t * 37) + .04 * detail())
        const light = g.createLinearGradient(0, y - length, 0, y + length * .35)
        light.addColorStop(0, '#9584ff00')
        light.addColorStop(.4, '#9584ff20')
        light.addColorStop(.58, '#60cfff57')
        light.addColorStop(.72, snow ? '#aa87ffd9' : '#5dffcb89')
        light.addColorStop(.79, snow ? '#ff97cbd9' : '#cafcae56')
        light.addColorStop(.86, snow ? '#ffdc9c99' : '#ff97bc37')
        light.addColorStop(1, '#ff97bc00')
        g.globalAlpha = .68 + .16 * Math.cos(t * 24) + .12 * detail()
        box(x, y - length, 1, length * 1.36, light)
      }
      g = background
      layers.push(time => {
        for (let x = 0; x < w; x += 3) {
          const wave = Math.sin(time*.23 + x*9/w) + .42*Math.cos(time*.36 - x*16/w)
          screen.drawImage(ribbon, x, 0, 3, ribbon.height, x, wave*h*.025, 3, ribbon.height)
        }
      })
    } else if (effect === 'magicBerry') {
      glow(w * .14, h * high, w * .42, '#b96ad239')
      glow(w * .87, h * .53, w * .36, '#b772ee45')
    } else if (effect === 'ice') {
      const frost = g.createLinearGradient(0, 0, 0, lake)
      frost.addColorStop(0, '#27578824')
      frost.addColorStop(.7, '#95ddf945')
      frost.addColorStop(1, '#c2ebff28')
      box(0, 0, w, lake, frost)
      for (const [u, v] of [[.06,.33],[.14,.42],[.22,.19],[.77,.35],[.91,.28],[.96,.46]]) {
        glow(w*u, h*v, 11, '#9debff77')
        paint(g, 'flake', w*u-3, h*v-3)
      }
    }
    for (let i = 0; i < (w * h) / 650; i++) {
      const x = int(w),
        y = int(lake * 0.87)
      g.globalAlpha = 0.18 + rand() * 0.65
      box(x, y, 1, 1, '#c9eeff')
      if (rand() < 0.062) {
        glow(x, y, 5, '#67d9ff5e')
        box(x - 1, y, 3, 1, '#b3edff')
        box(x, y - 1, 1, 3, '#b3edff')
        box(x, y, 1, 1, '#fff')
      }
    }
    g.globalAlpha = 1
    if (effect === 'star') {
      layers.push(time => {
        const t = (time % 34 - 7) / 2.4
        if (t <= 0 || t >= 1) return
        const x = w * (.12 + .29*t), y = h * (.09 + .115*t)
        const light = Math.sin(Math.PI*t)
        for (let i = 0; i < 21; i++) {
          g.globalAlpha = light * (1-i/21)**2
          box(x-i, y-i*.27, 1, 1, '#ffe498')
        }
        g.globalAlpha = light
        glow(x, y, 7, '#ffd579aa')
        box(x, y, 2, 2, '#fff9db')
        g.globalAlpha = 1
      })
      const span = Math.min(w * .17, h * .31)
      function constellation(x: number, y: number, points: number[][]) {
        const stars = points.map(([u, v]) => [Math.round(x + u * span), Math.round(y + v * span)])
        for (let i = 1; i < stars.length; i++) {
          const [a, b] = stars[i - 1], [c, d] = stars[i]
          const steps = Math.max(Math.abs(c - a), Math.abs(d - b))
          for (let j = 0; j < steps; j++) box(a + (c-a)*j/steps, b + (d-b)*j/steps, 1, 1, '#ffdf9036')
        }
        stars.forEach(([a, b], i) => {
          glow(a, b, i % 2 ? 5 : 10, '#ffc96955')
          if (i % 2 === 0) {
            box(a - 2, b, 5, 1, '#ffda89bb')
            box(a, b - 2, 1, 5, '#ffda89bb')
          }
          box(a, b, 1, 1, '#fff6cf')
        })
      }
      constellation(.045*w, high*h, [[0, .23], [.16, .04], [.38, 0], [.51, .12], [.63, .37], [.9, .28], [1, .02], [.51, .12]])
      constellation(.82*w, h*.39, [[0, .2], [.24, .04], [.46, .22], [.62, -.08], [.92, -.16]])
    }
    if (!coast && !orbit) {
      const mx = Math.floor(w * 0.835),
        my = Math.floor(h * 0.214)
      const radius = Math.max(8, Math.min(13, Math.floor(w * 0.029)))
      glow(mx, my, radius * 4, '#67d9ff35')
      glow(mx, my, radius * 2, '#9de9ff26')
      for (let x = -radius; x <= radius; x++)
        for (let y = -radius; y <= radius; y++) {
          const d = Math.hypot(x, y)
          if (autumn && d < radius) box(mx + x, my + y, 1, 1, '#ffefaf')
          else if (d < radius && Math.hypot(x - radius * 0.42, y + radius * 0.33) > radius * 0.91)
            box(mx + x, my + y, 1, 1, d > radius - 1.6 ? '#88cce4' : '#dcfaff')
        }
    }
    if (effect === 'cloud') {
      // Layer the moonlit edges above a darker, scalloped underside.
      function cloud(x: number, y: number, size: number, opacity: number, flip = false) {
        const sprite = document.createElement('canvas')
        sprite.width = Math.ceil(size * 1.4)
        sprite.height = Math.ceil(size * .55)
        g = sprite.getContext('2d')!
        g.translate(Math.round(size*.2 - x), Math.round(size*.36 - y))
        const height = Math.min(h * .102, size * .26)
        g.globalAlpha = opacity
        for (let i = 0; i < size; i++) {
          const t = flip ? 1 - i / size : i / size
          const lobe = (mid: number, width: number) => Math.sqrt(Math.max(0, 1 - ((t-mid)/width)**2))
          const depth = Math.max(.17*lobe(.09,.09), .52*lobe(.21,.105), .69*lobe(.34,.095),
            lobe(.495,.14), .58*lobe(.68,.106), .34*lobe(.82,.09), .14*lobe(.91,.09))
          const top = y - Math.round(depth * height)
          const light = Math.max(1, Math.round(height * depth * (.14 + .09 * Math.cos(t * 36))))
          const shade = Math.max(.25*lobe(.17,.13), .44*lobe(.33,.11), .33*lobe(.51,.13), .21*lobe(.71,.14))
          const foot = Math.max(.075*lobe(.19,.13), .15*lobe(.39,.14), .11*lobe(.6,.11), .07*lobe(.76,.11))
          const base = y - Math.round(shade * height)
          box(x + i, top, 1, y - top + 1, '#7194c9')
          box(x + i, top, 1, light, '#b8dafa')
          box(x + i, top, 1, 1, '#defaff')
          box(x + i, base, 1, y - base + 1 + Math.round(foot * height), '#46689f')
        }
        box(x - size*.04, y + 1, size*.27, 1, '#92b8e4')
        box(x + size*.64, y + 1, size*.39, 1, '#92b8e4')
        box(x + size*.29, y + height*.15 + 2, size*.48, 1, '#82afdb80')
        g = background
        const span = w + sprite.width
        const left = x - size*.2, top = y - size*.36
        layers.push(time => {
          const offset = time * w * (.004 + opacity * .007) / 5
          screen.drawImage(sprite, (left + offset + sprite.width) % span - sprite.width, top)
        })
      }
      if (width < 800) {
        cloud(-w*.03, h*.188, w*.54, .69)
        cloud(w*.46, h*.164, w*.29, .42, true)
      } else {
        cloud(w*.15, h*.193, w*.12, .32, true)
        cloud(-w*.035, h*.303, w*.295, .62)
        cloud(w*.075, h*.385, w*.15, .34, true)
        cloud(w*.71, h*.359, w*.31, .56, true)
        cloud(w*.875, h*.434, w*.16, .37)
      }
    }
    for (let i = 0; i < 20; i++) {
      const x = int(w),
        y = h * (0.38 + rand() * 0.32)
      for (let j = 0; j < 7; j++) box(x + int(30) - 15, y - int(4), int(26) + 3, 1 + int(2), '#70bdff0d')
    }
    for (let x = 0; x < w; x += 44 / scale)
      for (let y = 0; y < lake; y += 44 / scale) box(x, y, 1 / scale, 1 / scale, '#64748b25')

    function pine(x: number, y: number, size: number, color: string) {
      const top = y - size
      box(x, top, 1, size, color)
      for (let j = 1; j <= size * 0.9; j++) {
        const span = Math.floor(j * (0.14 + rand() * 0.1) * (1 - 0.32 * Math.sin((j / size) * 31)))
        box(x - span, top + j, span * 2 + 1, 1, color)
        if (span > 2) {
          box(x - span - 1, top + j + 1, 2 + int(2), 1, color)
          box(x + span - 1, top + j + 1, 2 + int(2), 1, color)
        }
      }
    }
    // A ridge line with recursive midpoint displacement at several scales.
    function ridge(points: number[], shade: string, light: string, forest = 0) {
      const ys: number[] = []
      function split(x: number, y: number, x2: number, y2: number) {
        if (x2 - x <= 1) {
          ys[x] = Math.floor(y)
          return
        }
        const mid = Math.floor((x + x2) / 2)
        const peak = (y + y2) / 2 + (rand() - 0.5) * Math.min(16, (x2 - x) * 0.4)
        split(x, y, mid, peak)
        split(mid, peak, x2, y2)
      }
      const dx = w / (points.length - 1)
      for (let i = 1; i < points.length; i++)
        split(Math.round((i - 1) * dx), h * points[i - 1], Math.round(i * dx), h * points[i])
      for (let x = 0; x < w; x++) {
        const top = ys[x]
        box(x, top, 1, h - top, shade)
        if (forest) {
          if (rand() < 0.62) pine(x, top + 2, 2 + int(forest), shade)
          continue
        }
        const side = ys[Math.min(w - 1, x + 7)] - top
        if (side > 0) {
          const length = Math.floor((side + rand() * 2) * 1.9)
          for (let d = 0; d < length; d++)
            if (d < length * 0.45 || rand() > 0.35) box(x + Math.floor(d * 0.47), top + d, 1, 1, light)
        }
        if (snow || effect === 'ice') {
          const cap = Math.floor((h * .61 - top) * (.39 + .06 * Math.sin(x*.45) + .09 * detail()))
          if (cap > 0) {
            box(x, top, 1, cap, side > 0 ? '#b5e3fcab' : '#81b5df8c')
            box(x, top, 1, Math.max(1, cap * .22), '#d4f4ff99')
          }
        }
      }
    }
    if (effect === 'ice') {
      layers.push(time => {
        const flight = (time - flightStart) / (flightEnd - flightStart)
        if (flight > 0 && flight < 1) sleigh(screen, (w+48)*flight-48, h*.145 + 3*Math.sin(time*.9))
      })
    }
    if (coast || orbit) vista(g, orbit, w, lake, h, animateEdges ? ambient : undefined)
    else {
      ridge(
        [0.63, 0.515, 0.59, 0.56, 0.67, 0.68, 0.73, 0.68, 0.59, 0.62, 0.49, 0.59, 0.61],
        '#285483',
        '#43779d',
      )
      ridge(
        [0.61, 0.64, 0.56, 0.65, 0.71, 0.67, 0.73, 0.77, 0.71, 0.66, 0.59, 0.67, 0.56],
        '#1b406b',
        '#2d5985',
      )
      ridge([0.63, 0.68, 0.72, 0.69, 0.76, 0.79, 0.78, 0.74, 0.72, 0.68, 0.62], '#123256', '', 6)
      ridge([0.69, 0.75, 0.76, 0.805, 0.82, 0.83, 0.797, 0.78, 0.73, 0.66], '#0c2543', '', 9)
      if (city) {
        const skyline = generator(847)
        for (let x = 0; x < w; x += 16) {
          const roof = Math.floor(h * (.46 + .25 * skyline()))
          const light = ['#fa74c2','#89e9ff','#a799ff'][Math.floor(skyline() * 3)]
          box(x, roof, 14, lake - roof, '#171639')
          box(x, roof, 14, 1, light)
          box(x + 12, roof, 2, lake - roof, '#43326b')
          if (animateEdges && x%48 === 0 && (x+14 < edgeWidth || x > w-edgeWidth)) ambient.push(time => {
            g.globalAlpha = .4+.35*Math.sin(time*.47+x)
            box(x+6,roof+4,2,2,light)
            g.globalAlpha = 1
          })
          for (let y = roof + 4; y < lake; y += 5)
            for (let j = 2; j <= 10; j += 4) if (skyline() > .38) box(x + j, y, 2, 2, light)
        }
      }
      const water = g.createLinearGradient(0, lake, 0, h)
      water.addColorStop(0, city ? '#974d9e' : autumn ? '#d17b55' : '#2c7494')
      water.addColorStop(0.24, '#17436a')
      water.addColorStop(1, '#09162d')
      box(0, lake, w, h - lake, water)
      for (let i = 0; i < w * 1.6; i++) {
        const x = int(w),
          depth = rand() ** 1.8
        box(x, lake + depth * (h - lake), 1 + int(14), 1, rand() < 0.52 ? '#86e4fc30' : '#091d3460')
      }
    }
    if (effect === 'cloud' || effect === 'ice') {
      const mist = g.createLinearGradient(0, lake, 0, lake + h * .09)
      mist.addColorStop(0, effect === 'ice' ? '#b4e8ff68' : '#cde4ff50')
      mist.addColorStop(1, '#cde4ff00')
      box(0, lake, w, h * .09, mist)
    } else if (effect === 'rainbow' || effect === 'star') {
      const reflections = effect === 'star' ? ['#ffda8050'] : ['#a283ff45', '#5dffcb3d', '#ff97bc30']
      for (let j = 0; j < w/6; j++) {
        box(w * (.25 + detail() * .5), lake + detail() * h * .12, 1 + detail() * 10, 1,
          reflections[j % reflections.length])
      }
    }
    if (!coast && !orbit) {
      for (const dir of [1, -1]) {
        const edge = dir === 1 ? 0 : w - 1
        for (let i = 0; i < w * 0.39; i++) {
          const x = edge + i * dir,
            y = lake - 3 + Math.sin(i * 0.05) * 2 + int(3)
          box(x, y, 1, 4 + int(2), '#091c35')
          if (rand() < 0.45) pine(x, y + 1, 3 + Math.floor((1 - i / (w * 0.39)) * int(23)), '#091c35')
        }
      }
      if (autumn) box(0, h * .49, w, lake - h * .49, '#b937232e')
      // Warm cabin windows on the far shore.
      const cx = Math.floor(w * 0.79),
        cy = lake - 2
      box(cx - 9, cy - 8, 20, 10, '#132038')
      box(cx + 6, cy - 14, 2, 7, '#10203a')
      for (let i = 0; i < 7; i++) {
        box(cx - 11 + i, cy - 8 - i, 25 - i * 2, 1, '#0a1a34')
        box(cx - 11 + i, cy - 8 - i, 2, 1, '#507594')
      }
      box(cx + 2, cy - 5, 3, 7, '#603b35')
      for (const offset of [-6, -3, 7]) {
        glow(cx + offset, cy - 3, 7, '#f9933960')
        box(cx + offset, cy - 5, 2, 3, '#ffcb71')
        box(cx + offset, cy - 4, 2, 1, '#fff2a1')
      }
      for (let i = 0; i < 13; i++) box(cx + int(17) - 8, cy + 6 + int(7), 1 + int(4), 1, '#fbb35769')

      for (const dir of [1, -1]) {
        const edge = dir === 1 ? 0 : w - 1
        const length = w * (dir === 1 ? 0.37 : 0.32)
        for (let i = 0; i < length; i++) {
          const x = edge + i * dir,
            t = i / length,
            y = h * (0.79 + t * 0.16) + Math.sin(i * 0.084) * 2 + int(2)
          box(x, y, 1, h - y, '#08172e')
          if (rand() < 0.24) pine(x, y + 2, Math.floor((1 - t) * (0.03 + rand() * 0.17) * h) + 3, '#08172e')
        }
      }
      for (let i = 0; i < w; i++) {
        const edge = Math.abs(0.5 - i / w) * 2
        const y = h * (0.98 - 0.15 * edge ** 3) + Math.sin(i * 0.061) * 2 + int(2)
        box(i, y, 1, h - y, '#050f22')
        if (rand() < edge ** 5 * 0.42)
          pine(i, y + 2, Math.floor((0.12 + rand() * 0.28) * h * edge ** 3), '#050f22')
      }
    }
    if (effect === 'magicBerry') {
      // Fireflies stay near the forest edges, away from the task card and cabin.
      for (const edge of [0, 1]) {
        for (let j = 0; j < Math.min(15, w / 20); j++) {
          const x = Math.abs(edge - (.016 + detail() * .15)) * w
          const y = (.57 + detail() * .28) * h
          const pink = j % 3 === 0
          const radius = 4 + detail() * 4
          layers.push(time => {
            const phase = time * (.35 + radius*.04) + j
            const px = x + 5*Math.sin(phase), py = y + 3*Math.cos(.76*phase + x)
            g.globalAlpha = .8 + .2*Math.sin(phase*1.6)
            glow(px, py, radius, pink ? '#ff8fdf88' : '#bf89ff99')
            box(px, py, 1, 1, pink ? '#ffe4f2' : '#f6edff')
            g.globalAlpha = 1
          })
        }
      }
    }
    const fade = g.createLinearGradient(0, h * 0.895, 0, h)
    fade.addColorStop(0, '#050f2200')
    fade.addColorStop(1, '#050f22')
    box(0, h * 0.895, w, h, fade)
    g = screen
    if (animateEdges) layers.push(time => {
      screen.save()
      // The moving palm tips complete the silhouette, even on smaller displays.
      for (const layer of ambient) layer(time,screen)
      if (autumn) {
        for(const i of [0,1]) {
          const t = (time + 13*i)%26 / 14
          if (t>1) continue
          screen.globalAlpha = .62*Math.sin(Math.PI*t)
          paint(screen,'leaf', (i?w-edgeWidth/2:edgeWidth/2) + 8*Math.sin(t*10),h*(.37+t*.46))
        }
      } else if (snow) {
        screen.beginPath()
        for (const x of [0,w-edgeWidth]) screen.rect(x,0,edgeWidth,h)
        screen.clip()
        for (let x=0;x<w;x+=2) {
          const y = h*(.21+.055*Math.sin(x*13/w + .4*Math.sin(time*.25))+.018*Math.cos(x*28/w+time*.34))
          const ribbon = screen.createLinearGradient(0,y-h*.13,0,y+h*.06)
          ribbon.addColorStop(0,'#2bf1ba00')
          ribbon.addColorStop(.68,'#79ffdb53')
          ribbon.addColorStop(1,'#44eada00')
          box(x,y-h*.13,2,h*.2,ribbon)
        }
      } else if (city) {
        for(const side of [-1,1]) {
          const u = (time+12*side+30)%30 / 11
          if (u>1) continue
          box(side<0?edgeWidth*u:w-edgeWidth*u,lake-5,4,1,'#ffd3b9b0')
        }
      } else {
        // Keep reflections in the open water between the two headlands.
        for (let j=0;j<14;j++) {
          const x = (j%2 ? w*.56 : w*.44) + Math.sin(j*59)*w*.04
          const y = lake+2+j%6
          screen.globalAlpha = .2+.18*Math.sin(time*.9+j*16)
          box(x+Math.sin(time*.42+j)*4,y,2+j%7,1,orbit?'#efbaff':coast?'#ffdead':'#83dfff')
        }
        if (!coast && !orbit) {
          const t = (time%75-45)/2.8
          if (t>0 && t<1) {
            screen.globalAlpha = .52*Math.sin(Math.PI*t)
            paint(screen,'fish',w*.48-24*t,lake-3-9*Math.sin(t*Math.PI))
          }
        }
      }
      screen.restore()
    })
    function frame() {
      const moving = !quiet && !reduced.matches && !document.hidden && layers.length > 0
      const time = moving ? Math.max(0, Date.now() - start) / 1000 : 0
      screen.drawImage(still, 0, 0)
      for (const layer of layers) layer(time)
      if (moving) {
        if (effect === 'ice') {
          if (time >= flightEnd) return
          if (time < flightStart) {
            timer = window.setTimeout(frame, (flightStart - time) * 1000)
            return
          }
        }
        const wait = effect === 'star' && time % 34 < 7 ? 7000 - time % 34 * 1000
          : effect === 'star' && time % 34 > 9.5 ? 41000 - time % 34 * 1000 : 65
        timer = window.setTimeout(frame, effect ? wait : 240)
      }
    }
    frame()
  }
  canvas.addEventListener('contextlost', () => {
    clearTimeout(timer)
    canvas.style.visibility = 'hidden'
  })
  canvas.addEventListener('contextrestored', () => { canvas.style.visibility = '' })
  still.addEventListener('contextrestored', draw)
  window.addEventListener('pageshow', draw)
  reduced.addEventListener('change', draw)
  document.addEventListener('visibilitychange', draw)
  canvas.addEventListener('contextrestored', draw)
  new ResizeObserver(draw).observe(canvas)
  draw()
  return (next: Pet['transformation'], sky?: Item, still = false) => {
    if (active === next && sky === theme && quiet === still) return
    quiet = still
    document.body.classList.toggle('quiet-scene',quiet)
    theme = sky
    canvas.dataset.sky = sky ?? ''
    active = next
    setSnow(theme === 'snow' || active?.food === 'ice')
    draw()
  }
}
