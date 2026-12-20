import type { Animal } from './pet'
import type { Motion } from './pet-motion'
import type { Look } from './pet-items'
import { extras } from './pet-sprites'
import { colors, eyes, natural } from './skin'

// Every sprite shares the same pixel grid, including the small shop icons.
const ink = '#151627'
const base: Record<string, string> = {
  k: ink, w: '#fff6db', u: '#fff', p: '#ff94a0', r: '#ee4269', d: '#aa2450',
  g: '#83ea99', t: '#219870', y: '#ffdf58', l: '#fff6a2', o: '#ff9b37',
  b: '#ac5328', c: '#76e5fa', v: '#8671e8', m: '#563f92', a: '#aec4dc',
}

const icons = {
  ...extras,
  crab: ['r.r.....r.r','rrr.w.w.rrr','.r.ok.ko.r.','..rooooor..','.rrrrrrrrr.','r.r.....r.r'],
  hedgehog: ['..b.b.b....','..kbkbkb...','.bobbobbw..','kbbbbbbwwk.','bbbbbbwwwwk','.wwwwwwww..','..b....b...'],
  snowman: ['..kkk..','..kkk..','.kkkkk.','..wuw..','.ukuku.','.wuwoo.','..rrr..','..uuurp','.uwkwu.','uwwkwwu','.aaaaa.'],
  leaf: ['...o..','..yob.', '.yyobr','oyoor.', 'oobr..','bb....'],
  mouse: ['..aa..aa..','..appapa..','...aaaaa..','..aaakaaap','..aaaaaaa.','pppaaaaa..','...pp.pp..'],
  butterfly: ['..p.p...p.p..','pp.p..k..p.pp','pup.p.k.p.pup','.pupppkpppup.','..pp.pkpppp..','.uup.pkp.puu.','.uppp.k.pppu.','..pp.....pp..'],
  truffle: ['...bbb..','..boobb.','.bbobbbb','bbbdbbob','bbbbbdbb','.dbbbbd.','..dddd..'],
  coin: [
    '...oooooo...', '..oyllllwo..', '.oyllyyyyyo.', 'olllyoooyyyo',
    'olyyooyyoyyo', 'olyyooyyoyyo', 'oyyyooyyoyyo', 'oyyyooyyoyoo',
    'oyyyyoooyooo', '.ooyyyyyooo.', '..oooooooo..', '...bbbbbb...',
  ],
  heart: ['.rr..rr.', 'rwrprrrr', 'rprrrrrr', 'drrrrrrd', '.drrrrd.', '..drrd..', '...dd...'],
  fish: [
    '......cc......', 'c....ccccc....', 'cc..cuuucccc..', 'cccacccccckcc.',
    'cccccccccccccw', 'cc.aawwwwwwwa.', 'c...aaaaaaa...', '......aa......',
  ],
  bone: [
    '.ww........ww.', 'wuuw......wuuw', 'wuuwwwwwwwwuuw', '.wwwwwwwwwwww.',
    '.wwwwwwwwwwww.', 'awwaaaaaaaawwa', 'awwa......awwa', '.aa........aa.',
  ],
  berry: [
    '...ggg...ggg.', '....tgg.ggt..', '......ttt....', '...ppprrrr...', '..pwwrrrrrr..',
    '.rpwrrrrrrrd.', '.rrrrrrrrrrd.', '.rrrrrrrrrdd.', '..rrrrrrddd..', '...ddddddd...',
  ],
  apple: [
    '.....bb..tttt.', '......b.tggt..', '......btggt...', '..ddd.btt.dd..',
    '.dppprrrrrrrd.', 'dpuurrrrprrrrd', 'dpurrrrrrrrrrd', 'dprrrrrrrrrrrd',
    'drrrrrrrrrrrdd', '.drrrrrrrrrdd.', '.drrrrrrrrddd.', '..ddrrddrrdd..', '...ddd..ddd...',
  ],
  carrot: [
    '..........gg..', '.......gg.gt..', '.......gtgt.gg', '.....bb.tttggg',
    '....byyobtttt.', '....byyyob....', '...byooyoob...', '..byyyoobbb...', '..byooobb.....',
    '.bybbobb......', '.byoobb.......', 'boobb.........', 'bbb...........',
  ],
  star: [
    '..c....o....c..', '.......y.......', '......olo......', 'c.....yly.....c',
    '...ooyyllyoo...', '..oylllyyyyyy..', '...oyyyyyyyo...', '....oyyyyyy....',
    '.c..oyyyyyo..c.', '....yyo.oyy....', '...oo.....oo...', 'wuuuuuuuuuuuuuw',
    '.cvvvvvvvvvvvc.', '..vmmmmymmmmv..', '....mmmmmmm....',
  ],
  rainbow: [
    '......bb..gggg.', '.......b.gggt..', '......gtttt....', '....rrrrrrr....',
    '..rpppppppprr..', '.rpuuppppppppr.', '.ouuoooooooooo.', 'oyuyyyyyyyyyyyo',
    'oyyyyyyyyyyyyyo', 'tgggggggggggggt', '.tgggggggggggt.', '.vcccccccccccv.',
    '..vvcccccccvv..', '...mvvvvvvvm...', '.....mmmmm.....',
  ],
  cloud: [
    '......www......', '....wuuuuuw....', '...wuuuaauuw...', '..wwuuuuuuuw...',
    '.wuuuuuuwuuuww.', 'wuuwaauuuuuuuuw', 'wuuuuuuuuuaauuw', 'awwwuuuwwuuuwwa',
    'oaaaawwaawwaaao', 'boyyoooooooyyob', '.bbooooooooobb.', '...bbbbbbbbb...',
  ],
  magicBerry: [
    '.....gg..ggg..', '....ttggggt...', '......tttt....', '....pppppp....',
    '..pvvvppvvvp..', '.vpuluvvppvvm.', '.vullluvvvvvm.', 'mvpuluvvvmvvvm',
    'mvvvvvvvmvvpvm', '.mvvmvvvmmvvm.', '.mmvvvmmvvvmm.', '..mmvmvvvmvm..',
    '....mmmmmm....',
  ],
  ice: [
    '.......c.......', '.....c.u.c.....', '......cuc......', '...c...u...c...',
    '...uc..c..cu...', '.c..uc.w.cu..c.', '..c..cuuuc..c..', 'cuuucwwuwwcuuuc',
    '..c..cuuuc..c..', '.c..uc.w.cu..c.', '...uc..c..cu...', '...c...u...c...',
    '......cuc......', '.....c.u.c.....', '.......c.......',
  ],
  winter: [
    'mmmmmmmmmmmmmmmmmmmmmmmmm', 'mmummmmmmmmmmmmmmmuuummmm', 'mmmmmmcmmmmmmmmmmuuummmmm',
    'mmmmmmmmmmwwmmmmmuummmmmm', 'mmmwmmmmmwuuwmmmmuuummmmm', 'mmwuwmmmwuauuwmmmmuuummmm',
    'mwuauwmwuuaacuwmmmmmmmcmm', 'wuuaacuuaacaccuwmmmmmmmmm', 'ucaaccccaaccvccuwmmwmmmmm',
    'caaccvccacvvcvccuwwuwwmmm', 'ccvvccvccvvccvcccuuaauwww', 'wwwwwwwccccwwwwwwwwaaaaaa',
    'aaauuuuwwwwuuuuuuuuwwwwww', 'ccccaaaauuuuaaaaacccccccc',
  ],
}

