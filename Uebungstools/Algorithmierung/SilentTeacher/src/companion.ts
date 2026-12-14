import { foods, type Animal, type Food } from './pet'
import { drawPet, dreams, pixels, stretchFrames, type Pose } from './pet-art'
import { el } from './view'

const awakeFor = 15_000
const frameMs = 125
// One small movement between long pauses. Each pair is [pose frame, duration in ms].
const nap = [[0, 4600], [1, 200], [2, 320], [1, 200], [0, 4400]]

// Only direct contact starts a walk. Rendering a new task never calls interact().
export function companion() {
  const button = el<HTMLButtonElement>('companion')
  const canvas = button.querySelector('canvas')!
  const trail = el('trail')
  const reaction = el('reaction')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let animal: Animal | null = null
  let name = ''
  let x = 0
  let direction = 1
  let animation = 0
  let timer: number | undefined

  function place() {
    x = Math.max(0, Math.min(x, trail.clientWidth - button.offsetWidth))
    button.style.transform = `translateX(${Math.round(x)}px)`
  }
  new ResizeObserver(place).observe(trail)

  function sleep() {
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    button.dataset.state = 'sleep'
    if (!animal) return
    const kind = animal
    button.setAttribute('aria-label', name + ' schläft. Zum Streicheln antippen.')
    canvas.style.transform = `scaleX(${direction})`
    reaction.classList.toggle('left', direction < 0)
    reaction.innerHTML = `<span class="snores"><span>z</span> <span>Z</span></span>
      <span class="dream">${pixels(dreams[kind])}</span>`

    // Keep the sleeping pet off the animation loop. Every fourth nap starts with a dream.
    let cycle = 0
    function rest(index: number) {
      const animate = !reduced.matches && !document.hidden
      const [frame, duration] = nap[index]
      drawPet(canvas, kind, 'sleep', animate ? frame : 0)
      reaction.classList.toggle('dreaming', animate && index === 0 && cycle % 4 === 1)
      if (!animate) return
      const next = (index + 1) % nap.length
      if (!next) cycle++
      timer = window.setTimeout(() => rest(next), duration)
    }
    rest(0)
  }
  document.addEventListener('visibilitychange', sleep)
  reduced.addEventListener('change', sleep)

  function show(kind: Animal | null, nickname: string) {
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

  function interact(food?: Food) {
    if (!animal) return
    const kind = animal
    cancelAnimationFrame(animation)
    window.clearTimeout(timer)
    timer = window.setTimeout(sleep, awakeFor)
    const stretchUntil = button.dataset.state === 'sleep' && !food ? stretchFrames.length * frameMs : 0
    const joy = food ? foods[food].joy : 2
    const heart = pixels('heart')
    const hearts = !food && kind === 'cat'
      ? `${heart}<span class="purr">prrr</span>${heart}` : heart.repeat(joy)
    const meal = food ? pixels(food) : ''
    const message = food ? `${name} freut sich über das Futter. ${joy} von 5 Herzen.`
      : kind === 'cat' ? `${name} schnurrt.` : `${name} freut sich!`
    el('petStatus').textContent = message
    button.setAttribute('aria-label', name + ' ist wach. Erneut streicheln.')
    button.dataset.state = 'awake'
    reaction.classList.remove('dreaming', 'left')
    reaction.innerHTML = meal || hearts
    if (reduced.matches) {
      drawPet(canvas, kind, 'happy')
      reaction.innerHTML = hearts
      return
    }

    const start = performance.now()
    const eatUntil = food ? 760 : 0
    const happyUntil = stretchUntil + eatUntil + 850 + joy * 180
    let previous = start
    let lastFrame = -1
    function tick(now: number) {
      const elapsed = now - start
      if (elapsed >= awakeFor) return sleep()
      const frame = Math.max(0, Math.floor(elapsed / frameMs))
      let pose: Pose = 'walk'
      let jump = 0
      if (elapsed < eatUntil) {
        pose = frame % 2 ? 'idle' : 'eat'
      } else if (elapsed < happyUntil) {
        if (meal && reaction.querySelector('.pixel-heart') === null) reaction.innerHTML = hearts
        pose = elapsed < stretchUntil ? 'stretch' : 'happy'
        if (food) {
          const phase = (elapsed - eatUntil) / (happyUntil - eatUntil)
          jump = Math.abs(Math.sin(phase * Math.ceil(joy / 2) * Math.PI)) * (joy * 3)
        }
      } else {
        if (reaction.firstChild) reaction.replaceChildren()
        const distance = trail.clientWidth - button.offsetWidth
        if (distance > 0) {
          const speed = Math.max(24, Math.min(90, distance / 11))
          x += direction * speed * Math.min(now - previous, 80) / 1000
          if (x >= distance || x <= 0) direction *= -1
          place()
        }
      }
      previous = now
      if (lastFrame !== frame) {
        drawPet(canvas, kind, pose, frame)
        lastFrame = frame
      }
      canvas.style.transform = `translateY(${-Math.round(jump)}px) scaleX(${direction})`
      animation = requestAnimationFrame(tick)
    }
    animation = requestAnimationFrame(tick)
  }
  button.onpointerdown = (event) => button.setPointerCapture(event.pointerId)
  button.onclick = () => interact()
  return { show, interact }
}
