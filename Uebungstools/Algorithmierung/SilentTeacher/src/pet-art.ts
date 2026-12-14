import type { Animal, Food } from './pet'

// Every sprite shares the same pixel grid, including the small shop icons.
const ink = '#151627'
const base: Record<string, string> = {
  k: ink, w: '#fff6db', u: '#fff', p: '#ff94a0', r: '#ee4269', d: '#aa2450',
  g: '#83ea99', t: '#219870', y: '#ffdf58', l: '#fff6a2', o: '#ff9b37',
  b: '#ac5328', c: '#76e5fa', v: '#8671e8', m: '#563f92', a: '#aec4dc',
}

const icons = {
  coin: [
    '...oooooo...', '..oyllllwo..', '.oyllyyyyyo.', 'olllyoooyyyo',
    'olyyooyyoyyo', 'olyyooyyoyyo', 'oyyyooyyoyyo', 'oyyyooyyoyoo',
    'oyyyyoooyooo', '.ooyyyyyooo.', '..oooooooo..', '...bbbbbb...',
  ],
  heart: ['.rr..rr.', 'rwrprrrr', 'rprrrrrr', 'drrrrrrd', '.drrrrd.', '..drrd..', '...dd...'],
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
  snack: [
    '..oooo...oooo..', '.owwwwo.owwwwo.', 'owuuwwwwwwwwwwb', 'owwwwwwwwwwwwob',
    '.boooooooyooob.', 'bprrrrppprrrrpb', 'brrrrrrrrrrrrrb', '.bdddddddddddb.',
    'oyyyyyyyyyyyyyo', 'oybyyyyyyybyyyo', '.ooooyyyyyoooo.', '..bbbooooobbb..',
  ],
  feast: [
    '...........ww..', '..........wuuw.', '.....bb...wwwww', '...bbyybbww.ww.',
    '..boyyyyob.....', '.boowooooob....', '.boyooobbob....', '.boooobooob..g.',
    'ggbboooobb.ggtg', 'tggrbbbbggggtgt', 'uuuuuuuuuuuuuuu', '.aaaaaaaaaaaaa.', '...ccccccccc...',
  ],
  star: [
    '..c....o....c..', '.......y.......', '......olo......', 'c.....yly.....c',
    '...ooyyllyoo...', '..oylllyyyyyy..', '...oyyyyyyyo...', '....oyyyyyy....',
    '.c..oyyyyyo..c.', '....yyo.oyy....', '...oo.....oo...', 'wuuuuuuuuuuuuuw',
    '.cvvvvvvvvvvvc.', '..vmmmmymmmmv..', '....mmmmmmm....',
  ],
}

export function pixels(id: Food | 'coin' | 'heart') {
  const rows = icons[id]
  const paths: Record<string, string> = {}
  rows.forEach((row, y) => [...row].forEach((key, x) => {
    if (key !== '.') paths[key] = (paths[key] ?? '') + `M${x} ${y}h1v1h-1z`
  }))
  const shapes = Object.entries(paths).map(([key, path]) => `<path fill="${base[key]}" d="${path}"/>`).join('')
  return `<svg class="pixel-${id}" aria-hidden="true" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${shapes}</svg>`
}

const coats = {
  cat: ['#ffb457', '#df7135', '#ffdb8d'],
  dog: ['#e7aa65', '#965638', '#ffd893'],
  rabbit: ['#f3edff', '#bdabe6', '#ffffff'],
  fox: ['#ff7839', '#cb4128', '#ffb65c'],
  penguin: ['#405279', '#263654', '#6891a7'],
  dragon: ['#4de1b6', '#259b97', '#a8ffcb'],
}
const ears = {
  cat: ['fh...........hf', 'fhh.........hhf', 'fppf.......fppf', 'fpprf.....frppf', 'ffffffffffhffff'],
  fox: ['kk...........kk', 'kkk.........kkk', 'khff.......ffhk', 'kfwff.....ffwfk', 'fwwsf.....fswwf', 'ffsf.......fsff'],
  rabbit: [
    'hh.......hh.', 'fhf.....fhfh', 'fppf....fppf', 'fppf....fppf',
    'fppf....fppf', 'fppf....fppf', 'ffpf....fpff', '.ffsf..ffsf.',
  ],
  dragon: ['..y.........y..', '..yl.......ly..', '..yyo.....oyy..', 'h..ff.....ff..h', 'fh.ffhhhhhff.hf', 'fsff.......ffsf'],
}
const tails = {
  cat: ['.ww...', 'wwww..', 'ff....', 'sf....', 'ff....', 'ss....', 'fff..f', '.fffsf', '..sssf'],
  dog: ['ww....', 'fw....', 'fhf...', '.fff..', '.sfff.', '..ssff'],
  rabbit: ['.hh.', 'hwwh', 'wwwf', '.ff.'],
  fox: ['ww....', 'www...', 'wwww..', 'wwwhh.', 'wfwhhf', 'ffhfff', 'sfffff', '.sffff', '..ssss'],
  dragon: ['.y......', 'yoy.....', '.y...y..', '.ff.yyy.', '..ffffff', '...ssfff'],
}
export type Pose = 'sleep' | 'stretch' | 'walk' | 'happy' | 'idle' | 'eat'