export const dreams = {
  pig: 'apple', weasel: 'mouse',
  cat: 'fish', dog: 'bone', rabbit: 'carrot', fox: 'berry', penguin: 'fish', dragon: 'star',
} as const satisfies Record<Animal, keyof typeof icons>

export type Sprite = keyof typeof icons

const flames = [icons.fire,
  ['.....o......','.....oo..r..','...r.oo.oo..','..oooyy.oo..','..rooyyyoo..','.rooylylyor.',...icons.fire.slice(6)],
  ['.......r....','..o...oo....','..oo.ooo....','..ooyyo.or..','..oooyyooo..','.rooyyllyor.',...icons.fire.slice(6)]]

export function paint(g: CanvasRenderingContext2D, id: Sprite, x: number, y: number, scale = 1, frame = 0) {
  const rows = id === 'fire' ? flames[frame%3] : icons[id]
  rows.forEach((row, j) => [...row].forEach((key, i) => {
    if (key === '.') return
    g.fillStyle = base[key]
    g.fillRect(Math.round(x) + i * scale, Math.round(y) + j * scale, scale, scale)
  }))
}

export function pixels(id: Sprite, frame = 0) {
  const rows = id === 'fire' ? flames[frame%3] : icons[id]
  const paths: Record<string, string> = {}
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key !== '.') paths[key] = (paths[key] ?? '') + `M${x} ${y}h1v1h-1z`
  }))
  const shapes = Object.entries(paths).map(([key, path]) => `<path fill="${base[key]}" d="${path}"/>`).join('')
  return `<svg class="pixel-${id}" aria-hidden="true" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${shapes}</svg>`
}

