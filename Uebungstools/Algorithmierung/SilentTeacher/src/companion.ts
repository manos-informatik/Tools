import { foods, transformations, type Animal, type Food } from './pet'
import { drawPet, dreams, pixels, type Pose, type Sprite } from './pet-art'
import { activities, celebration, frameMs, pastimes, performances, recline, sequence, settleFrames, stretchFrames, type Motion } from './pet-motion'
import { tricks, type Look, type Trick } from './pet-items'
import { drawTrick } from './pet-scene'
import { el } from './view'
import { approach, yardPlay, type Visit } from './yard-play'

const awakeFor = 15_000
const pick = <T>(options: readonly T[]) => options[Math.floor(Math.random() * options.length)]
const settleAt = awakeFor - settleFrames.length * frameMs
const ease = (fraction: number) => (1 - Math.cos(Math.PI * Math.min(1, fraction))) / 2
// One small movement between long pauses. Each pair is [pose frame, duration in ms].
const nap = [[0, 4600], [1, 200], [2, 320], [1, 200], [0, 4400]]
const signs = {
  good: 'heart', award: 'medal', hard: 'question', courage: 'heart',
  cheer: 'spark', gold: 'gold', trick: 'crown',
} as const
export type Feeling = keyof typeof signs

// Only direct contact starts a walk. Rendering a new task never calls interact().
export function companion(knownTricks: () => Trick[]) {
  const button = el<HTMLButtonElement>('companion')
  const canvas = button.querySelector('canvas')!
  const trail = el('trail')
  const reaction = el('reaction')
  const signal = document.createElement('span')
  signal.className = 'feeling'
  signal.setAttribute('aria-hidden', 'true')
  button.append(signal)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const game = yardPlay()
  let animal: Animal | null = null
  let name = ''
  let x = 0
  let home: number | null = null
  let altitude = 0
  let direction = 1
  let animation = 0
  let timer: number | undefined
  let feelingTimer = 0
  let look: Look = { stage: 0, active: [] }
  let pose: Pose = 'sleep'
  let step = 0
  let hard = false
  const stars = document.createElement('span')
  stars.className = 'stardust'
  stars.setAttribute('aria-hidden', 'true')
  const props = document.createElement('canvas')
  props.className = 'trick-props'
  props.setAttribute('aria-hidden', 'true')
  props.width = 104
  props.height = 46
  props.hidden = true
  trail.prepend(stars, props)

  function leaveStar() {
    const star = document.createElement('span')
    star.innerHTML = pixels('spark')
    star.style.left = Math.round(x + button.offsetWidth * (direction > 0 ? .12 : .88)) + 'px'
    star.style.bottom = (step % 2 ? 9 : 15) + 'px'
    stars.append(star)
    star.onanimationend = () => star.remove()
    // Keep the trail short even if animations are disabled by the browser.
    if (stars.childElementCount > 3) stars.firstElementChild!.remove()
  }

  function appearance(next: Look) {
    look = next
    if (next.effect !== 'cloud') land()
    button.dataset.effect = next.effect ?? ''
    if (next.effect !== 'star') stars.replaceChildren()
  }

  function draw(next: Pose, frame = 0) {
    pose = next
    step = frame
    if (!animal || signal.firstChild) return
    const away = look.effect === 'cloud' && button.dataset.state === 'awake'
    // The empty bed stays at home when the pet floats away on a cloud.
    const style = away ? { ...look, active: look.active.filter(k => !['basket','pillow','quilt'].includes(k)) } : look
    drawPet(canvas, animal, pose, step, style)
  }
  function update(next: Look) {
    if (next.stage === look.stage && next.active === look.active && next.effect === look.effect && next.style === look.style) return
    const changed = next.effect !== look.effect
    appearance(next)
    if (changed) {
      clearSignal()
      reaction.classList.remove('dreaming')
      reaction.querySelector('.dream')?.replaceChildren()
    }
    draw(pose, step)
  }
  function clearSignal() {
    window.clearTimeout(feelingTimer)
    signal.replaceChildren()
    delete button.dataset.feeling
  }
  // A short reaction never starts a walk or changes the existing sleep deadline.
  function react(feeling: Feeling, dream = false) {
    if (!animal || document.hidden || button.dataset.state !== 'sleep') return
    const kind = animal
    clearSignal()
    button.dataset.feeling = dream ? 'dream' : feeling
    const symbol: Sprite = dream ? (look.effect === 'ice' ? 'winter' : dreams[kind]) : signs[feeling]
    signal.innerHTML = pixels(symbol)
    const cheering = ['cheer', 'gold', 'trick', 'award'].includes(feeling)
    const moves: Motion[] = cheering ? sequence('hop', 'glow')
      : feeling === 'courage' ? [{ head: 12, back: 16, face: 'peek' }, { head: 11, back: 15, face: 'wink' }, { head: 12, back: 16 }]
      : []
    let i = 0
    function showFrame() {
      if (i < moves.length && !reduced.matches) {
        const move = moves[i++]
        drawPet(canvas, kind, look.effect === 'cloud' ? recline(move) : move, 0, look)
        feelingTimer = window.setTimeout(showFrame, cheering ? frameMs : 350)
      } else {
        drawPet(canvas, kind, pose, step, look)
        feelingTimer = window.setTimeout(() => {
          clearSignal()
          draw(pose, step)
        }, moves.length && !reduced.matches ? 650 : 1700)
      }
    }
    showFrame()
  }

  function firelight(left = x) {
    const fire = document.getElementById('place-fire')
    const dx = fire ? left + button.offsetWidth/2 - fire.offsetLeft : Infinity
    const near = Math.abs(dx)<128
    button.classList.toggle('warm',near)
    if (near) {
      button.style.setProperty('--fire-side',dx<0 ? '-1' : '1')
      button.style.setProperty('--heat', String(1-Math.abs(dx)/145))
    }
  }
  function place(offset = 0) {
    const limit = Math.max(0, trail.clientWidth - button.offsetWidth)
    x = Math.max(0, Math.min(x, limit))
    const left = Math.max(0, Math.min(x + offset, limit))
    button.style.transform = `translate(${Math.round(left)}px, ${-altitude}px)`
    button.style.setProperty('--altitude', altitude + 'px')
    firelight(left)
  }
  new ResizeObserver(() => place()).observe(trail)

  function bed(center: number | null) {
    home = center
    if (home !== null && button.dataset.state === 'sleep') {
      x = home - button.offsetWidth / 2
      place()
    }
  }

  function land() {
    if (!altitude) return
    altitude = 0
    place()
  }

  // The cloud carries the whole button, so the pet stays clickable and keeps facing the same way.
  function flight() {
    const origin = x, lift = altitude
    const space = Math.max(0, trail.clientWidth - button.offsetWidth)
    const drift = Math.min(320, space * .4) * (origin < space / 2 ? 1 : -1)
    return (elapsed: number) => {
      const rise = lift + (12 - lift) * ease(elapsed / 1800)
      altitude = rise * ease((awakeFor - elapsed) / (awakeFor - settleAt))
      x = origin + drift * ease(elapsed / awakeFor)
      if (home !== null && elapsed > settleAt) {
        x += (home - button.offsetWidth / 2 - x) * ease((elapsed - settleAt) / (awakeFor - settleAt))
      }
      place()
    }
  }

  function perform(trick: Trick, tick: number) {
    if (props.hidden) {
      props.hidden = false
      el('petStatus').textContent = `${name} zeigt „${tricks[trick].name}“.`
    }
    // Keep the props inside the trail and the clickable button on the moving pet.
    const center = x + button.offsetWidth / 2
    const room = Math.min(center, trail.clientWidth - center)
    props.classList.toggle('compact', room < button.offsetWidth)
    const width = props.offsetWidth
    props.style.left = Math.round(Math.max(0, Math.min(center - width / 2, trail.clientWidth - width))) + 'px'
    const g = props.getContext('2d')!
    g.clearRect(0, 0, props.width, props.height)
    g.save()
    g.translate(props.width / 2, 0)
    g.scale(direction, 1)
    g.translate(-96, 0)
    const movement = drawTrick(g, trick, tick)
    g.restore()
    place(direction * (movement.x - 96) * width / props.width)
    canvas.style.transform = `scaleX(${movement.flip ? -direction : direction})`
  }

  function endTrick() {
    if (props.hidden) return
    props.hidden = true
    place()
    canvas.style.transform = `scaleX(${direction})`
  }

  function sleep() {
    endVisit()
    land()
    endTrick()
    clearSignal()
    stars.replaceChildren()
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    button.dataset.state = 'sleep'
    bed(home)
    if (!animal) return
    const kind = animal
    button.setAttribute('aria-label', name + ' schläft. Zum Streicheln antippen.')
    canvas.style.transform = `scaleX(${direction})`
    reaction.classList.toggle('left', direction < 0)
    reaction.innerHTML = `<span class="snores"><span>z</span> <span>Z</span></span>
      <span class="dream"></span>`

    // Keep the sleeping pet off the animation loop. Every fourth nap starts with a dream.
    let cycle = 0
    let sleepMove = 0
    function rest(index: number) {
      const animate = !reduced.matches && !document.hidden
      const [frame, duration] = nap[index]
      if (index === 0 && cycle) sleepMove = Math.floor(Math.random() * 4)
      if (animate && sleepMove === 3 && index === 2) {
        direction *= -1
        canvas.style.transform = `scaleX(${direction})`
        reaction.classList.toggle('left', direction < 0)
      }
      if (animate && frame && sleepMove) draw({
        head: frame === 2 ? 13 : 14, back: 17, sway: 1,
        face: sleepMove === 1 && frame === 2 ? 'peek' : 'closed',
        curl: sleepMove === 2 && (kind === 'cat' || kind === 'fox' || kind === 'weasel'),
        step: sleepMove === 2 ? 1 : 0,
      })
      else draw('sleep', animate ? frame : 0)
      const winter = look.effect === 'ice'
      const dream = index === 0 && (winter ? cycle % 2 === 0 : animate && cycle % 4 === 1)
      if (dream) {
        const second = kind === 'pig' ? 'truffle' : kind === 'weasel' ? 'butterfly' : dreams[kind]
        reaction.querySelector('.dream')!.innerHTML = pixels(winter ? 'winter' : hard ? 'question' : cycle % 8 === 5 ? second : dreams[kind])
      }
      reaction.classList.toggle('dreaming', dream)
      if (!animate) return
      const next = (index + 1) % nap.length
      if (!next) cycle++
      timer = window.setTimeout(() => rest(next), duration)
    }
    rest(0)
  }
  document.addEventListener('visibilitychange', sleep)
  reduced.addEventListener('change', sleep)

  function show(kind: Animal | null, nickname: string, style: Look) {
    appearance(style)
    animal = kind
    name = nickname
    trail.hidden = !animal
    button.title = name + ' streicheln'
    x = trail.clientWidth * 0.08
    direction = 1
    place()
    sleep()
    el('petStatus').textContent = ''
  }

  function stroll(dt: number, elapsed: number, distance: number) {
    if (distance <= 0) return
    const speed = Math.max(24, Math.min(90, distance / 11))
    const pace = Math.min(1, (settleAt - elapsed) / 650)
    x += direction * speed * pace * Math.min(dt, 80) / 1000
    if (x >= distance) direction = -1
    else if (x <= 0) direction = 1
  }

  function interact(food?: Food, levelUp?: string) {
    if (!animal) return
    endVisit()
    endTrick()
    stars.replaceChildren()
    clearSignal()
    const kind = animal
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    timer = window.setTimeout(sleep, awakeFor)
    const waking = button.dataset.state === 'sleep'
    const heart = pixels('heart')
    const delight = food
      ? `<span class="xp">+${foods[food].xp} XP${levelUp ? '<br>↑ ' + levelUp : ''}</span>`
      : kind === 'cat' ? `${heart}<span class="purr">prrr</span>${heart}` : heart.repeat(2)
    const meal = food ? pixels(food) : ''
    const message = food ? `${name} bekommt ${foods[food].xp} XP.${levelUp ? ' Neue Stufe · ' + levelUp + '.' : ''}`
      : kind === 'cat' ? `${name} schnurrt.` : `${name} freut sich!`
    el('petStatus').textContent = message + (food ? ' ' + transformations[food].description + '.' : '')
    button.setAttribute('aria-label', name + ' ist wach. Erneut streicheln.')
    button.dataset.state = 'awake'
    reaction.classList.remove('dreaming', 'left')
    reaction.innerHTML = meal || delight
    if (reduced.matches) {
      draw(look.effect === 'cloud' ? recline() : 'happy')
      reaction.innerHTML = delight
      if (food) feelingTimer = window.setTimeout(() => reaction.replaceChildren(), 3000)
      return
    }

    const start = performance.now()
    const glide = look.effect === 'cloud' ? flight() : undefined
    const bites = food ? 6 : 0
    const greeting = food ? celebration(kind, food) : glide ? []
      : kind === 'pig' ? (waking ? activities.truffle : activities.tummy).moves
      : kind === 'weasel' ? activities.scout.moves : waking ? stretchFrames : []
    const walkAt = bites + greeting.length + (food ? 0 : 10)
    const known = waking && !food && !glide ? knownTricks() : []
    const trick = known.length && Math.random() < .5 ? pick(known) : undefined
    const moves = trick ? performances[trick] : activities[pick(pastimes[kind])].moves
    const playAt = 42 + Math.floor(Math.random() * 16)
    const fireside = !glide && !food && Math.random() < .4 ? document.getElementById('place-fire') : null
    let returnFrom: number | undefined
    let previous = start
    let lastFrame = -1
    function tick(now: number) {
      const elapsed = now - start
      if (elapsed >= awakeFor) return sleep()
      const frame = Math.max(0, Math.floor(elapsed / frameMs))
      const floating = look.effect === 'cloud'
      if (floating) glide?.(elapsed)
      const playFrame = frame - playAt
      const playing = !floating && playFrame >= 0 && playFrame < moves.length
      if (trick && !playing && lastFrame !== frame) endTrick()
      let pose: Pose = 'walk'
      if (elapsed >= settleAt) {
        if (button.dataset.state !== 'settling') {
          reaction.replaceChildren()
          button.dataset.state = 'settling'
          button.setAttribute('aria-label', name + ' legt sich schlafen. Zum Streicheln antippen.')
        }
        pose = settleFrames[Math.floor((elapsed - settleAt) / frameMs)]
      } else if (frame < bites) {
        pose = frame % 2 ? 'idle' : 'eat'
      } else if (frame < walkAt) {
        if (meal && lastFrame < bites) reaction.innerHTML = delight
        pose = greeting[frame - bites] ?? 'happy'
      } else if (floating) {
        if (reaction.firstChild) reaction.replaceChildren()
        pose = frame === 36 || frame === 82 ? { face: 'closed' } : {}
      } else if (playing) {
        if (reaction.firstChild) reaction.replaceChildren()
        pose = moves[playFrame]
        if (trick && kind === 'penguin' && pose.paw) pose = { ...pose, clap: pose.paw === 1, sway: 2 }
      } else {
        if (reaction.firstChild) reaction.replaceChildren()
        const distance = trail.clientWidth - button.offsetWidth
        if (distance > 0) {
          stroll(now - previous, elapsed, distance)
          place()
          if (look.effect === 'star' && frame !== lastFrame && frame % 3 === 0) leaveStar()
        }
      }
      if ((home !== null || fireside?.isConnected) && elapsed > settleAt - 2200 && !floating) {
        returnFrom ??= x
        const flame = fireside?.offsetLeft ?? 0
        const rest = home ?? (flame + (flame > trail.clientWidth/2 ? -1 : 1)*(32+button.offsetWidth/2))
        const destination = rest - button.offsetWidth / 2
        direction = destination < returnFrom ? -1 : 1
        x = returnFrom + (destination - returnFrom) * ease((elapsed - settleAt + 2200) / 2200)
        place()
      }
      previous = now
      if (lastFrame !== frame) {
        if (trick && playing) perform(trick, playFrame)
        else canvas.style.transform = `scaleX(${direction})`
        if (floating) {
          if (pose === 'eat') pose = { head: 12, face: 'lick' }
          else if (!food && waking && frame < 4) pose = { head: 13 - frame, face: frame < 2 ? 'drowsy' : 'open' }
          pose = recline(typeof pose === 'object' ? pose : undefined)
        }
        draw(pose, trick && playing ? playFrame : frame)
        lastFrame = frame
      }
      animation = requestAnimationFrame(tick)
    }
    animation = requestAnimationFrame(tick)
  }
  function endVisit() {
    game.stop()
    if (button.dataset.visit) el('petStatus').textContent = ''
    delete button.dataset.visit
    canvas.style.scale = ''
  }

  function visit(target: Visit) {
    if (!animal || (target.id === 'fire' && game.take())) return
    const waking = button.dataset.state === 'sleep'
    const kind = animal
    endVisit()
    endTrick()
    clearSignal()
    land()
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    stars.replaceChildren()
    reaction.classList.remove('dreaming', 'left')
    reaction.replaceChildren()
    button.dataset.state = 'awake'
    button.dataset.visit = target.id
    button.setAttribute('aria-label', name + ' spielt. Zum Streicheln antippen.')
    timer = window.setTimeout(sleep, awakeFor)
    const start = performance.now()
    const still = reduced.matches
    const nest = target.node.classList.contains('bedding')
    let playing = false, finished = false
    let previous = start, lastFrame = -1
    let returning: number | undefined
    let destination: ReturnType<typeof approach> | undefined

    function tick(now: number) {
      if (!target.node.isConnected || document.hidden) return sleep()
      const elapsed = Math.max(0, now - start)
      if (elapsed >= awakeFor) return sleep()
      const dt = Math.max(0, now - previous)
      if (dt < (still ? 100 : 16) && lastFrame >= 0) {
        animation = requestAnimationFrame(tick)
        return
      }
      previous = now
      const frame = still ? 0 : Math.floor(elapsed / (finished ? frameMs : 80))
      const size = button.offsetWidth
      const width = trail.clientWidth
      const center = target.node.offsetLeft
      const floating = look.effect === 'cloud'
      let next: Pose = 'idle', offset = 0, scale = 1
      if (waking && !still && elapsed < 240) {
        next = stretchFrames[Math.floor(elapsed / 80) * 2]
      } else if (!playing && !finished) {
        if (!destination || destination.center !== center || destination.width !== width || destination.size !== size)
          destination = approach(target, x, size, width)
        const { goal, facing } = destination
        const delta = goal - x
        const stride = Math.max(360, width * .88) * dt / 1000
        if (still || Math.abs(delta) <= stride) {
          x = goal
          direction = facing
          if (!target.airborne()) {
            playing = true
            game.start(target, name, still)
          }
        } else {
          direction = Math.sign(delta)
          x += direction * stride
          next = 'walk'
        }
      }
      if (playing) {
        const action = game.frame({ kind, look, center: x + size/2, direction, size })
        if (action) {
          next = action.pose
          offset = action.shift ?? 0
          scale = action.scale ?? 1
        } else {
          endVisit()
          button.setAttribute('aria-label', name + ' ist wach. Erneut streicheln.')
          playing = false
          finished = true
          lastFrame = -1
          if (nest) return sleep()
          // Leave the toy accessible for another click as the pet walks away.
          if (!still) direction = x + size/2 < center ? -1 : 1
        }
      }
      if (finished && !still) {
        if (home !== null && elapsed > settleAt - 2300) {
          returning ??= x
          const destination = home - size/2
          direction = destination < returning ? -1 : 1
          x = returning + (destination - returning) * ease((elapsed - settleAt + 2300)/2300)
        } else if (elapsed < settleAt) {
          stroll(dt, elapsed, width - size)
        }
        next = 'walk'
      }
      if (!still && elapsed >= settleAt) {
        button.dataset.state = 'settling'
        next = settleFrames[Math.floor((elapsed - settleAt) / frameMs)]
      }
      if (floating) {
        altitude = still ? 0 : 10 * ease(elapsed/480) * ease((awakeFor-elapsed)/1400)
        next = recline(typeof next === 'object' ? next : next === 'eat' ? { face: 'lick' } : undefined)
      }
      place(offset)
      canvas.style.transform = `scaleX(${direction})`
      canvas.style.scale = String(scale)
      if (frame !== lastFrame || (still && playing)) {
        if (next === 'walk' && look.effect === 'star' && frame%2 === 0) leaveStar()
        draw(next, frame)
        lastFrame = frame
      }
      if (playing) game.shadow(canvas, direction)
      if (!finished || !still) animation = requestAnimationFrame(tick)
    }
    tick(start)
  }
  function interruptVisit() {
    if (button.dataset.visit) sleep()
  }
  button.onpointerdown = (event) => button.setPointerCapture(event.pointerId)
  button.onclick = () => interact()
  return { show, interact, update, react, bed, visit, interruptVisit, firelight, difficulty(value: boolean) { hard = value } }
}