export function drawPet(canvas: HTMLCanvasElement, kind: Animal, pose: Pose, frame = 0) {
  const g = canvas.getContext('2d')!
  g.clearRect(0, 0, canvas.width, canvas.height)
  const [f, s, h] = coats[kind]
  const palette: Record<string, string> = { ...base, f, s, h }
  function box(x: number, y: number, w: number, height: number, color: string) {
    g.fillStyle = color
    g.fillRect(x, y, w, height)
  }
  function stamp(x: number, y: number, rows: string[], outline = true) {
    // Outline a whole layer before painting its coloured pixels.
    if (outline) rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c !== '.') box(x + i - 1, y + j - 1, 3, 3, ink)
    }))
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (c !== '.') box(x + i, y + j, 1, 1, palette[c])
    }))
  }
  const sleep = pose === 'sleep'
  const stretch = pose === 'stretch'
  const walk = pose === 'walk'
  const penguin = kind === 'penguin'
  const step = walk ? [0, 1, 0, -1][frame % 4] : 0
  const bounce = walk ? frame % 2 : 0
  const headX = penguin ? 10 : 14
  const headY = (sleep ? 14 : stretch ? 12 : pose === 'eat' ? 11 : 9) - bounce
  box(6, 24, 21, 2, '#040a1c88')
  if (penguin) {
    for (const i of [-1, 1]) stamp(14 + i * (5 + step), 22, ['.oyyo', 'ooooo'])
    stamp(9, sleep ? 17 : 13 - bounce, [
      '..fffffffff..', '.ffwwwwwwwff.', 'ffwwwwwwwwwff', 'ffwwwwwwwwwff',
      'fswwwwwwwwwsf', 'sswwwwwwwwwss', '.sawwwwwwwas.',
      ...(sleep ? [] : ['..awwwwwwwa..', '...aaaaaaa...']),
    ])
  } else {
    const tail = tails[kind]
    stamp(10 - tail[0].length, 21 - tail.length + (sleep ? 2 : -bounce), tail)
    const back = (sleep ? 17 : 14) - bounce
    stamp(7, back, [
      '..hhhhhhfffff...', '.hfffffffffffss.', 'hfffffffffwwwwfs', 'ffffffffffwwwwfs',
      'sffffffffwwwwwfs', '.sssfffwwwwwwws.', '...ssssaaaaass..',
    ])
    if (kind === 'cat') stamp(9, back, ['.sf.sf', '.sf.sf', '..s...'], false)
    if (kind === 'dragon') stamp(6, back - 4, ['h......', 'fh...h.', 'ffhhhhf', '.fttttf', '.ffttff', '..ffff.'])
    const paw = kind === 'fox' ? 'sss' : 'www'
    for (const [x, phase] of [[8, 1], [12, -1], [20, -1], [24, 1]]) {
      const px = x + step * phase + Number(stretch && x > 15) * 2
      const py = 22 - Number(step * phase === 1)
      if (sleep) stamp(px, py, ['ff.', paw])
      else stamp(px, py - 2, ['ff.', 'ff.', 'ff.', paw])
    }
  }

  g.save()
  g.translate(headX, headY)
  if (kind !== 'dog' && !penguin) stamp(kind === 'rabbit' ? 2 : 0, 2 - ears[kind].length, ears[kind])
  stamp(0, 0, [
    '...hhhhhhhhh...', '.hhfffffffffff.', '.hffffffffffff.', 'ffffffffffffffs',
    'ffffffffffffffs', 'ffffffffffffffs', 'ffffffffffffffs', '.sffffwwwffffs.', '..sswwwwwwwss.',
  ])
  if (kind === 'cat') stamp(5, 0, ['s.s.s', 's.s.s', '..s..'], false)
  if (kind === 'dog') {
    stamp(-2, 0, ['.sss.', 'ssssb', 'sssb.', 'sssb.', 'ssb..', '.b...'])
    stamp(14, 0, ['ss.', 'ssb', 'ssb', 'ssb', 'ssb', 'sb.'])
    stamp(2, 2, ['.sss.', 'sssss', 'sssss', 'sssss'], false)
  }
  if (kind === 'fox') stamp(0, 5, ['w.............w', 'www...www...www', '.wwwwwwwwwwwww.', '..wwwwwwwwwww..'], false)
  if (penguin) stamp(1, 2, ['.wwww...wwww.', 'wwwwww.wwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', 'wwwwwwwwwwwww', '.wwwwwwwwwww.'], false)
  if (kind === 'dragon') stamp(4, 6, ['.hhhhhh.', 'ffkffkff', '.hhhhhh.'], false)
  else if (penguin) stamp(6, 5, ['.yy.', 'oyyo', '.oo.'], false)
  else stamp(5, 6, ['wwkkww', 'wwwwww', '.wwww.'], false)
  for (const x of [3, 11]) {
    const eye = sleep ? ['....', '.kkk'] : pose === 'happy' || stretch || pose === 'eat'
      ? ['.kk.', 'k..k'] : ['.uk.', '.kk.', '.kk.']
    stamp(x - 1, 3, eye, false)
    stamp(x === 3 ? 1 : 13, 6, ['pp'], false)
  }
  g.restore()
}