const coats = {
  pig: ['#ff9da7','#db5879','#ffd0c7'], weasel: ['#b56337','#77392b','#e19b52'],
  cat: ['#ffb457', '#df7135', '#ffdb8d'],
  dog: ['#e7aa65', '#965638', '#ffd893'],
  rabbit: ['#f3edff', '#bdabe6', '#ffffff'],
  fox: ['#ff7839', '#cb4128', '#ffb65c'],
  penguin: ['#405279', '#263654', '#6891a7'],
  dragon: ['#4de1b6', '#259b97', '#a8ffcb'],
}
const magic = {
  pig: ['#ffa7de','#ab479b','#ffdfed'], weasel: ['#f5f2e8','#93a4d3','#ffffff'],
  cat: ['#ff9b80', '#b7497c', '#ffe4aa'], dog: ['#ffce87', '#aa514b', '#fffaca'],
  rabbit: ['#c5edff', '#8f9cfa', '#fffaff'], fox: ['#c3d8ff', '#756cba', '#e3ffff'],
  penguin: ['#826ed4', '#463588', '#b4e2ff'], dragon: ['#62e3fa', '#546dda', '#d2fffb'],
}
const ears = {
  weasel: ['.fff.......fff.','fhwhf.....fhwhf','fwppf.....fppwf','.fsf.......fsf.'],
  cat: ['fh...........hf', 'fhh.........hhf', 'fppf.......fppf', 'fpprf.....frppf', 'ffffffffffhffff'],
  fox: ['kk...........kk', 'kkk.........kkk', 'khff.......ffhk', 'kfwff.....ffwfk', 'fwwsf.....fswwf', 'ffsf.......fsff'],
  rabbit: [
    'hh.......hh.', 'fhf.....fhfh', 'fppf....fppf', 'fppf....fppf',
    'fppf....fppf', 'fppf....fppf', 'ffpf....fpff', '.ffsf..ffsf.',
  ],
  dragon: ['..y.........y..', '..yl.......ly..', '..yyo.....oyy..', 'h..ff.....ff..h', 'fh.ffhhhhhff.hf', 'fsff.......ffsf'],
}
const tails = {
  pig: ['.hhh...','h...f..','h.h.f..','.fh.f..','...f...','...ffff','....sss'],
  weasel: ['kk.......','kkf......','.sfh.....','.sfhh....','..sfffffh','...ssffff','.....ssss'],
  cat: ['.ww...', 'wwww..', 'ff....', 'sf....', 'ff....', 'ss....', 'fff..f', '.fffsf', '..sssf'],
  dog: ['.ww...', 'wwh...', 'fhf...', 'fff...', '.fff..', '.sfff.', '..ssff', '...ssf'],
  rabbit: ['.hh.', 'hwwh', 'wwwf', '.ff.'],
  fox: ['ww....', 'www...', 'wwww..', 'wwwhh.', 'wfwhhf', 'ffhfff', 'sfffff', '.sffff', '..ssss'],
  dragon: ['.y......', 'yoy.....', '.y...y..', '.ff.yyy.', '..ffffff', '...ssfff'],
}
const wings = [
  ['h......', 'fh...h.', 'ffhhhhf', '.fttttf', '.ffttff', '..ffff.'],
  ['h.......', 'fh...h..', 'ffhhhhf.', '.ftttthf', '..fttttf', '..ffttff', '...ffff.'],
  ['hh.......', '.fh...h..', '.ffhhhfh.', '..ftttthf', '..ffttttf', '...fftttf', '...ffttff', '....ffff.'],
]
const flippers = [
  ['.hhf.', '.fhfs', '.fffs', '..ss.'],
  ['.hhhf.', '.ffhff', '..fffs', '...ss.'],
  ['....hhh', '..hhhff', '.fffffs', '.ffsss.'],
]

// The front rim goes in front of the sleeping animal, under its chin and paws.
const basketBack = [
  '......bbbbbbbbbbbbbbbbbbbb......',
  '...bbooyyyyyyyyyyyyyyyyyyoobb...',
  '..boyyyooooooooooooooooooyyyob..',
  '.boyoobbbbbbbbbbbbbbbbbbbbooyob.',
  '.byobdrrrrrrrrrrrrrrrrrrrrdboyb.',
  '.bobdrrpppppppppppppppppprrdbob.',
  '.bobrpppppppppppppppppppppprbob.',
  '..boobbbbbbbbbbbbbbbbbbbbbboob..',
]
const basketFront = [
  '.boo........................oob.',
  '.byyoo....................ooyyb.',
  '..boyyyyyyyyyyyyyyyyyyyyyyyyob..',
  '...boooooboooobooooboooobooob...',
  '....bboyoooyooooyooooyoooybb....',
  '......bbbbbbbbbbbbbbbbbbbb......',
]
const pillow = [
  '.vvv........................vvv.',
  '.vppvvvvvvvvvvvvvvvvvvvvvvvvppv.',
  '.vpwppppppppppppppppppppppppppv.',
  '..vppppppppppppppppppppppppprv..',
  '..vpprrrrrrrrrrrrrrrrrrrrrrrrv..',
  '.vprrrvvvvvvvvvvvvvvvvvvvvrrrrv.',
  '.vvvvmrrrrrrrrrrrrrrrrrrrrmvvvv.',
  '.....mmmmmmmmmmmmmmmmmmmmmm.....',
]
const fairyWings = [
  ['.ww........','wucww......','.wuuccww...','..wcuvucww.','...wwcvuucw','..wucwwcvcw','...wwuccww.','.....www...'],
  ['ww........','wucw......','wuuww.....','.wcucww...','..wcvucw..','...wwuucw.','..wucwcuvw','..wwucwvcw','....wwcww.','......ww..'],
  ['..ww.....','..wuw....','..wucw...','..wcucw..','...wcucw.','...wcvuw.','.wwwcwucw','.wucwvcuw','..wwucvcw','....wwcw.','......w..'],
]
const rainbow = ['#ff89ab', '#ffad6e', '#ffe273', '#78efaf', '#72defd', '#a8a1ff', '#e399ff']
const rainbowShadow = ['#d34674', '#da7045', '#efa542', '#27ab98', '#438ed2', '#7254cb', '#b956bb']

export type Pose = 'sleep' | 'walk' | 'happy' | 'idle' | 'eat' | Motion

export function drawPet(canvas: HTMLCanvasElement, kind: Animal, pose: Pose, frame = 0,
  { stage, active, effect, style = natural }: Look = { stage: 0, active: [] }) {
  const g = canvas.getContext('2d')!
  g.clearRect(0, 0, canvas.width, canvas.height)
  const [f, s, h] = style.coat ? colors[style.coat].slice(1,4) as string[] : (stage >= 4 ? magic : coats)[kind]
  const trim = colors[style.trim][1]
  const palette: Record<string, string> = { ...base, f, s, h }
  function box(x: number, y: number, w: number, height: number, color: string) {
    g.fillStyle = color
    g.fillRect(x, y, w, height)
  }
  let origin = 0
  function stamp(x: number, y: number, rows: string[], outline = true, tilt = 0, fur = false) {
    // Ears and tails pivot at their base, always on whole pixels.
    const left = (row: number) => tilt ? x + Math.round(tilt * (1 - row / (rows.length - 1))) : x
    // Outline a whole layer before painting its coloured pixels.
    if (outline) rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c !== '.') box(left(j) + i - 1, y + j - 1, 3, 3, ink)
    }))
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c === '.') return
      const px = left(j) + i
      let colour = palette[c]
      if (fur) {
        if (trim && c === 'w') colour = trim
        if (style.pattern === 1 && (c === 'h' || (c === 'w' && !trim))) colour = f
        if (style.coat >= 9 && c === 'f') colour = j < 2 ? h : j > 4 ? s : f
        if (style.coat >= 11 && c === 'f' && (px*7+j*3)%23 === 0) colour = '#fffacc'
      }
      if (effect === 'rainbow' && (c === 'f' || c === 'h' || c === 's')) {
        const band = Math.max(0, Math.min(6, Math.floor((origin + px + Math.floor(j/3)) / 5)))
        colour = (c === 's' ? rainbowShadow : rainbow)[band]
      }
      box(px, y + j, 1, 1, colour)
    }))
  }
  const sleep = pose === 'sleep'
  const move = typeof pose === 'object' ? pose : undefined
  const face = move?.face
  const walk = pose === 'walk'
  const happy = pose === 'happy'
  const pig = kind === 'pig'
  const penguin = kind === 'penguin'
  const step = walk ? [0, 1, 0, -1][frame % 4] : move?.step ?? 0
  const bounce = !walk ? 0 : kind === 'rabbit' ? [0, 1, 2, 1][frame % 4] : frame % 2
  const reach = move?.reach ?? 0
  // The home scene passes the whole activity's frame number, even during a nap.
  const sway = sleep ? frame % 3 : move ? move.sway ?? Math.min(2, reach)
    : walk || happy ? [0, 1, 2, 1, 0, -1, -2, -1][frame % 8] : 0
  const lift = Math.abs(sway)
  const knead = happy && kind === 'cat' ? [0, 1, 0, -1][Math.floor(frame / 2) % 4] : 0
  const back = move?.back ?? (sleep ? 17 : (kind === 'weasel' ? 16 : 14) - bounce)
  const tucked = back >= 17
  const basket = tucked && active.includes('basket')
  const cushion = tucked && active.includes('pillow')
  const bed = basket || cushion
  const look = move?.look ?? Number(reach > 1 && kind !== 'dog')
  const headX = penguin ? 9 + (move?.look ?? step)
    : kind === 'dog' ? Math.min(13, 12 + look) : (bed ? 13 : 14) + look
  const headY = move?.head ?? (sleep ? 14 : pose === 'eat' ? 11 : 9 - bounce)
  const onCloud = effect === 'cloud'
  const rise = move?.rise ?? 0
  g.save()
  g.translate(0, canvas.height - 26)
  if (!onCloud) box(6 + rise, 24, 21 - rise * 2, 2, '#040a1c88')
  if (onCloud) {
    stamp(0, 18, [
      '...uuu.....................uu...',
      '..uuuuu....uuuu.........uuuuuu..',
      '.uuuuuuuuuuuuuuuuuuuuuuuuuuuuuu.',
      'uuuuuuuuaauuuuuuuuuuuaaauuuuuuuu',
      'uuuaauuuuuuuuuuccuuuuuuuuuuuuaau',
      '.accaauuuuccuuuuuuuuuuuuccuaacc.',
      '..aa..acccaaaccccuuucccaaa..aa..',
      '.......aaaa...aaaccccaa.........',
    ], false)
    // Keep the entire bed on the cloud, including its front rim and the paws.
    g.translate(0, tucked ? -5 : -2)
  }
  if (basket) stamp(0, 14, basketBack)
  if (cushion) stamp(0, 18, pillow)
  if (effect === 'star') {
    paint(g, 'spark', 1, walk ? 4 + frame % 3 : 6)
    paint(g, 'spark', 7, 1)
  }
  const inset = basket ? 2 : cushion ? 1 : 0
  g.translate(0, -rise - inset)
  if (stage === 5) {
    const haloY = Math.max(rise + inset - 7, headY - 13)
    stamp(10, haloY, ['..yyyyyyyyyy..','.yl........ly.','..yyyyyyyyyy..'], false)
    paint(g, 'spark', 2, 4)
  }
  if (penguin && move?.slide) {
    stamp(2, 17, ['..oo.', '.oyyo', 'oyyyo', 'oooo.'])
    stamp(6, 16, [
      '....hhhhhhff....', '..hfffffffffff..', '.fffffffffffffff', 'sfffffffffffffff',
      'ssffwwwwwwwwwwww', '.swwwwwwwwwwwwww', '..awwwwwwwwwwwwa', '....aaaaaaaaaa..',
    ])
    stamp(8, 17 + frame % 2, ['...hhfff', '.fhfffff', 'ffffssss', 'ssss....'])
  } else if (penguin) {
    const belly = tucked ? 17 : back - 1
    if (!move?.clap) {
      for (const i of [-1, 1]) {
        g.save()
        g.translate(16, belly + 3 - lift)
        g.scale(i, 1)
        stamp(5, 0, flippers[lift])
        g.restore()
      }
    }
    stamp(9, belly, [
      '..fffffffff..', '.ffwwwwwwwff.', 'ffwwwwwwwwwff', 'ffwwwwwwwwwff',
      'fswwwwwwwwwsf', 'sswwwwwwwwwss', '.sawwwwwwwas.',
      ...(tucked ? [] : ['..awwwwwwwa..', '...aaaaaaa...']),
    ],true,0,true)
    if (!bed) for (const i of [-1, 1]) {
      stamp(14 + i * (rise ? 5 : 4), 22 - Number(i === step) - Number(rise > 0), ['.oyyo', 'ooooo'])
    }
  } else {
    const tail = tucked && (kind === 'cat' || kind === 'fox' || kind === 'weasel')
      ? ['.www....','wwhww...','whhf....','ffff....','.sfffff.','..ssffff','....ssss']
      : tails[kind]
    const wag = kind === 'dog' && (happy || walk) ? [0, 2, 0, -2][frame % 4] : sway
    stamp(10 - tail[0].length, back + (tucked ? 6 : 7) - tail.length - Number(pig)*3, tail, true,
      kind === 'rabbit' ? 0 : Math.max(tail[0].length - 9, wag), true)
    if (kind === 'weasel' && !tucked) stamp(5, back, [
      '..hhhhhhhhhhffffff..','.hffffffffffffffhff.', 'fffffffffffffffffffs',
      'sffffffwwwwwwwwwwwws','.sssswwwwwwwwwwwwss.', '....ssaaaaaaaaass...'
    ], true, 0, true)
    else stamp(7, back, [
      '..hhhhhhfffff...', '.hfffffffffffss.', 'hfffffffffwwwwfs', 'ffffffffffwwwwfs',
      'sffffffffwwwwwfs', '.sssfffwwwwwwws.', '...ssssaaaaass..',
    ], true, 0, true)
    if ((kind === 'cat' && !style.pattern) || style.pattern === 3) stamp(9, back, ['.sf.sf', '.sf.sf', '..s...'], false)
    if (style.pattern === 2) stamp(8,back+1,['.ww...s.', 'wwww.ss.', '.ww..sss', '....w...'],false,0,true)
    if (stage >= 2 && kind !== 'dragon') {
      stamp(8, back + 1, ['.sh..sh', '..sh..s', '...h...'], false)
    }
    if (kind === 'dragon' && effect !== 'magicBerry') {
      const tip = stage >= 3 ? 2 : stage >= 1 ? 1 : 0
      if (tip) stamp(6 - lift - tip, back - 4 - lift - tip, ['h...', 'fh..', 'ffhh', '.fft'])
      if (trim) palette.t = trim
      stamp(6 - lift, back - 4 - lift, wings[lift])
      palette.t = base.t
    }
    const paw = kind === 'fox' || pig ? 'sss' : 'www'
    if (move?.belly) {
      stamp(8,17,['.wwwwwww.', 'wwwwwwwww','wwwwwwwww','.wwwwwww.'],false,0,true)
      for (const i of [0,1]) stamp(8+i*5, 14+(i===step?1:0), ['sss','ff.','ff.','ff.'])
    }
    for (const [x, phase] of [[8, 1], [12, -1], [20, -1], [24, 1]]) {
      if (bed || move?.belly) continue
      if (move?.paw && x === 20) continue
      const front = x > 15
      const stride = (front ? step + knead : walk ? step : 0) * phase
      const px = x + stride + (front ? reach : 0) + (rise ? (front ? 1 : -1) : 0)
      const tuck = rise ? Math.min(2, Math.floor(rise / 2)) : 0
      const py = 22 - tuck - (kind === 'rabbit' && walk ? bounce : Number(stride === 1))
      const top = tucked ? py : front ? py - 5 : Math.min(py, back + 6)
      stamp(px, top, [...Array(py - top + 1).fill('ff.'), paw], true, front ? -reach : 0, true)
    }
  }

  if ((move?.curl || (kind === 'weasel' && tucked)) && !bed) stamp(6, 18, ['wwhh......', 'wwffff...f','..sfffffff','....ssssss'],true,0,true)
  if (tucked && active.includes('quilt')) stamp(3, 16, [
    '...wwwwwwwwww...', '..wccccccccccw..', '.wccvcccvcccvw..', 'wccccvcccvccccw.',
    'wccvcccvcccvccw.', 'awccccvcccvccwa.', '..aaaaaaaaaaa...',
  ])
  if (active.includes('cape')) {
    const shoulder = penguin ? 3 : 6
    stamp(tucked ? shoulder - 2 : shoulder, back - 3, extras.cape)
  }
  if (effect === 'magicBerry') {
    const wing = fairyWings[lift]
    stamp(penguin ? 0 : 2, back + 2 - wing.length, wing)
    if (penguin) {
      g.save()
      g.translate(32, 0)
      g.scale(-1, 1)
      stamp(0, back + 2 - wing.length, wing)
      g.restore()
    }
  }
  if (move?.sparkle) {
    const star = ['..l..', '..y..', 'lyuyl', '..y..', '..l..']
    stamp(4, 3 - lift, star, false)
    stamp(25, -5 + lift, star, false)
  }
  g.save()
  g.translate(headX, headY)
  origin = headX
  if (move?.tilt) {
    g.translate(7, 8)
    g.rotate(move.tilt * Math.PI / 180)
    g.translate(-7, -8)
  }
  if (kind !== 'dog' && !penguin && !pig) {
    const tilt = kind === 'rabbit' ? -sway : kind === 'fox' && !walk && lift === 2 ? -1 : 0
    stamp(kind === 'rabbit' ? 2 : 0, 2 - ears[kind].length, ears[kind], true, tilt, true)
    if (kind === 'dragon' && stage >= 2) {
      stamp(0, -6, ['y.............y','ly...........yl','.oy.........yo.'])
    }
  }
  // Draw the piglet's folded ears and cheeks together so they share one outline.
  if (pig) stamp(-1, -4, [
    '.hhhh.......hhhh.', 'hfffff.....fffffh', 'hfprrff...ffrrpfh', 'fpsrrff...ffrrspf',
    'fs.sffhhhhhffs.sf', '..fhfffffffffff..', '..hffffffffffff..', '.hfffffffffffffs.',
    '.ffffffffffffffs.', '.ffffffffffffffs.', '.ffffffffffffffs.', '..ffffffffffffs..',
    '...sffffffffss...', '.....sssssss.....',
  ], true, 0, true)
  else stamp(0, 0, [
    '...hhhhhhhhh...', '.hhfffffffffff.', '.hffffffffffff.', 'ffffffffffffffs',
    'ffffffffffffffs', 'ffffffffffffffs', 'ffffffffffffffs', '.sffffwwwffffs.', '..sswwwwwwwss.',
  ], true, 0, true)
  if (style.pattern === 3 || (!style.pattern && kind === 'cat')) stamp(5, 0, ['s.s.s', 's.s.s', '..s..'], false)
  if (style.pattern === 2) stamp(2,1,['.www.', 'wwwww', '.www.'],false,0,true)
  if (kind === 'cat') {
    if (happy) {
      // The whiskers quiver as the front paws knead in turn.
      stamp(-2, 5 + frame % 2, ['ww.', '...', '.ww'], false)
      stamp(14, 5 + frame % 2, ['.ww', '...', 'ww.'], false)
    }
  }
  if (kind === 'dog') {
    stamp(-2, 0, ['.sss.', 'ssssb', 'sssb.', 'sssb.', 'ssb..', '.b...'])
    stamp(14, 0, ['ss.', 'ssb', 'ssb', 'ssb', 'ssb', 'sb.'])
    if (!style.pattern) stamp(2, 2, ['.sss.', 'sssss', 'sssss'], false)
  }
  if (kind === 'fox') stamp(0, 5, ['w.............w', 'www...www...www', '.wwwwwwwwwwwww.', '..wwwwwwwwwww..'], false,0,true)
  if (penguin) stamp(1, 2, ['.wwww...wwww.', 'wwwwww.wwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', '.wwwwwwwwwww.'], false,0,true)
  if (stage >= 1) stamp(6, 0, ['whw','.w.'], false)
  if (stage >= 2 && penguin) stamp(4, -2, ['..hh..','hffffh'], false)
  if (stage >= 3) stamp(4, -1, ['.h.w.h.', 'hswhwsh', '.hhwhh.'], false)
  if (stage >= 4) stamp(5, -1, ['..y..','.ycy.','..y..'], false)
  if (kind === 'weasel') stamp(0,4,['ww...........ww','wwww..www..wwww','wwwwwwwwwwwwwww','.wwwwwwwwwwwww.','..wwwwwwwwwww..'],false,0,true)
  if (pig) {
    // Keep the snout inside the cheeks, with space below for the mouth.
    palette.z = trim || '#ff758e'
    palette.n = trim ? colors[style.trim][2] : '#dc4465'
    palette.q = trim ? colors[style.trim][3] : '#ffced2'
    palette.j = style.trim === 5 ? '#ffdfde' : trim ? ink : '#831536'
    const glasses = active.includes('shades') || active.includes('visor')
    const lifted = !glasses && (face === 'lick' || face === 'yawn' || ((happy || pose === 'eat') && frame % 2 === 0))
    stamp(4, lifted ? 3 : 4, ['.zzzzz.', 'zqqqqqz', 'zqjqjqz', 'zqjqjqz', '.nnnnn.'], false)
    if (face === 'lick') stamp(6, 8, glasses ? ['...', 'rrr'] : ['rrr', '.p.'], false)
    if (face === 'yawn') stamp(6, 8, glasses ? ['...', 'krk'] : ['kkk', 'krk'], false)
  }
  else if (kind === 'dragon') stamp(4, 6, ['.hhhhhh.', 'ffkffkff', '.hhhhhh.'], false)
  else if (penguin) {
    stamp(6, 5, ['.yy.', 'oyyo', '.oo.'], false)
    if (style.pattern === 2) stamp(2, 1, ['.ww','www'], false,0,true)
  }
  else stamp(5, 6 - Number(kind === 'rabbit' && lift === 2), ['wwkkww', 'wwwwww', '.wwww.'], false,0,true)
  if ((kind === 'dog' && happy) || (!pig && face === 'lick')) stamp(7, 7, ['rr', 'pp'], false)
  if (!pig && face === 'yawn') stamp(6, 6, ['.kk.', 'kkkk', 'kppk', '.kk.'], false)
  const closed = sleep || face === 'closed' || face === 'peek' || face === 'yawn' || (walk && frame % 37 === 0)
  for (const x of [3, 11]) {
    let eye = ['.kk.', 'k..k']
    if (face === 'peek' && x === 11) eye = ['....', '.uk.', '.kk.']
    else if (closed) eye = ['k..k', '.kk.']
    else if (face === 'drowsy') eye = ['....', '.kkk', '..k.']
    else if (face === 'bright') eye = ['.kk.', 'kuyk', 'kylk', '.kk.']
    else if (walk || pose === 'idle' || face === 'open' || (face === 'wink' && x === 3)) {
      const iris = x === 3 ? style.eye : style.other
      palette.i = eyes[iris][1]
      eye = iris ? ['.uk.', 'kikk', '.ii.'] : ['.uk.', '.kk.', '.kk.']
    }
    stamp(x - 1 - Number(pig && x === 3), 3, eye, false)
    if (pig) stamp(x === 3 ? 1 : 12, 6, ['rr'], false)
    else stamp(x === 3 ? 1 : 13, 6, ['pp'], false)
  }
  if (style.pattern === 4) stamp(1,6,pig ? ['s.s.......s.s','.s.........s.'] : ['s.s........s.s','..s........s..'],false)
  if (active.includes('scarf')) {
    // When lying down, fold the loose end to the side instead of below the paws.
    if (tucked) stamp(-3, 8, ['...cccccccccccc.', '.ccvvvvvvvvvvvvc', 'cvv.mcccccccccm.'], false)
    else stamp(1, 9, extras.scarf)
  }
  if (active.includes('shades')) stamp(0, pig ? 2 : 3, extras.shades, false)
  if (active.includes('visor')) stamp(0, 2, extras.visor, false)
  if (active.includes('racer')) stamp(-2, -4, extras.racer)
  if (active.includes('headset')) stamp(-2, -4, extras.headset, false)
  if (active.includes('bow')) stamp(4, -4, ['rr...rr','rpr.rpr','rppdppr','drdpdrd','d.....d'])
  if (active.includes('cap')) stamp(1, -5, extras.cap)
  if (active.includes('wizard')) stamp(2, -7, extras.wizard)
  if (active.includes('crown')) stamp(1, -5, extras.crown)
  if (active.includes('laurel')) stamp(1, -4, extras.laurel)
  if (move?.paw) stamp(-1, 10 - 2 * move.paw, ['.w.w.', 'wwwww', 'wwpww', 'wpppw', '.fff.'])
  if (move?.clap) stamp(1, 9, ['hhfff...fffhh', 'ffhhff.ffhhff', '.ffhhfffhhff.', '..sssssssss..'])
  g.restore()
  if (basket) {
    origin = 0
    g.translate(0, 2)
    stamp(0, 20, basketFront, false)
    const paw = penguin ? ['.yy.', 'oyyo'] : kind === 'fox' ? ['.ss.', 'ssss'] : ['.ww.', 'wwww']
    for (const x of [headX + 1, headX + 10]) stamp(x, 21, paw)
  }
  g.restore()
  if (effect === 'ice') paint(g, 'flake', 2, canvas.height - 26)
}
